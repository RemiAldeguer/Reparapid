import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,writeFile,stat,access,copyFile} from 'node:fs/promises';
import {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createD1Snapshot} from '../../ovh/scripts/export-d1-snapshot.mjs';
import {migrationFixture,tenantId} from './migration-fixture.mjs';

const root=fileURLToPath(new URL('../../',import.meta.url));
const directory=await mkdtemp('/private/tmp/reparapid-migration-fixtures-');
const {filename,sqlFile}=migrationFixture(directory);
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const cli=(input,output)=>spawnSync(process.execPath,['--experimental-strip-types',path.join(root,'ovh/scripts/export-d1-snapshot.mjs'),'--input',input,'--output',output],{encoding:'utf8'});

const staffId='11111111-1111-4111-8111-111111111111';
const tenantStaffId='22222222-2222-4222-8222-222222222222';
const staffSchema=`CREATE TABLE staff_admins(id TEXT PRIMARY KEY,workshop_id TEXT NOT NULL,name TEXT NOT NULL,email TEXT NOT NULL UNIQUE,password_hash TEXT NOT NULL,enabled INTEGER NOT NULL,created_at INTEGER NOT NULL,updated_at INTEGER NOT NULL);
CREATE TABLE staff_sessions(token_hash TEXT PRIMARY KEY,workshop_id TEXT NOT NULL,staff_id TEXT NOT NULL,csrf TEXT NOT NULL,expires_at INTEGER NOT NULL,seen_at INTEGER NOT NULL);`;
async function staffFixture(label,alter){
  const file=path.join(directory,'staff-'+label+'.sqlite');await copyFile(filename,file);
  const db=new DatabaseSync(file);
  try{
    db.exec(staffSchema);
    const encoded=db.prepare('SELECT password_hash FROM admin WHERE id=1').get().password_hash;
    for(const [id,wid,address,enabled]of[[staffId,'root','staff-root@example.invalid',1],[tenantStaffId,tenantId,'staff-tenant@example.invalid',0]]){
      db.prepare('INSERT INTO staff_admins VALUES(?,?,?,?,?,?,?,?)').run(id,wid,"Équipe fictive d’atelier 🎮",address,encoded,enabled,100,200);
      db.prepare('INSERT INTO staff_sessions VALUES(?,?,?,?,?,?)').run('old-staff-session-'+id,wid,id,'old-staff-csrf',9999999999999,100);
    }
    alter?.(db);
  }finally{db.close();}
  return file;
}

test('new snapshots retain global staff accounts by workshop without exporting staff sessions',async()=>{
  const source=await staffFixture('valid'),before=sha(await readFile(source));
  const snapshot=await createD1Snapshot(source,{now:1800000000000});
  assert.equal(snapshot.version,2);
  assert.deepEqual(snapshot.workshops.map(w=>w.staffAdmins.map(a=>[a.id,a.workshop_id,a.enabled])),[[[staffId,'root',1]],[[tenantStaffId,tenantId,0]]]);
  assert.ok(snapshot.workshops.every(w=>w.staffAdmins[0].password_hash===w.admin.password_hash));
  assert.ok(!JSON.stringify(snapshot).includes('old-staff-session'));
  assert.ok(!JSON.stringify(snapshot).includes('old-staff-csrf'));
  assert.equal(sha(await readFile(source)),before);
});
test('legacy sources without staff tables export explicit empty staff collections',async()=>{
  const snapshot=await createD1Snapshot(filename);
  assert.equal(snapshot.version,2);
  assert.ok(snapshot.workshops.every(w=>Array.isArray(w.staffAdmins)&&w.staffAdmins.length===0));
});
test('staff migration rejects orphan workshops, owner email collisions and malformed names',async()=>{
  for(const [label,sql,values]of[
    ['orphan','UPDATE staff_admins SET workshop_id=? WHERE id=?',['bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',staffId]],
    ['owner-email','UPDATE staff_admins SET email=? WHERE id=?',['admin-7@example.invalid',staffId]],
    ['name','UPDATE staff_admins SET name=? WHERE id=?',['\n',staffId]],
    ['enabled','UPDATE staff_admins SET enabled=? WHERE id=?',[2,staffId]],
  ]){
    const file=await staffFixture(label,db=>db.prepare(sql).run(...values));
    await assert.rejects(createD1Snapshot(file));
  }
});

test('SQLite and SQL snapshots preserve every workshop/account/outbox while dropping old sessions and claims',async()=>{
  const before=sha(await readFile(filename));
  const sqlite=await createD1Snapshot(filename,{now:1800000000000}),sql=await createD1Snapshot(sqlFile,{now:1800000000000});
  assert.deepEqual(sql,sqlite);assert.equal(sql.format,'reparapid-ovh-snapshot');assert.equal(sql.version,2);
  assert.deepEqual(sql.workshops.map(w=>w.workshopId),['root',tenantId]);
  assert.deepEqual(sql.workshops.map(w=>w.store.revision),[7,11]);
  assert.deepEqual(sql.registrationRequests.map(r=>r.status),['pending','rejected']);
  for(const workshop of sql.workshops){
    assert.equal(workshop.clientAccounts.length,1);assert.equal(workshop.notifications.length,3);
    assert.deepEqual(workshop.notifications.map(n=>n.status),['pending','sent','failed']);
    assert.ok(workshop.notifications.every(n=>n.claim_token===''&&n.lease_until===0));
  }
  const serialized=JSON.stringify(sql);
  for(const secret of ['old-admin-session','old-client-session','old-admin-csrf','old-client-csrf','old-claim'])assert.ok(!serialized.includes(secret));
  assert.equal(sha(await readFile(filename)),before,'Source DB changed');
});
test('SQL imports cannot attach a file or create triggers',async()=>{
  const original=await readFile(sqlFile,'utf8'),attached=path.join(directory,'must-not-exist.sqlite');
  for(const [i,payload] of ["ATTACH DATABASE '"+attached+"' AS leak;",'CREATE TRIGGER leak AFTER INSERT ON admin BEGIN SELECT 1; END;'].entries()){
    const bad=path.join(directory,'bad-'+i+'.sql');await writeFile(bad,original+'\n'+payload);
    await assert.rejects(createD1Snapshot(bad));
  }
  await assert.rejects(access(attached));
});
test('SQL dumps can create indexes after rows without changing exported data',async()=>{
  const original=await readFile(sqlFile,'utf8'),indexed=path.join(directory,'indexed.sql');
  const tenant='tenant_'+tenantId.replaceAll('-','')+'_admin';
  await writeFile(indexed,original+'\nCREATE INDEX "migration_admin_email" ON admin(email);\nCREATE UNIQUE INDEX "migration_tenant_email" ON "'+tenant+'"(email);\n');
  assert.deepEqual(await createD1Snapshot(indexed,{now:1800000000000}),await createD1Snapshot(sqlFile,{now:1800000000000}));
});
test('untrusted SQLite generated columns cannot execute arbitrary functions during export',async()=>{
  const generated=path.join(directory,'generated.sqlite');await copyFile(filename,generated);
  const db=new DatabaseSync(generated);
  try{db.exec('ALTER TABLE admin ADD COLUMN derived TEXT GENERATED ALWAYS AS(hex(zeroblob(1024))) VIRTUAL');}finally{db.close();}
  await assert.rejects(createD1Snapshot(generated));
});
test('CLI output is exclusive/private and never prints account or customer data',async()=>{
  const output=path.join(directory,'private-snapshot.json'),result=cli(filename,output);
  assert.equal(result.status,0,result.stderr);assert.ok(!/example\.invalid|scrypt\$|Client fictif/.test(result.stdout));
  assert.equal((await stat(output)).mode&0o777,0o600);
  const before=await readFile(output);assert.notEqual(cli(filename,output).status,0);assert.deepEqual(await readFile(output),before);
  const forbidden=path.join(root,'docs','migration-private-fixture.json');assert.notEqual(cli(filename,forbidden).status,0);await assert.rejects(access(forbidden));
});
