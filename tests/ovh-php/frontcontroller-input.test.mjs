import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,cp,writeFile,rm} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const quote=value=>"'"+value.replaceAll('\\','\\\\').replaceAll("'","\\'")+"'";
test('HTTP envelopes and declared per-route limits reject before opening php://input or a database',async()=>{
 const root=await mkdtemp('/private/tmp/reparapid-input-order-');await mkdir(path.join(root,'public'));await mkdir(path.join(root,'app'));
 await cp(new URL('../../ovh/php/public/index.php',import.meta.url),path.join(root,'public/index.php'));
 const http=fileURLToPath(new URL('../../ovh/php/src/Http.php',import.meta.url));
 await writeFile(path.join(root,'app/bootstrap.php'),`<?php namespace Reparapid\\Ovh; require ${quote(http)}; function loadConfiguration(string $path):array{return ['origin'=>'https://reparapid.example.invalid','production'=>true,'publicPath'=>'/fixture-public','assetManifest'=>[]];} function applicationFromConfiguration(array $config):never{throw new \\RuntimeException('DATABASE_MUST_NOT_BE_OPENED');} final class PublicAssets {public static function response(Request $request,string $path,array $manifest,bool $secure):Response{return new Response(200,'fixture public response');}}`);
 const origin='https://reparapid.example.invalid',headers={Host:'reparapid.example.invalid',Origin:origin,'Content-Type':'application/json'};
 const cases=[
  {label:'wrong host',target:'/api/store',headers:{...headers,Host:'other.invalid'},status:400},
  {label:'CGI HTTP_HOST supplies a missing Host header',method:'GET',target:'/',headers:{},serverHost:headers.Host,status:200},
  {label:'an explicit mixed-case Host stays authoritative over CGI',method:'GET',target:'/',headers:{hOsT:'other.invalid'},serverHost:headers.Host,status:400},
  {label:'a valid explicit Host is not overwritten by CGI',method:'GET',target:'/',headers:{host:headers.Host},serverHost:'other.invalid',status:200},
  {label:'duplicate Host headers remain invalid',method:'GET',target:'/',headers:{Host:headers.Host,host:headers.Host},serverHost:headers.Host,status:400},
  {label:'a non-string CGI Host is not coerced',method:'GET',target:'/',headers:{},serverHost:[headers.Host],status:400},
  {label:'a missing CGI Host stays invalid',method:'GET',target:'/',headers:{},status:400},
  {label:'wrong origin',target:'/api/store',headers:{...headers,Origin:'https://other.invalid'},status:403},
  {label:'insecure transport',target:'/api/store',headers,https:'off',status:308},
  {label:'bad target',target:'/api/%QQ',headers,status:400},
  {label:'non JSON',target:'/api/auth/login',headers:{...headers,'Content-Type':'text/plain'},status:415},
  {label:'compressed JSON',target:'/api/auth/login',headers:{...headers,'Content-Encoding':'gzip'},status:415},
  {label:'ambiguous Content-Length',target:'/api/auth/login',headers:{...headers,'Content-Length':'1, 2'},status:400},
  {label:'overflowing Content-Length',target:'/api/auth/login',headers:{...headers,'Content-Length':'999999999999999999999999999999999999'},status:413},
  ...[
   ['/api/auth/login','POST',4096],['/api/public/repair-intake/register','POST',48*1024],
   ['/api/client/repair-intake','POST',48*1024],['/api/admin/repairs/fixture/proposal','POST',48*1024],
   ['/api/admin/notifications','PUT',16*1024],['/api/client/repairs/fixture/delivery','POST',8192],
   ['/api/admin/repairs/fixture/delivery','POST',8192],['/api/client/repairs/fixture/proposal','POST',1024],
   ['/api/client/portal','POST',1024],['/api/client/repairs/fixture/parts/part/available','POST',1024],['/api/store','PUT',20*1024*1024],
  ].map(([target,method,max])=>({label:method+' '+target,target,method,headers:{...headers,'Content-Length':String(max+1)},status:413})),
  {label:'actual small login body without Content-Length',target:'/api/auth/login',headers,body:' '.repeat(4097),status:413,inputOpened:true},
  {label:'logout preserves the non-JSON contract and reaches the controlled unavailable app',target:'/api/auth/logout',headers:{Host:headers.Host,Origin:origin},status:500,inputOpened:true},
 ];
 try{for(const scenario of cases){
  const file=path.join(root,'request.json');await writeFile(file,JSON.stringify(scenario));
  const result=spawnSync(process.env.PHP_BINARY||'php',[fileURLToPath(new URL('./frontcontroller-input-runner.php',import.meta.url)),file,path.join(root,'public/index.php')],{encoding:'utf8'});
  assert.equal(result.status,0,result.stderr);const observed=JSON.parse(result.stdout);
  assert.equal(observed.status,scenario.status,scenario.label+' status');
  assert.equal(observed.inputOpened,scenario.inputOpened??false,scenario.label+' read the input too early');
  assert.ok(!result.stderr.includes('DATABASE_MUST_NOT_BE_OPENED'));
 }}finally{await rm(root,{recursive:true,force:true});}
});
