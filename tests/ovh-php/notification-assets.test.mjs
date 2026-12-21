import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,symlink,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
test('OVH public assets use exact manifest, canonical aliases, hashes, MIME and no private-file or symlink fallback',async()=>{
 const root=await mkdtemp(path.join(tmpdir(),'reparapid-php-assets-'));const publicRoot=path.join(root,'public');await mkdir(path.join(publicRoot,'assets'),{recursive:true});await mkdir(path.join(publicRoot,'guides'),{recursive:true});
 const files={'index.html':['<h1>fixture</h1>','text/html; charset=utf-8'],'assets/site-abcd1234.js':['console.log("fixture");','text/javascript; charset=utf-8'],'guides/index.html':['<h1>Guides</h1>','text/html; charset=utf-8']};
 const assets={};for(const [filename,[body,contentType]] of Object.entries(files)){await writeFile(path.join(publicRoot,filename),body);assets['/'+filename]={filename,contentType,sha256:createHash('sha256').update(body).digest('hex')};}assets['/']=assets['/index.html'];assets['/guides/']=assets['/guides/index.html'];
 const manifest={assets,redirects:{'/guides':'/guides/','/guides/index.html':'/guides/'}};
 const call=(target,method='GET',value=manifest)=>{const run=spawnSync(process.env.PHP_BINARY||'php',[fileURLToPath(new URL('./notification-assets-runner.php',import.meta.url))],{input:JSON.stringify({root:publicRoot,manifest:value,target,method}),encoding:'utf8'});assert.equal(run.status,0,run.stderr||run.stdout);return JSON.parse(run.stdout);};
 try{
  assert.equal(call('/').status,200);assert.equal(call('/?q=synthetic').status,200);assert.equal(call('/guides').status,308);assert.equal(call('/guides').headers.Location,'/guides/');assert.equal(call('/guides/').status,200);
  const asset=call('/assets/site-abcd1234.js');assert.equal(asset.headers['Content-Type'],'text/javascript; charset=utf-8');assert.equal(Buffer.from(asset.body,'base64').toString(),files['assets/site-abcd1234.js'][0]);assert.match(asset.headers['Content-Security-Policy'],/default-src 'self'/);
  assert.equal(asset.headers['Cache-Control'],'public, max-age=31536000, immutable','fingerprinted files stay in the browser');assert.equal(asset.headers.Vary,'Accept-Encoding');
  assert.equal(call('/').headers['Cache-Control'],'no-store','pages are always fetched again');
  assert.equal(call('/','POST').status,405);assert.equal(call('/assets/site-abcd1234.js','HEAD').status,200);
  await writeFile(path.join(publicRoot,'.env'),'PRIVATE');await writeFile(path.join(publicRoot,'dump.json'),'PRIVATE');await writeFile(path.join(publicRoot,'index.php'),'<?php PRIVATE');
  for(const target of ['/.env','/dump.json','/index.php','/server/application.mjs','/api/store','/unknown','/../index.html','/%2e%2e/index.html','/%252eenv','/guides/unknown/'])assert.equal(call(target).status,404,target);
  assert.equal(call('/%ZZ').status,400);assert.equal(call('/%FF').status,400);
  await writeFile(path.join(publicRoot,'assets/site-abcd1234.js'),'changed');assert.equal(call('/assets/site-abcd1234.js').status,503,'unverified changed bytes fail closed');
  await rm(path.join(publicRoot,'assets/site-abcd1234.js'));await writeFile(path.join(root,'private.js'),'console.log("fixture");');await symlink(path.join(root,'private.js'),path.join(publicRoot,'assets/site-abcd1234.js'));assert.equal(call('/assets/site-abcd1234.js').status,404);
  const malicious={assets:{'/download':{filename:'../private.js',contentType:'text/javascript; charset=utf-8',sha256:createHash('sha256').update('console.log("fixture");').digest('hex')}},redirects:{}};assert.equal(call('/download','GET',malicious).status,404);
 }finally{await rm(root,{recursive:true,force:true});}
});
