import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdtemp,rm} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url));
test('historical local export refuses to silently omit additional administrator accounts',async()=>{
  const directory=await mkdtemp('/private/tmp/reparapid-local-export-members-');
  try{
    const filename=path.join(directory,'fiction.sqlite'),db=new DatabaseSync(filename);
    db.exec('CREATE TABLE admin(id INTEGER PRIMARY KEY,email TEXT,password_hash TEXT);CREATE TABLE workshop(id INTEGER PRIMARY KEY,revision INTEGER,data TEXT);CREATE TABLE staff_admins(id TEXT PRIMARY KEY,workshop_id TEXT)');
    db.prepare('INSERT INTO admin VALUES(1,?,?)').run('admin@example.invalid','synthetic-hash');
    db.prepare('INSERT INTO workshop VALUES(1,0,?)').run('{}');
    const run=()=>spawnSync(process.execPath,[path.join(root,'scripts/cloudflare-export.mjs')],{cwd:root,env:{...process.env,DATABASE_PATH:filename},encoding:'utf8'});
    const empty=run();assert.notEqual(empty.status,0);assert.match(empty.stderr,/terminal interactif/);
    db.prepare('INSERT INTO staff_admins VALUES(?,?)').run('11111111-1111-4111-8111-111111111111','root');
    const result=run();assert.notEqual(result.status,0);assert.match(result.stderr,/administrateurs supplémentaires/);
    assert.ok(!result.stdout.includes('Mot de passe'));
    assert.ok(!result.stdout.includes('synthetic-hash'));
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM staff_admins').get().n,1);
    db.close();
  }finally{await rm(directory,{recursive:true,force:true});}
});
