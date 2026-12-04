import {test} from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {readFileSync,readdirSync} from 'node:fs';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {createApplication} from '../server/application.mjs';
import {openDatabase} from '../server/database.mjs';
import {token,digest} from '../server/security.mjs';
import worker from '../cloudflare/worker.mjs';
import {buildMarketingSummary,withMarketingSummary} from '../server/marketing-summary.mjs';
import {provisioningStatements,scopedDatabase} from '../server/workshop-scope.mjs';
import {emptyStore} from './.compiled/domain.cjs';

const origin='https://marketing.example';
async function fixture(t,kind){
  const expected=buildMarketingSummary({PUBLIC_SITE_ORIGIN:origin,PUBLIC_GA4_ID:'G-TEST123456',PUBLIC_CLARITY_ID:'test123456'});
  let html=withMarketingSummary('<html><head></head><body>PUBLIC_ONLY</body></html>',expected),sqlite,app,call,assetReads=0;
  const directory=await mkdtemp(path.join(tmpdir(),'reparapid-marketing-fixture-'));await writeFile(path.join(directory,'index.html'),html);
  t.after(()=>rm(directory,{recursive:true,force:true}));
  if(kind==='node'){
    sqlite=openDatabase(':memory:');app=createApplication({database:sqlite,origin,distPath:directory,notificationPollingMs:0});app.server.listen(0,'127.0.0.1');await once(app.server,'listening');
    const base='http://127.0.0.1:'+app.server.address().port;call=(url,options)=>fetch(base+url,options);
    t.after(async()=>{app.server.closeAllConnections();await new Promise(resolve=>app.server.close(resolve));sqlite.close();});
  }else{
    sqlite=new DatabaseSync(':memory:');const migrations=new URL('../cloudflare/migrations/',import.meta.url);
    for(const name of readdirSync(migrations).filter(name=>name.endsWith('.sql')).sort())sqlite.exec(readFileSync(new URL(name,migrations),'utf8'));
    const db={prepare(sql){const statement=(values=[])=>({bind(...p){return statement(p);},execute(){const results=sqlite.prepare(sql).all(...values);return {results,meta:sqlite.prepare('SELECT changes() changes').get(),success:true};},async run(){return this.execute();},async all(){return this.execute();},async first(){return this.execute().results[0]??null;}});return statement();},async batch(statements){sqlite.exec('BEGIN');try{const out=statements.map(s=>s.execute());sqlite.exec('COMMIT');return out;}catch(e){sqlite.exec('ROLLBACK');throw e;}}};
    const env={DB:db,APP_ORIGIN:origin,RESEND_API_KEY:'SYNTHETIC_PRIVATE_KEY',ASSETS:{async fetch(req){assetReads++;assert.equal(new URL(req.url).pathname,'/index.html');return new Response(html,{headers:{'Content-Type':'text/html'}});}}};
    call=(url,options)=>worker.fetch(new Request(origin+url,options),env,{waitUntil(){}});t.after(()=>sqlite.close());
  }
  sqlite.prepare("INSERT INTO admin(id,email,password_hash,role) VALUES(1,'principal@example.invalid','SYNTHETIC_PASSWORD_HASH','admin')").run();
  const at=Date.now()-1000;
  const cookie=(staff=false)=>{const value=token(),csrf=token();if(staff){const id=crypto.randomUUID();sqlite.prepare("INSERT INTO staff_admins VALUES(?,'root','Fixture','staff@example.invalid','SYNTHETIC_HASH',1,1,1)").run(id);sqlite.prepare("INSERT INTO staff_sessions VALUES(?,'root',?,?,?,?)").run(digest(value),id,csrf,Date.now()+60000,at);}else sqlite.prepare('INSERT INTO sessions VALUES(?,1,?,?,?)').run(digest(value),csrf,Date.now()+60000,at);return {cookie:'__Host-clinique_session='+value,csrf,hash:digest(value)};};
  const principal=cookie(),staff=cookie(true);
  const tenantId='11111111-2222-4333-8444-555555555555',tenantStore=emptyStore();
  for(const row of provisioningStatements({id:tenantId,email:'tenant@example.invalid',password_hash:'SYNTHETIC',workshop_name:'Tenant fixture',name:'Tenant'},{at:Date.now(),store:tenantStore,guard:{sql:'1',values:[]}},kind==='node'?'node':'d1'))sqlite.prepare(row.sql).run(...row.values);
  const tenantValue=token(),tenantCsrf=token();scopedDatabase(sqlite,tenantId).prepare('INSERT INTO sessions VALUES(?,1,?,?,?)').run(digest(tenantValue),tenantCsrf,Date.now()+60000,at);sqlite.prepare("INSERT INTO saas_session_index VALUES(?,?,'admin',?)").run(digest(tenantValue),tenantId,Date.now()+60000);
  const tenant={cookie:'__Host-clinique_session='+tenantValue,csrf:tenantCsrf};
  const request=async(auth={},url='/api/admin/marketing',method='GET')=>{const r=await call(url,{method,headers:{Origin:origin,...(auth.cookie?{Cookie:auth.cookie}:{}),...(auth.csrf?{'X-CSRF-Token':auth.csrf}:{})}});return {status:r.status,data:await r.json(),headers:r.headers};};
  return {expected,sqlite,principal,staff,tenant,request,seenAt:at,assetReads:()=>assetReads,async invalid(){html='<html><head></head></html>';await writeFile(path.join(directory,'index.html'),html);}};
}
for(const kind of ['node','worker']){
  test(`${kind}: root administrators receive only the generated technical snapshot`,async t=>{
    const f=await fixture(t,kind);
    for(const auth of [f.principal,f.staff]){const r=await f.request(auth);assert.equal(r.status,200,JSON.stringify(r.data));assert.deepEqual(r.data,f.expected);assert.equal(r.headers.get('Cache-Control'),'no-store');assert.doesNotMatch(JSON.stringify(r.data),/SYNTHETIC|password|csrf|client|repairId/);}
    assert.equal(f.sqlite.prepare('SELECT seen_at FROM sessions WHERE token_hash=?').get(f.principal.hash).seen_at,f.seenAt);
    assert.equal(f.sqlite.prepare('SELECT seen_at FROM staff_sessions WHERE token_hash=?').get(f.staff.hash).seen_at,f.seenAt);
  });
  test(`${kind}: anonymous clients and other workshops cannot inspect site marketing`,async t=>{
    const f=await fixture(t,kind);assert.equal((await f.request()).status,401);assert.equal((await f.request({cookie:'__Host-clinique_client_session='+token()})).status,401);assert.equal((await f.request(f.tenant)).status,403);assert.equal(f.assetReads(),0);
  });
  test(`${kind}: invalid snapshot fails closed and endpoint accepts no mutations or query`,async t=>{
    const f=await fixture(t,kind);assert.equal((await f.request(f.principal,'/api/admin/marketing?client=PRIVATE')).status,400);assert.equal((await f.request(f.principal,'/api/admin/marketing','POST')).status,405);await f.invalid();const r=await f.request(f.principal);assert.equal(r.status,503);assert.doesNotMatch(JSON.stringify(r.data),/PUBLIC_ONLY|password|path|SYNTHETIC/);
  });
}
