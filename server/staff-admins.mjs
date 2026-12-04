export const STAFF_SCHEMA = `
CREATE TABLE IF NOT EXISTS staff_admins (
 id TEXT PRIMARY KEY, workshop_id TEXT NOT NULL, name TEXT NOT NULL,
 email TEXT NOT NULL UNIQUE, password_hash TEXT NOT NULL,
 enabled INTEGER NOT NULL DEFAULT 1 CHECK(enabled IN(0,1)),
 created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, UNIQUE(workshop_id,id)
);
CREATE TABLE IF NOT EXISTS staff_sessions (
 token_hash TEXT PRIMARY KEY, workshop_id TEXT NOT NULL, staff_id TEXT NOT NULL,
 csrf TEXT NOT NULL, expires_at INTEGER NOT NULL, seen_at INTEGER NOT NULL,
 FOREIGN KEY(workshop_id,staff_id) REFERENCES staff_admins(workshop_id,id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS staff_sessions_owner ON staff_sessions(workshop_id,staff_id,seen_at);
CREATE INDEX IF NOT EXISTS staff_sessions_expires ON staff_sessions(expires_at);
`;
export class StaffAdminError extends Error {constructor(status,message){super(message);this.status=status;}}
export const workshopKey = id => id || 'root';
export const isPrincipal = row => !row.staff_id && Number(row.admin_id ?? row.id) === 1;
export function adminGuardSQL(csrf=false){
 return `(EXISTS(SELECT 1 FROM sessions s JOIN admin a ON a.id=s.admin_id WHERE s.token_hash=? ${csrf?'AND s.csrf=?':''} AND s.expires_at>? AND s.seen_at>? AND a.role='admin')
 OR EXISTS(SELECT 1 FROM staff_sessions s JOIN staff_admins a ON a.id=s.staff_id AND a.workshop_id=s.workshop_id WHERE s.token_hash=? ${csrf?'AND s.csrf=?':''} AND s.expires_at>? AND s.seen_at>? AND a.enabled=1 AND a.workshop_id=?))`;
}
export function adminGuardValues(tokenHash,at,idleMs,id=null,csrf){const v=[tokenHash,...(csrf===undefined?[]:[csrf]),at,at-idleMs];return [...v,...v,workshopKey(id)];}
export const staffSessionSQL=`SELECT s.*,a.email,a.name,a.enabled FROM staff_sessions s JOIN staff_admins a ON a.id=s.staff_id AND a.workshop_id=s.workshop_id WHERE s.token_hash=? AND s.workshop_id=?`;
export function staffView(a){return {id:a.id,name:a.name,email:a.email,enabled:a.enabled===1,isPrincipal:false,createdAt:a.created_at,updatedAt:a.updated_at};}
const fail=(status,message)=>{throw new StaffAdminError(status,message);};
const exact=(body,keys)=>{if(!body||Array.isArray(body)||typeof body!=='object'||Object.keys(body).length!==keys.length||Object.keys(body).some(k=>!keys.includes(k))||Object.values(body).some(v=>typeof v==='string'&&!v.isWellFormed()))fail(400,'Champs administrateur invalides.');};
export function staffInput(body,action,{email,checkPassword}){
 const keys=action==='create'?['name','email','password','currentPassword']:action==='password'?['newPassword','currentPassword']:['enabled','currentPassword'];exact(body,keys);
 if(typeof body.currentPassword!=='string')fail(400,'Confirmez votre mot de passe actuel.');
 if(action==='create'){
  const name=typeof body.name==='string'?body.name.trim():'';const address=email(body.email);
  if(!name||name.length>80||!name.isWellFormed()||/[\u0000-\u001f\u007f-\u009f]/u.test(name))fail(400,'Nom administrateur invalide.');
  if(!address)fail(400,'Adresse e-mail invalide.');
  try{checkPassword(body.password);}catch(e){fail(400,e.message);}return {...body,name,email:address};
 }
 if(action==='password'){try{checkPassword(body.newPassword);}catch(e){fail(400,e.message);}}
 else if(typeof body.enabled!=='boolean')fail(400,'Activation administrateur invalide.');
 return body;
}
export async function staffAdminRequest({pathname,method,repo,platformRepo,auth,workshopId,readJSON,withHash,hashPassword,verifyPassword,email,checkPassword,throttle,idleMs=30*60*1000,now=Date.now}){
 if(!pathname.startsWith('/api/admin/administrators'))return null;
 if(!isPrincipal(auth))fail(403,'Seul le compte principal peut gérer les administrateurs.');
 const key=workshopKey(workshopId);
 if(pathname==='/api/admin/administrators'&&method==='GET'){
  const principal=await repo.first('SELECT email FROM admin WHERE id=1');
  const rows=await repo.all('SELECT id,name,email,enabled,created_at,updated_at FROM staff_admins WHERE workshop_id=? ORDER BY created_at,id',[key]);
  return {status:200,data:{administrators:[{id:'principal',name:'Compte principal',email:principal.email,enabled:true,isPrincipal:true,createdAt:null,updatedAt:null},...rows.map(staffView)],limit:20}};
 }
 const match=/^\/api\/admin\/administrators\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})(\/password)?$/.exec(pathname);
 const action=pathname==='/api/admin/administrators'&&method==='POST'?'create':match&&method==='PUT'&&!match[2]?'toggle':match&&method==='POST'&&match[2]?'password':null;
 if(!action)fail(method==='PUT'||pathname.endsWith('/password')?404:405,'Administrateur introuvable.');
 const input=staffInput(await readJSON(4096),action,{email,checkPassword});
 await throttle('administrators:principal',5,15*60*1000);
 const principal=await repo.first('SELECT password_hash FROM admin WHERE id=1');
 const target=action==='create'?null:await repo.first('SELECT * FROM staff_admins WHERE id=? AND workshop_id=?',[match[1],key]);
 if(action!=='create'&&!target)fail(404,'Administrateur introuvable.');
 const encoded=await withHash(async()=>{if(!principal||!await verifyPassword(input.currentPassword,principal.password_hash))fail(400,'Mot de passe actuel incorrect.');return action==='toggle'?null:hashPassword(action==='create'?input.password:input.newPassword);});
 const at=now(),guard=`EXISTS(SELECT 1 FROM sessions s JOIN admin a ON a.id=s.admin_id WHERE s.token_hash=? AND s.csrf=? AND s.expires_at>? AND s.seen_at>? AND a.id=1 AND a.role='admin' AND a.password_hash=?)`;
 const gv=[auth.token_hash,auth.csrf,at,at-idleMs,principal.password_hash];
 const id=action==='create'?crypto.randomUUID():target.id;
 const statements=[];
 if(action==='create'){
  const root=await platformRepo.first('SELECT email FROM admin WHERE id=1');
  statements.push({sql:`INSERT INTO staff_admins(id,workshop_id,name,email,password_hash,enabled,created_at,updated_at) SELECT ?,?,?,?,?,1,?,? WHERE ${guard}
   AND (SELECT COUNT(*) FROM staff_admins WHERE workshop_id=?)<20
   AND NOT EXISTS(SELECT 1 FROM staff_admins WHERE email=?) AND NOT EXISTS(SELECT 1 FROM admin WHERE email=?)
   AND NOT EXISTS(SELECT 1 FROM saas_workshops WHERE email=?) AND NOT EXISTS(SELECT 1 FROM client_accounts WHERE email=?) AND ?<>?`,values:[id,key,input.name,input.email,encoded,at,at,...gv,key,input.email,input.email,input.email,input.email,input.email,root?.email||'']});
 }else{
  statements.push({sql:`UPDATE staff_admins SET ${action==='toggle'?'enabled=?':'password_hash=?'},updated_at=? WHERE id=? AND workshop_id=? AND ${guard}`,values:[action==='toggle'?(input.enabled?1:0):encoded,at,id,key,...gv]});
  // The confirmed principal guard is repeated in the same atomic batch.
  if(action==='password'||input.enabled===false)statements.push({sql:`DELETE FROM staff_sessions WHERE staff_id=? AND workshop_id=? AND ${guard}`,values:[id,key,...gv]});
 }
 const changed=await repo.batch(statements);
 if(changed[0].changes!==1){
  const fresh=await repo.first(`SELECT 1 FROM sessions s JOIN admin a ON a.id=s.admin_id WHERE s.token_hash=? AND s.csrf=? AND s.expires_at>? AND s.seen_at>? AND a.password_hash=?`,gv);
  if(!fresh)fail(401,'La session du compte principal a changé. Reconnectez-vous.');
  fail(409,'Adresse déjà utilisée ou limite de 20 administrateurs atteinte.');
 }
 await repo.run('DELETE FROM limits WHERE key=?',['administrators:principal']);
 if(action==='password')return {status:200,data:{ok:true}};
 return {status:action==='create'?201:200,data:{administrator:staffView(await repo.first('SELECT * FROM staff_admins WHERE id=? AND workshop_id=?',[id,key]))}};
}
