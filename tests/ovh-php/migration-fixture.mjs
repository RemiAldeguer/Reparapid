import {DatabaseSync} from 'node:sqlite';
import {readFileSync,writeFileSync} from 'node:fs';
import path from 'node:path';
import {emptyStore} from '../../src/domain.ts';
import {scopedSQL} from '../../server/workshop-scope.mjs';

export const tenantId='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
export const fixturePassword='Fixture fictive — Réparation 🎮 2026';
const quote=value=>value===null?'NULL':typeof value==='number'?String(value):"'"+String(value).replaceAll("'","''")+"'";

/** Fabricated root and tenant data only. Never opens a production backup. */
export function migrationFixture(directory){
  const filename=path.join(directory,'fiction-d1.sqlite'),sqlFile=path.join(directory,'fiction-d1.sql');
  const db=new DatabaseSync(filename);
  const migrations=['0001_initial.sql','0002_client_accounts.sql','0003_email_notifications.sql','0004_saas_registrations.sql','0005_notification_preferences.sql'];
  for(const name of migrations)db.exec(readFileSync(new URL('../../cloudflare/migrations/'+name,import.meta.url),'utf8'));
  for(const name of migrations.filter(name=>!name.startsWith('0004')))db.exec(scopedSQL(readFileSync(new URL('../../cloudflare/migrations/'+name,import.meta.url),'utf8'),tenantId));
  const hash=JSON.parse(readFileSync(new URL('./security-vectors.json',import.meta.url),'utf8'))[0].encoded;
  for(const [wid,revision] of [['root',7],[tenantId,11]]){
    const table=name=>wid==='root'?name:'tenant_'+wid.replaceAll('-','')+'_'+name;
    const store=emptyStore();store.revision=revision;
    store.settings.workshop='Atelier fictif '+(wid==='root'?'racine':'isolé');
    store.clients=[{id:'client_fixture',code:'CLT-001',name:"Client fictif ' cinéma 🎮",email:'client@example.invalid',phone:'',address:'',notes:'',createdAt:'2026-12-03T10:00:00.000Z'}];
    const json=JSON.stringify(store),generation='fixture-generation-'+revision;
    db.prepare(`UPDATE ${table('workshop')} SET revision=?,generation=? WHERE id=1`).run(revision,generation);
    const midpoint=Math.floor(json.length/2);
    for(const [position,data] of [json.slice(0,midpoint),json.slice(midpoint)].entries())db.prepare(`INSERT INTO ${table('workshop_chunks')}(generation,position,data) VALUES(?,?,?)`).run(generation,position,data);
    db.prepare(`INSERT INTO ${table('admin')}(id,email,password_hash,role) VALUES(1,?,?,'admin')`).run('admin-'+revision+'@example.invalid',hash);
    db.prepare(`INSERT INTO ${table('client_accounts')}(client_id,email,password_hash,enabled,created_at,updated_at) VALUES(?,?,?,1,1,1)`).run('client_fixture','client@example.invalid',hash);
    db.prepare(`INSERT INTO ${table('sessions')}(token_hash,admin_id,csrf,expires_at,seen_at) VALUES(?,1,?,9999999999999,1)`).run('old-admin-session-'+revision,'old-admin-csrf');
    db.prepare(`INSERT INTO ${table('client_sessions')}(token_hash,client_id,csrf,expires_at,seen_at) VALUES(?,?,?,9999999999999,1)`).run('old-client-session-'+revision,'client_fixture','old-client-csrf');
    db.prepare(`UPDATE ${table('notification_preferences')} SET payload=? WHERE id=1`).run('{"client":{"diagnostic":false},"shop":{}}');
    for(const [index,status] of ['pending','sent','failed'].entries())db.prepare(`INSERT INTO ${table('repair_notifications')}(id,client_id,console_id,repair_id,recipient,payload,status,attempts,created_at,next_attempt_at,claim_token,lease_until,sent_at,provider_id,error) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run('fixture-'+revision+'-'+index,'client_fixture','console_fixture','repair_fixture','client@example.invalid','{"legacy":"fictional snapshot"}',status,index,1,2,'old-claim-'+revision,9999999999999,status==='sent'?3:null,status==='sent'?'fictional-provider-id':'',status==='failed'?'Synthetic failure':'');
  }
  db.prepare('INSERT INTO saas_workshops(id,email,name,owner_name,created_at) VALUES(?,?,?,?,1)').run(tenantId,'admin-11@example.invalid','Atelier fictif isolé','Personne fictive');
  for(const [suffix,status,passwordHash,reviewedAt]of[['pending','pending',hash,null],['rejected','rejected',null,2]]){
    db.prepare('INSERT INTO registration_requests(id,name,email,workshop_name,message,password_hash,status,created_at,updated_at,reviewed_at,reviewed_by,review_note,review_token) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)').run('registration_'+suffix,'Personne fictive',suffix+'@example.invalid','Atelier fictif futur','',passwordHash,status,1,2,reviewedAt,status==='pending'?'':'admin-7@example.invalid',status==='pending'?'':'Demande fictive rejetée',status==='pending'?'':'fixture-review');
  }
  const schema=db.prepare("SELECT name,sql FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all();
  let dump='PRAGMA defer_foreign_keys=TRUE;\nBEGIN TRANSACTION;\n';
  for(const {sql} of schema)dump+=sql+';\n';
  for(const {name} of schema){
    for(const row of db.prepare('SELECT * FROM "'+name+'"').all())dump+='INSERT INTO "'+name+'"('+Object.keys(row).map(key=>'"'+key+'"').join(',')+') VALUES('+Object.values(row).map(quote).join(',')+');\n';
  }
  dump+='COMMIT;\n';writeFileSync(sqlFile,dump,{mode:0o600});db.close();
  return {filename,sqlFile};
}
