import {DatabaseSync,constants} from 'node:sqlite';
import {readFile,stat,mkdir,realpath,open} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {validateStore,emptyStore} from '../../src/domain.ts';
import {email} from '../../server/security.mjs';

const MAX_FILE_BYTES=256*1024*1024,MAX_SNAPSHOT_BYTES=64*1024*1024;
const MAX_STORE_BYTES=20*1024*1024;
const scopedTables=new Set(['admin','workshop','workshop_chunks','client_accounts','sessions','client_sessions','limits','notification_settings','notification_preferences','repair_notifications']);
const globalTables=new Set(['d1_migrations','registration_requests','saas_workshops','saas_session_index','staff_admins','staff_sessions']);
const hashPattern=/^scrypt\$(?:32768\$8\$3|131072\$8\$1)\$[0-9a-f]{32}\$[0-9a-f]{128}$/;
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const tenantTable=/^tenant_([0-9a-f]{32})_([a-z_]+)$/;
const exact=(pattern,value)=>typeof value==='string'&&pattern.exec(value)?.[0]===value;
const fail=()=>{throw new Error('Données ou schéma de migration invalides.');};
const identifier=hex=>hex.slice(0,8)+'-'+hex.slice(8,12)+'-'+hex.slice(12,16)+'-'+hex.slice(16,20)+'-'+hex.slice(20);
function allowedTable(name){
  if(typeof name!=='string')return false;
  if(scopedTables.has(name)||globalTables.has(name)||['sqlite_master','sqlite_schema','sqlite_sequence'].includes(name))return true;
  const parsed=tenantTable.exec(name);return Boolean(parsed&&parsed[0]===name&&scopedTables.has(parsed[2]));
}
function validateDumpCode(sql){
  // Inspect SQL code only, never words inside customer strings or comments.
  // Schema expressions do not always invoke SQLite's FUNCTION authorizer.
  const syntax=new Set(['CHECK','KEY','UNIQUE','IN','OR','AND','NOT','VALUES','DEFAULT','INTEGER','INT','TEXT','BLOB','NUMERIC','REAL','VARCHAR','CHAR','DECIMAL','JSON_VALID','CURRENT_TIMESTAMP']);
  const forbidden=new Set(['AS','SELECT','WITH','VACUUM','ATTACH','DETACH','TRIGGER','VIEW']);
  let previous='',i=0;
  while(i<sql.length){
    const c=sql[i];
    if(/\s/.test(c)){i++;continue;}
    if(sql.startsWith('--',i)){const end=sql.indexOf('\n',i+2);i=end<0?sql.length:end+1;continue;}
    if(sql.startsWith('/*',i)){const end=sql.indexOf('*/',i+2);if(end<0)fail();i=end+2;continue;}
    if(c==="'"||c==='"'||c==='`'||c==='['){
      const endChar=c==='['?']':c;let value='',closed=false;i++;
      while(i<sql.length){if(sql[i]===endChar){if(sql[i+1]===endChar){value+=endChar;i+=2;continue;}i++;closed=true;break;}if(c!=="'")value+=sql[i];i++;}
      if(!closed)fail();previous=c==="'"?'':value;continue;
    }
    if(/[A-Za-z_]/.test(c)){
      const start=i++;while(i<sql.length&&/[A-Za-z0-9_]/.test(sql[i]))i++;
      previous=sql.slice(start,i);if(forbidden.has(previous.toUpperCase()))fail();continue;
    }
    if(c==='('&&/^[A-Za-z_]/.test(previous)&&!syntax.has(previous.toUpperCase())&&!allowedTable(previous))fail();
    previous=c;i++;
  }
}
function installAuthorizer(db,writable){
  if(typeof db.setAuthorizer!=='function')throw new Error('Node 24.10 ou supérieur est requis pour les exports SQL.');
  const createdIndexes=new Set();
  db.setAuthorizer((action,first,second,database)=>{
    if(database&&database!=='main')return constants.SQLITE_DENY;
    if([constants.SQLITE_SELECT,constants.SQLITE_TRANSACTION].includes(action))return constants.SQLITE_OK;
    if(action===constants.SQLITE_READ)return allowedTable(first)?constants.SQLITE_OK:constants.SQLITE_DENY;
    if(action===constants.SQLITE_FUNCTION)return ['json_valid','current_timestamp'].includes(second?.toLowerCase())?constants.SQLITE_OK:constants.SQLITE_DENY;
    if(!writable)return constants.SQLITE_DENY;
    if(action===constants.SQLITE_INSERT)return allowedTable(first)?constants.SQLITE_OK:constants.SQLITE_DENY;
    if(action===constants.SQLITE_UPDATE)return ['sqlite_master','sqlite_schema','sqlite_sequence'].includes(first)?constants.SQLITE_OK:constants.SQLITE_DENY;
    if(action===constants.SQLITE_DELETE)return first==='sqlite_sequence'?constants.SQLITE_OK:constants.SQLITE_DENY;
    if(action===constants.SQLITE_CREATE_TABLE)return allowedTable(first)?constants.SQLITE_OK:constants.SQLITE_DENY;
    if(action===constants.SQLITE_CREATE_INDEX){
      if(!allowedTable(second)||typeof first!=='string')return constants.SQLITE_DENY;
      createdIndexes.add(first);return constants.SQLITE_OK;
    }
    // CREATE INDEX after INSERT invokes REINDEX for that approved index in memory.
    if(action===constants.SQLITE_REINDEX)return createdIndexes.has(first)?constants.SQLITE_OK:constants.SQLITE_DENY;
    if(action===constants.SQLITE_PRAGMA)return ['foreign_keys','defer_foreign_keys'].includes(first?.toLowerCase())&&['1','0','ON','OFF','TRUE','FALSE'].includes(second?.toUpperCase())?constants.SQLITE_OK:constants.SQLITE_DENY;
    return constants.SQLITE_DENY; // No ATTACH, extension, view, trigger, virtual table or file pragma.
  });
}
function safeInteger(value){if(!Number.isSafeInteger(value)||value<0)fail();return value;}
function account(row){
  if(!row||typeof row.email!=='string'||row.email.length>254||!exact(/^[^\s@]+@[^\s@]+\.[^\s@]+$/,row.email)||!exact(hashPattern,row.password_hash))fail();
  return row;
}
function staffAccount(row,workshopIds){
  const keys=['id','workshop_id','name','email','password_hash','enabled','created_at','updated_at'];
  if(!row||Object.keys(row).length!==keys.length||keys.some(key=>!Object.hasOwn(row,key))
    ||!exact(uuid,row.id)||!workshopIds.has(row.workshop_id)||email(row.email)!==row.email
    ||typeof row.name!=='string'||row.name!==row.name.trim()||!row.name||row.name.length>80||/[\x00-\x1f\x7f-\x9f]/.test(row.name)
    ||![0,1].includes(row.enabled))fail();
  account(row);safeInteger(row.created_at);safeInteger(row.updated_at);return row;
}

/** Reads only the explicit input. No current production configuration is consulted. */
export async function createD1Snapshot(input,{now=Date.now()}={}){
  safeInteger(now);
  const info=await stat(input);if(!info.isFile()||info.size>MAX_FILE_BYTES)fail();
  const file=await open(input,'r');let header;
  try{const buffer=Buffer.alloc(16);await file.read(buffer,0,16,0);header=buffer.toString('latin1');}finally{await file.close();}
  const sqlite=header==='SQLite format 3\0';
  const db=new DatabaseSync(sqlite?input:':memory:',{readOnly:sqlite,allowExtension:false});
  try{
    installAuthorizer(db,!sqlite);
    if(!sqlite){const dump=await readFile(input,'utf8');validateDumpCode(dump);db.exec(dump);}
    const definitions=db.prepare("SELECT name,sql FROM sqlite_master WHERE type='table'").all();
    for(const row of definitions)if(typeof row.sql==='string')validateDumpCode(row.sql);
    const schema=definitions.map(row=>row.name);
    if(schema.some(name=>!allowedTable(name)))fail();
    const tables=new Set(schema),rows=(name,order='')=>{
      if(!allowedTable(name))fail();
      return tables.has(name)?db.prepare('SELECT * FROM "'+name+'"'+order).all():[];
    };
    const metadata=rows('saas_workshops',' ORDER BY id');
    if(metadata.some(row=>!exact(uuid,row.id)))fail();
    const ids=new Set(metadata.map(row=>row.id));
    const workshopKeys=new Set(['root',...ids]);
    const staff=rows('staff_admins',' ORDER BY created_at,id').map(row=>staffAccount(row,workshopKeys));
    if(new Set(staff.map(row=>row.id)).size!==staff.length||new Set(staff.map(row=>row.email)).size!==staff.length)fail();
    for(const name of tables){
      const parsed=tenantTable.exec(name);if(parsed&&!ids.has(identifier(parsed[1]))&&rows(name).length)fail();
    }
    const workshops=[];
    for(const wid of ['root',...ids]){
      const name=table=>wid==='root'?table:'tenant_'+wid.replaceAll('-','')+'_'+table;
      if(!tables.has(name('workshop')))fail();
      const storeRows=rows(name('workshop'));if(storeRows.length!==1||storeRows[0].id!==1)fail();
      const row=storeRows[0];safeInteger(row.revision);
      let raw;
      if(row.generation===null)raw={...emptyStore(),revision:row.revision};
      else{
        const chunks=rows(name('workshop_chunks'),' ORDER BY generation,position').filter(chunk=>chunk.generation===row.generation);
        if(!chunks.length||chunks.some((chunk,index)=>chunk.position!==index||typeof chunk.data!=='string'))fail();
        const text=chunks.map(chunk=>chunk.data).join('');if(Buffer.byteLength(text)>MAX_STORE_BYTES)fail();
        raw=JSON.parse(text);
      }
      const store=validateStore(raw);if(store.revision!==row.revision)fail();
      const admins=rows(name('admin'));if(admins.length>1)fail();
      const admin=admins[0]?account(admins[0]):null;if(admin&&(admin.id!==1||admin.role!=='admin'))fail();
      const staffAdmins=staff.filter(row=>row.workshop_id===wid);
      if(staffAdmins.length>20||staffAdmins.length&&!admin)fail();
      const clientAccounts=rows(name('client_accounts'),' ORDER BY client_id').map(row=>{
        account(row);safeInteger(row.created_at);safeInteger(row.updated_at);
        if(![0,1].includes(row.enabled)||typeof row.client_id!=='string'||row.enabled&&!store.clients.some(client=>client.id===row.client_id))fail();
        return row;
      });
      if(staffAdmins.some(staff=>clientAccounts.some(client=>client.email===staff.email)))fail();
      const settings=rows(name('notification_settings')),preferences=rows(name('notification_preferences'));
      if(settings.length>1||preferences.length>1||settings[0]&&![0,1].includes(settings[0].enabled))fail();
      const notifications=rows(name('repair_notifications'),' ORDER BY created_at,id').map(row=>{
        if(!['pending','sent','failed','cancelled'].includes(row.status))fail();
        for(const key of ['attempts','created_at','next_attempt_at'])safeInteger(row[key]);
        if(row.sent_at!==null)safeInteger(row.sent_at);
        return {...row,claim_token:'',lease_until:0};
      });
      workshops.push({workshopId:wid,store,admin,staffAdmins,clientAccounts,
        notificationSettings:settings[0]?{enabled:settings[0].enabled}:null,
        notificationPreferences:preferences[0]?{payload:preferences[0].payload}:null,notifications});
    }
    const principalEmails=new Set(workshops.filter(row=>row.admin).map(row=>row.admin.email));
    if(staff.some(row=>principalEmails.has(row.email)))fail();
    const registrationRequests=rows('registration_requests',' ORDER BY id');
    for(const row of registrationRequests){if(row.status==='pending')account(row);}
    return {format:'reparapid-ovh-snapshot',version:2,exportedAt:now,workshops,registrationRequests,saasWorkshops:metadata};
  }finally{db.close();}
}

function contained(file,root){return file===root||file.startsWith(root+path.sep);}
async function writePrivateSnapshot(snapshot,output){
  const project=path.resolve(fileURLToPath(new URL('../../',import.meta.url)));
  const actualProject=await realpath(project);
  const destination=path.resolve(output),backup=path.join(project,'.backups');
  if(contained(destination,project)&&!contained(destination,backup))throw new Error('Le snapshot privé doit rester hors des sources publiques.');
  await mkdir(path.dirname(destination),{recursive:true,mode:0o700});
  const actualParent=await realpath(path.dirname(destination)),actual=path.join(actualParent,path.basename(destination));
  if(contained(actual,actualProject)&&!contained(actual,path.join(actualProject,'.backups')))throw new Error('Destination privée invalide.');
  const text=JSON.stringify(snapshot);if(Buffer.byteLength(text)>MAX_SNAPSHOT_BYTES)throw new Error('Le snapshot dépasse la limite de transfert de 64 Mio.');
  const file=await open(actual,'wx',0o600);
  try{await file.chmod(0o600);await file.writeFile(text+'\n');await file.sync();}finally{await file.close();}
}
if(process.argv[1]&&pathToFileURL(path.resolve(process.argv[1])).href===import.meta.url){
  try{
    const args=process.argv.slice(2);
    if(args.length!==4||args[0]!=='--input'||args[2]!=='--output'||!args[1]||!args[3])throw new Error('Usage: --input <dump.sql|db.sqlite> --output <fichier privé neuf>');
    await writePrivateSnapshot(await createD1Snapshot(args[1]),args[3]);
    process.stdout.write('Snapshot privé créé.\n');
  }catch{process.stderr.write('Export refusé : vérifier le schéma, les données et le chemin privé neuf.\n');process.exitCode=1;}
}
