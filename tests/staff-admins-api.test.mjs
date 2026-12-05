import {test} from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {readFileSync,readdirSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import nodeCrypto from 'node:crypto';
import {createApplication} from '../server/application.mjs';
import {openDatabase} from '../server/database.mjs';
import {hashPassword,digest} from '../server/security.mjs';
import worker from '../cloudflare/worker.mjs';
import {hashPassword as workerHash} from '../cloudflare/security.mjs';
import {emptyStore} from './.compiled/domain.cjs';
import {faultSuggestions} from './.compiled/repair-intake-domain.cjs';
import {provisioningStatements,scopedDatabase} from '../server/workshop-scope.mjs';

const principalEmail='principal-staff-fixture@example.invalid',principalPassword='Synthetic principal phrase 2026!';
const staffPassword='Synthetic staff phrase 2026!',newPassword='Synthetic replacement phrase 2026!';
let encoded;const hashes={};
async function fixture(t,kind){
  encoded=hashes[kind]??=await (kind==='node'?hashPassword:workerHash)(principalPassword);
  let sqlite,app,call,afterHash;const origin=kind==='node'?'http://127.0.0.1:3041':'https://staff.example';
  const hashDone=()=>{if(afterHash){const hook=afterHash;afterHash=null;hook();}};
  if(kind==='node'){
    sqlite=openDatabase(':memory:');app=createApplication({database:sqlite,origin,notificationPollingMs:0,hashLimiter:async fn=>{const value=await fn();hashDone();return value;}});
    app.server.listen(0,'127.0.0.1');await once(app.server,'listening');
    const base='http://127.0.0.1:'+app.server.address().port;
    call=(url,options)=>fetch(base+url,options);
    t.after(async()=>{app.server.closeAllConnections();await new Promise(resolve=>app.server.close(resolve));sqlite.close();});
  }else{
    const raw=nodeCrypto.scrypt;
    t.mock.method(nodeCrypto,'scrypt',function(...args){const callback=args.pop();return raw.call(this,...args,(error,value)=>{if(!error)hashDone();callback(error,value);});});
    sqlite=new DatabaseSync(':memory:');
    const directory=new URL('../cloudflare/migrations/',import.meta.url);
    for(const name of readdirSync(directory).filter(name=>name.endsWith('.sql')).sort())sqlite.exec(readFileSync(new URL(name,directory),'utf8'));
    const db={prepare(sql){const statement=(values=[])=>({sql,bind(...bindings){return statement(bindings);},execute(){const results=sqlite.prepare(sql).all(...values);return {results,meta:sqlite.prepare('SELECT changes() changes').get(),success:true};},async run(){return this.execute();},async all(){return this.execute();},async first(){return this.execute().results[0]??null;}});return statement();},async batch(statements){sqlite.exec('BEGIN IMMEDIATE');try{const result=statements.map(s=>s.execute());sqlite.exec('COMMIT');return result;}catch(e){sqlite.exec('ROLLBACK');throw e;}}};
    call=(url,options)=>worker.fetch(new Request(origin+url,options),{DB:db},{waitUntil(){}});
    t.after(()=>sqlite.close());
  }
  sqlite.prepare("INSERT INTO admin(id,email,password_hash,role) VALUES(1,?,?,'admin')").run(principalEmail,encoded);
  const request=async(url,{method='GET',body,cookie='',csrf='',headers={}}={})=>{
    const r=await call(url,{method,headers:{Origin:origin,...(body===undefined?{}:{'Content-Type':'application/json'}),...(cookie?{Cookie:cookie}:{}),...(csrf?{'X-CSRF-Token':csrf}:{}),...headers},...(body===undefined?{}:{body:JSON.stringify(body)})});
    return {status:r.status,data:await r.json(),cookie:r.headers.get('Set-Cookie')?.split(';')[0]||''};
  };
  const login=async(email,password)=>{const r=await request('/api/auth/login',{method:'POST',body:{email,password}});return {...r,auth:{cookie:r.cookie,csrf:r.data.csrfToken}};};
  const principal=await login(principalEmail,principalPassword);assert.equal(principal.status,200);
  const create=(extra={},auth=principal.auth)=>request('/api/admin/administrators',{...auth,method:'POST',body:{name:'Synthetic colleague',email:'colleague@example.invalid',password:staffPassword,currentPassword:principalPassword,...extra}});
  return {sqlite,request,login,principal,create,origin,call,setAfterHash:hook=>{afterHash=hook;}};
}
for(const kind of ['node','worker']){
  test(`${kind}: principal creates a private staff account without altering legacy credentials`,async t=>{
    const f=await fixture(t,kind),before=f.sqlite.prepare('SELECT * FROM admin').get();
    const result=await f.create();assert.equal(result.status,201,JSON.stringify(result.data));
    const a=result.data.administrator;assert.match(a.id,/^[a-f0-9-]{36}$/);assert.equal(a.name,'Synthetic colleague');assert.equal(a.enabled,true);assert.equal(a.isPrincipal,false);
    assert.deepEqual(f.sqlite.prepare('SELECT * FROM admin').get(),before);
    const list=await f.request('/api/admin/administrators',f.principal.auth);assert.equal(list.status,200);assert.equal(list.data.limit,20);assert.equal(list.data.administrators[0].id,'principal');assert.equal(list.data.administrators[0].createdAt,null);
    assert.ok(!JSON.stringify(list.data).includes('password'));
    assert.equal(f.principal.data.user.canManageAdmins,true);
    const staff=await f.login(a.email,staffPassword);assert.equal(staff.status,200,JSON.stringify(staff.data));assert.equal(staff.data.user.role,'admin');assert.equal(staff.data.user.canManageAdmins,false);
    assert.equal((await f.request('/api/store',staff.auth)).status,200);
    assert.equal((await f.request('/api/super-admin/registrations',staff.auth)).status,403);
    assert.equal((await f.request('/api/admin/administrators',staff.auth)).status,403);
  });
  test(`${kind}: staff management requires principal origin CSRF current password and strict input`,async t=>{
    const f=await fixture(t,kind);
    assert.equal((await f.create({},{})).status,401);
    assert.equal((await f.create({},{cookie:f.principal.cookie})).status,403);
    assert.equal((await f.create({},{...f.principal.auth,headers:{Origin:'https://foreign.invalid'}})).status,403);
    assert.equal((await f.create({role:'super_admin'})).status,400);
    assert.equal((await f.create({name:'x\u0000y'})).status,400);
    assert.equal((await f.create({currentPassword:'Incorrect synthetic password'})).status,400);
    assert.equal(f.sqlite.prepare('SELECT COUNT(*) n FROM staff_admins').get().n,0);
  });
  test(`${kind}: disabling or resetting a staff account revokes only its own sessions`,async t=>{
    const f=await fixture(t,kind),a=(await f.create()).data.administrator;
    const staff=await f.login(a.email,staffPassword);
    let r=await f.request('/api/admin/administrators/'+a.id,{...f.principal.auth,method:'PUT',body:{enabled:false,currentPassword:principalPassword}});assert.equal(r.status,200,JSON.stringify(r.data));
    assert.equal((await f.request('/api/auth/me',staff.auth)).status,401);
    assert.equal((await f.request('/api/auth/me',f.principal.auth)).status,200);
    assert.equal((await f.login(a.email,staffPassword)).status,401);
    r=await f.request('/api/admin/administrators/'+a.id,{...f.principal.auth,method:'PUT',body:{enabled:true,currentPassword:principalPassword}});assert.equal(r.status,200);
    assert.equal((await f.request('/api/auth/me',staff.auth)).status,401);
    const again=await f.login(a.email,staffPassword);
    r=await f.request('/api/admin/administrators/'+a.id+'/password',{...f.principal.auth,method:'POST',body:{newPassword,currentPassword:principalPassword}});assert.equal(r.status,200,JSON.stringify(r.data));
    assert.equal((await f.request('/api/auth/me',again.auth)).status,401);
    assert.equal((await f.login(a.email,newPassword)).status,200);
    assert.equal((await f.login(principalEmail,principalPassword)).status,200);
  });
  test(`${kind}: staff changes its own password and can save the workshop but cannot target principal`,async t=>{
    const f=await fixture(t,kind),a=(await f.create()).data.administrator,staff=await f.login(a.email,staffPassword);
    const store=await f.request('/api/store',staff.auth);const data=store.data;data.settings.workshop='Staff fixture update';
    assert.equal((await f.request('/api/store',{...staff.auth,method:'PUT',body:{revision:data.revision,data}})).status,200);
    const own=await f.request('/api/auth/password',{...staff.auth,method:'POST',body:{currentPassword:staffPassword,newPassword}});assert.equal(own.status,200,JSON.stringify(own.data));
    assert.equal((await f.request('/api/auth/me',staff.auth)).status,401);assert.equal((await f.login(a.email,newPassword)).status,200);
    assert.equal((await f.login(principalEmail,principalPassword)).status,200);
    assert.equal((await f.request('/api/admin/administrators/principal',{...f.principal.auth,method:'PUT',body:{enabled:false,currentPassword:principalPassword}})).status,404);
  });
  test(`${kind}: addresses and limits are scoped safely across tenants`,async t=>{
    const f=await fixture(t,kind),id='11111111-2222-4333-8444-555555555555';
    const rows=provisioningStatements({id,email:'tenant@example.invalid',password_hash:encoded,workshop_name:'Synthetic tenant',name:'Tenant'},{at:Date.now(),store:emptyStore(),guard:{sql:'1',values:[]}},kind==='node'?'node':'d1');
    f.sqlite.exec('BEGIN');for(const row of rows)f.sqlite.prepare(row.sql).run(...row.values);f.sqlite.exec('COMMIT');
    const tenant=await f.login('tenant@example.invalid',principalPassword);
    const created=await f.create({email:'tenant-staff@example.invalid'},tenant.auth);assert.equal(created.status,201,JSON.stringify(created.data));
    const staff=await f.login('tenant-staff@example.invalid',staffPassword);assert.equal(staff.data.user.workshopId,id);
    assert.equal((await f.request('/api/admin/administrators/'+created.data.administrator.id,{...f.principal.auth,method:'PUT',body:{enabled:false,currentPassword:principalPassword}})).status,404);
    assert.equal((await f.create({email:'tenant@example.invalid'})).status,409);
    for(let i=0;i<20;i++)f.sqlite.prepare('INSERT INTO staff_admins(id,workshop_id,name,email,password_hash,enabled,created_at,updated_at) VALUES(?,?,?,?,?,0,1,1)').run(crypto.randomUUID(),'root','Fixture','cap'+i+'@example.invalid',encoded);
    assert.equal((await f.create()).status,409);
  });
  test(`${kind}: an approval cannot claim an email reserved by staff just before its transaction`,async t=>{
    const f=await fixture(t,kind),id=crypto.randomUUID(),address='approval-race@example.invalid',at=Date.now();
    f.sqlite.prepare("INSERT INTO registration_requests(id,name,email,workshop_name,message,password_hash,status,created_at,updated_at) VALUES(?,?,?,?,?,?,'pending',?,?)").run(id,'Fixture',address,'Fixture workshop','',encoded,at,at);
    const prepare=f.sqlite.prepare.bind(f.sqlite);let injected=false;
    f.sqlite.prepare=function(sql){
      if(!injected&&sql.startsWith('UPDATE registration_requests SET status=')){
        injected=true;prepare('INSERT INTO staff_admins(id,workshop_id,name,email,password_hash,enabled,created_at,updated_at) VALUES(?,?,?,?,?,1,?,?)').run(crypto.randomUUID(),'root','Race fixture',address,encoded,at,at);
      }
      return prepare(sql);
    };
    const result=await f.request('/api/super-admin/registrations/'+id+'/review',{...f.principal.auth,method:'POST',body:{decision:'approve',note:''}});
    assert.equal(injected,true);assert.equal(result.status,409,JSON.stringify(result.data));
    assert.equal(prepare('SELECT status FROM registration_requests WHERE id=?').get(id).status,'pending');
    assert.equal(prepare('SELECT COUNT(*) n FROM saas_workshops').get().n,0);
    assert.equal((await f.request('/api/auth/me',f.principal.auth)).status,200);
  });
  test(`${kind}: principal hash or session changed during hashing cannot create an account`,async t=>{
    for(const mode of ['hash','session']){
      const f=await fixture(t,kind),old=f.sqlite.prepare('SELECT password_hash FROM admin').get().password_hash;
      f.setAfterHash(()=>{if(mode==='hash')f.sqlite.prepare('UPDATE admin SET password_hash=? WHERE id=1').run('SYNTHETIC_CONCURRENT_HASH');else f.sqlite.prepare('DELETE FROM sessions WHERE token_hash=?').run(digest(f.principal.cookie.split('=')[1]));});
      const result=await f.create();assert.equal(result.status,401,JSON.stringify(result.data));
      assert.equal(f.sqlite.prepare('SELECT COUNT(*) n FROM staff_admins').get().n,0);
      assert.equal(f.sqlite.prepare('SELECT password_hash FROM admin').get().password_hash,mode==='hash'?'SYNTHETIC_CONCURRENT_HASH':old);
    }
  });
  test(`${kind}: staff addresses cannot become client accounts and client addresses cannot become staff`,async t=>{
    const f=await fixture(t,kind),a=(await f.create()).data.administrator;
    const result=await f.request('/api/public/repair-intake/register',{method:'POST',body:{customer:{name:'Synthetic customer',email:a.email,phone:'0600000000',address:'1 rue Fictive, 75000 Paris'},password:staffPassword,intake:{requestId:crypto.randomUUID(),modelId:'ps5',customModel:'',selectedFaults:[faultSuggestions('ps5')[0]],description:'Synthetic fault fixture',serial:'',accessories:''}}});
    assert.equal(result.status,409,JSON.stringify(result.data));assert.equal(f.sqlite.prepare('SELECT COUNT(*) n FROM client_accounts').get().n,0);
    f.sqlite.prepare('INSERT INTO client_accounts(client_id,email,password_hash,enabled,created_at,updated_at) VALUES(?,?,?,1,1,1)').run('synthetic-client','reserved-client@example.invalid',encoded);
    assert.equal((await f.create({email:'reserved-client@example.invalid'})).status,409);
    assert.equal(f.sqlite.prepare('SELECT COUNT(*) n FROM staff_admins').get().n,1);
  });
  test(`${kind}: staff disabled while a store body streams cannot publish data or notifications`,async t=>{
    const f=await fixture(t,kind),a=(await f.create()).data.administrator,staff=await f.login(a.email,staffPassword);
    const store=(await f.request('/api/store',staff.auth)).data;store.settings.workshop='MUST_NOT_BE_PUBLISHED';
    const before=f.sqlite.prepare('SELECT * FROM workshop').get(),outbox=f.sqlite.prepare('SELECT COUNT(*) n FROM repair_notifications').get().n;
    const prepare=f.sqlite.prepare.bind(f.sqlite);let resolveTouch;const touched=new Promise(resolve=>{resolveTouch=resolve;});
    f.sqlite.prepare=function(sql){if(sql.startsWith('UPDATE staff_sessions SET seen_at='))queueMicrotask(resolveTouch);return prepare(sql);};
    let controller;const body=new ReadableStream({start(value){controller=value;controller.enqueue(new TextEncoder().encode('{"revision":'+store.revision+',"data":'));}});
    const pending=f.call('/api/store',{method:'PUT',headers:{Origin:f.origin,'Content-Type':'application/json',Cookie:staff.cookie,'X-CSRF-Token':staff.data.csrfToken},body,duplex:'half'});
    let timeout;
    try{
      await Promise.race([touched,new Promise((_,reject)=>{timeout=setTimeout(()=>reject(Error('Staff session was not authenticated')),2000);})]);clearTimeout(timeout);
      await new Promise(resolve=>setImmediate(resolve));
      prepare('UPDATE staff_admins SET enabled=0 WHERE id=?').run(a.id);
    }finally{clearTimeout(timeout);controller.enqueue(new TextEncoder().encode(JSON.stringify(store)+'}'));controller.close();}
    const response=await pending;assert.equal(response.status,401);
    assert.deepEqual(prepare('SELECT * FROM workshop').get(),before);
    assert.equal(prepare('SELECT COUNT(*) n FROM repair_notifications').get().n,outbox);
  });
}
