import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,chmod,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const quote=value=>"'"+value.replaceAll('\\','\\\\').replaceAll("'","\\'")+"'";
test('OVH configuration requires a private file, supported runtime, secure origin and separate public/manifest paths',async()=>{
 const root=await mkdtemp(path.join(tmpdir(),'reparapid-php-config-'));const publicPath=path.join(root,'public');const privatePath=path.join(root,'private');await mkdir(publicPath);await mkdir(privatePath);const manifest=path.join(privatePath,'assets.json');await writeFile(manifest,'{}');const file=path.join(privatePath,'config.php');
 const fields={origin:'https://reparapid.example.invalid',publicPath,assetManifest:manifest,production:true,database:{dsn:'mysql:host=127.0.0.1;dbname=reparapid_test_fixture;charset=utf8mb4',user:'synthetic',password:'synthetic-password'},notificationEnv:{MAIL_TEST_RECIPIENT:'test@example.invalid'}};
 const phpValue=value=>typeof value==='string'?quote(value):typeof value==='boolean'?String(value):'['+Object.entries(value).map(([k,v])=>quote(k)+'=>'+phpValue(v)).join(',')+']';
 const write=async(value,target=file)=>{await writeFile(target,'<?php\nreturn '+phpValue(value)+';\n',{mode:0o600});await chmod(target,0o600);};
 const call=target=>{const run=spawnSync(process.env.PHP_BINARY||'php',[fileURLToPath(new URL('./notification-config-runner.php',import.meta.url))],{input:JSON.stringify({file:target}),encoding:'utf8'});assert.equal(run.status,0,run.stderr||run.stdout);return JSON.parse(run.stdout);};
 try{
  await write(fields);const valid=call(file);assert.equal(valid.ok,true);assert.equal(valid.origin,fields.origin);assert.equal(valid.production,true);assert.ok(valid.notificationKeys.includes('APP_ORIGIN'));
  for(const origin of ['http://example.invalid','https://user:pass@example.invalid','https://reparapid.example.invalid/','https://example.invalid/path','https://example.invalid?bad=yes']){await write({...fields,origin});assert.equal(call(file).ok,false,origin);}
  await write({...fields,origin:'http://127.0.0.1:8080',production:false});assert.equal(call(file).ok,true);
  await write({...fields,database:{...fields.database,dsn:'sqlite:/somewhere.sqlite'}});assert.equal(call(file).ok,false);
  await write({...fields,assetManifest:path.join(publicPath,'assets.json')});assert.equal(call(file).ok,false);
  await write(fields,path.join(publicPath,'config.php'));assert.equal(call(path.join(publicPath,'config.php')).ok,false);
  await write(fields);await chmod(file,0o644);assert.equal(call(file).ok,false,'world-readable secrets rejected');
 }finally{await rm(root,{recursive:true,force:true});}
});
