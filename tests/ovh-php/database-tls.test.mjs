import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,chmod,rm,realpath,symlink,copyFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import net from 'node:net';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const runner=fileURLToPath(new URL('./database-tls-runner.php',import.meta.url));
const quote=value=>"'"+value.replaceAll('\\','\\\\').replaceAll("'","\\'")+"'";
const phpValue=value=>typeof value==='string'?quote(value):typeof value==='boolean'?String(value):'['+Object.entries(value).map(([k,v])=>quote(k)+'=>'+phpValue(v)).join(',')+']';
const remote='mysql:host=database.example.invalid;port=3306;dbname=reparapid_test_fixture;charset=utf8mb4';
const database=dsn=>({dsn,user:'synthetic',password:'synthetic-password'});
function call(input){
 const run=spawnSync(process.env.PHP_BINARY||'php',[runner],{input:JSON.stringify(input),encoding:'utf8'});
 assert.equal(run.status,0,run.stderr||run.stdout);return JSON.parse(run.stdout);
}
async function fixture(fn){
 const temp=await mkdtemp(path.join(tmpdir(),'reparapid-mysql-tls-'));const root=await realpath(temp);
 const publicPath=path.join(root,'public');const privatePath=path.join(root,'private');await mkdir(publicPath);await mkdir(privatePath);
 try{await fn({root,publicPath,privatePath,plan:db=>call({database:db,publicPath})});}finally{await rm(root,{recursive:true,force:true});}
}
async function certificate(privatePath){
 const ca=path.join(privatePath,'synthetic-ca.pem');
 const key=path.join(privatePath,'synthetic-ca.key');
 const run=spawnSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-days','1','-subj','/CN=Reparapid synthetic test CA','-keyout',key,'-out',ca],{encoding:'utf8'});
 assert.equal(run.status,0,'Unable to create a temporary synthetic CA');await chmod(ca,0o600);await chmod(key,0o600);return ca;
}
test('remote MySQL defaults to verify-full and refuses configuration without a trusted CA',async()=>fixture(async({publicPath,privatePath})=>{
 const manifest=path.join(privatePath,'assets.json');await writeFile(manifest,'{}');const file=path.join(privatePath,'config.php');
 const config={origin:'https://reparapid.example.invalid',publicPath,assetManifest:manifest,production:true,database:database(remote)};
 await writeFile(file,'<?php return '+phpValue(config)+';',{mode:0o600});
 assert.equal(call({action:'load',file}).ok,false,'Remote credentials must not be accepted without authenticated TLS');
}));
test('encrypted MySQL is an explicit opt-in that requests TLS without requiring server identity',async()=>fixture(async({publicPath,privatePath,plan})=>{
 const config={...database(remote),tlsMode:'encrypted'};
 const result=plan(config);assert.equal(result.ok,true);assert.equal(result.tls,true);assert.equal(result.verify,false);assert.equal(result.cipher,'DEFAULT');assert.equal(result.ca,null);
 const local=plan({...config,dsn:'mysql:host=127.0.0.1;dbname=reparapid_test_fixture;charset=utf8mb4'});assert.equal(local.ok,true);assert.equal(local.tls,true,'Encrypted mode must not become plaintext on loopback');
 assert.equal(plan({...database(remote),tlsMode:'verify-full'}).ok,false,'Explicit strict mode must still require the CA');
 for(const tlsMode of ['',null,false,'required','encrypted ','VERIFY-FULL'])assert.equal(plan({...database(remote),tlsMode}).ok,false,'Invalid modes must not select encrypted mode');
 const manifest=path.join(privatePath,'assets.json');await writeFile(manifest,'{}');const file=path.join(privatePath,'config.php');
 await writeFile(file,'<?php return '+phpValue({origin:'https://reparapid.example.invalid',publicPath,assetManifest:manifest,production:true,database:config})+';',{mode:0o600});
 assert.equal(call({action:'load',file}).ok,true,'The private opt-in must pass the real configuration loader');
}));
test('only exact loopback TCP or a real canonical Unix socket may omit MySQL TLS',async()=>fixture(async({root,plan})=>{
 for(const host of ['127.0.0.1','::1']){const result=plan(database(`mysql:host=${host};port=33079;dbname=reparapid_test_fixture;charset=utf8mb4`));assert.equal(result.ok,true,host);assert.equal(result.tls,false);assert.equal(result.persistent,false);assert.equal(result.emulated,false);assert.equal(result.multiStatements,false);}
 for(const host of ['localhost','127.1','127.0.0.2','127.000.000.001','2130706433','0x7f000001','[::1]','::ffff:127.0.0.1','127.0.0.1.example.invalid','database.example.invalid'])assert.equal(plan(database(`mysql:host=${host};dbname=reparapid_test_fixture;charset=utf8mb4`)).ok,false,host);
 const socketPath=path.join(root,'mysql.sock');const server=net.createServer();await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(socketPath,resolve);});
 try{assert.equal(plan(database(`mysql:unix_socket=${socketPath};dbname=reparapid_test_fixture;charset=utf8mb4`)).ok,true);}finally{await new Promise(resolve=>server.close(resolve));}
 assert.equal(plan(database(`mysql:unix_socket=${socketPath};dbname=reparapid_test_fixture;charset=utf8mb4`)).ok,false,'Missing socket must not be treated as local');
}));
test('ambiguous DSNs and connection/security overrides are rejected rather than ignored',async()=>fixture(async({plan})=>{
 for(const dsn of [
  'mysql:dbname=reparapid_test_fixture;charset=utf8mb4',
  'mysql:host=127.0.0.1;host=database.example.invalid;dbname=reparapid_test_fixture;charset=utf8mb4',
  'mysql:host=database.example.invalid;host=127.0.0.1;dbname=reparapid_test_fixture;charset=utf8mb4',
  'mysql:host=127.0.0.1;port=3306;port=33079;dbname=reparapid_test_fixture;charset=utf8mb4',
  'mysql:host=127.0.0.1;;dbname=reparapid_test_fixture;charset=utf8mb4',
  'mysql:host=127.0.0.1 ;dbname=reparapid_test_fixture;charset=utf8mb4',
  'mysql:host=127.0.0.1;dbname=reparapid_test_fixture;charset=utf8mb4;charset=latin1',
  'mysql:host=127.0.0.1;port=0;dbname=reparapid_test_fixture;charset=utf8mb4',
  'mysql:host=127.0.0.1;port=65536;dbname=reparapid_test_fixture;charset=utf8mb4',
  'mysql:host=127.0.0.1;dbname=reparapid_test_fixture;charset=utf8mb4;sslmode=DISABLED',
  'mysql:host=127.0.0.1;unix_socket=/tmp/mysql.sock;dbname=reparapid_test_fixture;charset=utf8mb4',
  'mysql:host=127.0.0.1;dbname=reparapid_test_fixture;charset=utf8mb4;user=other',
  'mysql:host=127.0.0.1\n;dbname=reparapid_test_fixture;charset=utf8mb4',
 ])assert.equal(plan(database(dsn)).ok,false,dsn);
 for(const extra of [{options:{sslVerify:false}},{tls:false},{tlsCaFile:false},{tlsCaFile:null},{verifyServerCertificate:false}])assert.equal(plan({...database(remote),...extra}).ok,false);
 assert.equal(plan({...database('mysql:host=127.0.0.1;dbname=reparapid_test_fixture;charset=utf8mb4'),tlsCaFile:null}).ok,false,'An explicit invalid CA must not silently become the local exception');
}));
test('a configured CA enables verified TLS even on loopback and cannot be served publicly',async()=>fixture(async({publicPath,privatePath,plan})=>{
 const ca=await certificate(privatePath);const config={...database(remote),tlsCaFile:ca};
 for(const dsn of [remote,'mysql:host=127.0.0.1;dbname=reparapid_test_fixture;charset=utf8mb4']){const result=plan({...config,dsn});assert.equal(result.ok,true);assert.equal(result.tls,true);assert.equal(result.ca,ca);assert.equal(result.verify,true);assert.equal(result.persistent,false);}
 const publicCa=path.join(publicPath,'ca.pem');await copyFile(ca,publicCa);
 const link=path.join(privatePath,'linked-ca.pem');await symlink(ca,link);
 const bad=path.join(privatePath,'invalid.pem');await writeFile(bad,'not a certificate',{mode:0o600});
 for(const tlsMode of ['verify-full','encrypted'])for(const tlsCaFile of [publicCa,link,bad,false,null])assert.equal(plan({...config,tlsMode,tlsCaFile}).ok,false,'An invalid CA must not be ignored in '+tlsMode);
 await chmod(ca,0o666);assert.equal(plan(config).ok,false,'Writable trust material must be rejected');
}));
