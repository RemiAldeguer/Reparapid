import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,readFile,cp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {spawn,spawnSync} from 'node:child_process';
import {createServer} from 'node:net';
import {once} from 'node:events';
import {request as httpRequest} from 'node:http';
const quote=value=>"'"+value.replaceAll('\\','\\\\').replaceAll("'","\\'")+"'";
test('Packaged PHP entry serves only verified public bytes without database access, sanitizes API failure and enforces host/HEAD',async()=>{
 const root=await mkdtemp(path.join(tmpdir(),'reparapid-php-http-'));const build=path.join(root,'build');await mkdir(build);await cp(new URL('../../public/',import.meta.url),build,{recursive:true});await mkdir(path.join(build,'assets'));await writeFile(path.join(build,'index.html'),'<!doctype html><html lang="fr"><head><link rel="canonical" href="https://reparapid.example.invalid/"><link rel="stylesheet" href="/assets/index-abcd1234.css"><script type="module" src="/assets/index-abcd1234.js"></script></head><body><div id="root"></div></body></html>');await writeFile(path.join(build,'assets/index-abcd1234.css'),'body{color:black}');await writeFile(path.join(build,'assets/index-abcd1234.js'),'document.body.dataset.fixture="true";');
 process.env.PUBLIC_SITE_ORIGIN='https://reparapid.example.invalid';process.env.PUBLIC_GA4_ID='';process.env.PUBLIC_CLARITY_ID='';const [{generateRepairGuides},{packageRelease}]=await Promise.all([import('../../scripts/generate-repair-guides.mjs'),import('../../ovh/scripts/package-release.mjs')]);await generateRepairGuides(build);const out=path.join(root,'release');await packageRelease(build,out);
 const reserve=createServer();reserve.listen(0,'127.0.0.1');await once(reserve,'listening');const port=reserve.address().port;await new Promise(resolve=>reserve.close(resolve));const origin='http://127.0.0.1:'+port;
 const config={origin,production:false,publicPath:path.join(out,'public'),assetManifest:path.join(out,'app/resources/public-assets.json'),database:{dsn:'mysql:host=127.0.0.1;port=1;dbname=reparapid_test_unreachable;charset=utf8mb4',user:'synthetic-database-user',password:'synthetic-database-password'},notificationEnv:{}};
 const file=path.join(out,'private/config.php');await writeFile(file,'<?php\nreturn json_decode('+quote(JSON.stringify(config))+',true,512,JSON_THROW_ON_ERROR);\n',{mode:0o600});
 const child=spawn(process.env.PHP_BINARY||'php',['-S','127.0.0.1:'+port,'-t',path.join(out,'public'),path.join(out,'public/index.php')],{stdio:['ignore','pipe','pipe']});let logs='';child.stderr.on('data',data=>{logs+=data;});child.stdout.on('data',data=>{logs+=data;});
 try{
  let response;for(let i=0;i<30;i++){try{response=await fetch(origin+'/');break;}catch{if(child.exitCode!==null)throw Error(logs);await new Promise(resolve=>setTimeout(resolve,30));}}
  assert.ok(response,logs);assert.equal(response.status,200);assert.equal(await response.text(),await readFile(path.join(out,'public/index.html'),'utf8'),'verified SSR homepage bytes');
  const head=await fetch(origin+'/',{method:'HEAD'});assert.equal(head.status,200);assert.equal(await head.text(),'');
  for(const name of ['content-type','cache-control','content-security-policy','x-content-type-options','x-frame-options','referrer-policy','permissions-policy'])assert.equal(head.headers.get(name),response.headers.get(name),'HEAD preserves '+name);
  for(const name of ['/index.php','/.env','/dump.json','/unknown','/app/bootstrap.php','/private/config.php']){const result=await fetch(origin+name);assert.equal(result.status,404,name);}
  const withHost=(target,host)=>new Promise((resolve,reject)=>{const req=httpRequest({hostname:'127.0.0.1',port,path:target,headers:{Host:host}},res=>{res.resume();res.on('end',()=>resolve({status:res.statusCode,headers:res.headers}));});req.on('error',reject);req.end();});
  const wrong=await withHost('/','evil.invalid');assert.equal(wrong.status,400);
  assert.equal((await withHost('/api/admin/marketing','evil.invalid')).status,400,'marketing enforces canonical Host before reading data');
  const www=await withHost('/guides/','www.127.0.0.1:'+port);assert.equal(www.status,308);assert.equal(www.headers.location,origin+'/guides/');
  const foreign=await fetch(origin+'/api/auth/login',{method:'POST',headers:{Origin:'https://other.invalid','Content-Type':'application/json'},body:'{}'});assert.equal(foreign.status,403,'origin rejected before opening the unreachable database');
  const nonJson=await fetch(origin+'/api/auth/login',{method:'POST',headers:{Origin:origin,'Content-Type':'text/plain'},body:'{}'});assert.equal(nonJson.status,415,'content type rejected before opening the unreachable database');
  const largeLogin=await fetch(origin+'/api/auth/login',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:' '.repeat(4097)});assert.equal(largeLogin.status,413,'small auth body limit enforced before opening the unreachable database');
  const api=await fetch(origin+'/api/auth/me');assert.equal(api.status,500);const body=await api.text();assert.ok(!body.includes(config.database.user)&&!body.includes(config.database.password)&&!body.includes('PDO')&&!body.includes('mysql:'));assert.deepEqual(JSON.parse(body),{error:'Le service est momentanément indisponible.'});
  if(process.env.OVH_MYSQL_TEST_DSN){
   assert.match(process.env.OVH_MYSQL_TEST_DSN,/^mysql:host=127\.0\.0\.1;port=\d+;dbname=reparapid_test_[a-z0-9_]+;charset=utf8mb4$/);
   config.database={dsn:process.env.OVH_MYSQL_TEST_DSN,user:process.env.OVH_MYSQL_TEST_USER||'root',password:process.env.OVH_MYSQL_TEST_PASSWORD||''};
   await writeFile(file,'<?php\nreturn json_decode('+quote(JSON.stringify(config))+',true,512,JSON_THROW_ON_ERROR);\n',{mode:0o600});
   const anonymous=await fetch(origin+'/api/auth/me');assert.equal(anonymous.status,401,'real PDO/bootstrap reaches authentication guard');
   const marketing=await fetch(origin+'/api/admin/marketing');assert.equal(marketing.status,401,'packaged marketing is admin-only');assert.equal(marketing.headers.get('cache-control'),'no-store');
   const cron=spawnSync(process.env.PHP_BINARY||'php',[path.join(out,'app/bin/process-notifications.php'),file],{encoding:'utf8'});assert.equal(cron.status,0,cron.stderr||cron.stdout);assert.equal(JSON.parse(cron.stdout).ok,true);
  }
  assert.ok(!logs.includes(config.database.user)&&(!config.database.password||!logs.includes(config.database.password)));
 }finally{child.kill('SIGTERM');if(child.exitCode===null)await once(child,'exit');await rm(root,{recursive:true,force:true});}
});
