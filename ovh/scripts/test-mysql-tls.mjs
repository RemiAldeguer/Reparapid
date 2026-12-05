import {spawn} from 'node:child_process';
import {chmod,mkdtemp,mkdir,readFile,realpath,rm,writeFile} from 'node:fs/promises';
import {createConnection,createServer} from 'node:net';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../../',import.meta.url));
const php=process.env.PHP_BINARY||process.env.PHP_BIN||'php';
const openssl=process.env.OPENSSL_BINARY||'openssl';
const mysqlInput=process.env.OVH_MYSQLD_BINARY;
if(!mysqlInput||!path.isAbsolute(mysqlInput))throw Error('OVH_MYSQLD_BINARY doit désigner le binaire mysqld local par un chemin absolu.');
const mysqld=await realpath(mysqlInput);
const basedir=path.dirname(path.dirname(mysqld));
const children=[];
const commands=new Set();
const sockets=new Set();
const servers=[];
let temporary,cleanupPromise;
const delay=milliseconds=>new Promise(resolve=>setTimeout(resolve,milliseconds));

function run(command,args,env=process.env){
  if(cleanupPromise)throw Error('Le nettoyage a commencé ; aucun nouveau processus de test ne peut être lancé.');
  return new Promise((resolve,reject)=>{
    const child=spawn(command,args,{cwd:root,env,stdio:['ignore','pipe','pipe']});
    const closed=new Promise(resolve=>child.once('close',resolve));
    const entry={child,closed};commands.add(entry);
    let stdout='',stderr='';
    const timer=setTimeout(()=>{child.kill('SIGKILL');reject(Error(path.basename(command)+' dépasse le délai de test.'));},60000);
    child.stdout.on('data',data=>{stdout+=data;if(stdout.length>1024*1024)child.kill('SIGKILL');});
    child.stderr.on('data',data=>{stderr+=data;if(stderr.length>1024*1024)child.kill('SIGKILL');});
    child.once('error',error=>{clearTimeout(timer);reject(error);});
    child.once('close',(code,signal)=>{commands.delete(entry);clearTimeout(timer);code===0&&!signal?resolve(stdout):reject(Error(path.basename(command)+' a échoué ('+String(code)+') : '+(stderr+'\n'+stdout).slice(-2000)));});
  });
}

async function unusedPort(){
  const server=createServer();
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
  const port=server.address().port;
  await new Promise(resolve=>server.close(resolve));
  return port;
}

async function greetingWithoutTls(port){
  if(cleanupPromise)throw Error('Le nettoyage a commencé ; aucun socket de test ne peut être ouvert.');
  return new Promise((resolve,reject)=>{
    const socket=createConnection({host:'127.0.0.1',port});sockets.add(socket);
    let data=Buffer.alloc(0),settled=false;
    const timer=setTimeout(()=>{socket.destroy();reject(Error('Le serveur fictif ne fournit pas son paquet initial.'));},5000);
    socket.once('error',error=>{clearTimeout(timer);reject(error);});
    socket.once('close',()=>{sockets.delete(socket);clearTimeout(timer);if(!settled)reject(Error('Paquet initial MySQL incomplet.'));});
    socket.on('data',chunk=>{
      data=Buffer.concat([data,chunk]);
      if(data.length<4)return;
      const size=data.readUIntLE(0,3);
      if(size>65535){socket.destroy();reject(Error('Paquet initial MySQL inattendu.'));return;}
      if(data.length<size+4)return;
      const packet=data.subarray(0,size+4),payload=packet.subarray(4);
      const versionEnd=payload.indexOf(0,1),capabilityOffset=versionEnd+1+4+8+1;
      if(versionEnd<0||capabilityOffset+2>payload.length||(payload.readUInt16LE(capabilityOffset)&0x800)!==0){socket.destroy();reject(Error('La fixture doit annoncer un serveur sans CLIENT_SSL.'));return;}
      settled=true;clearTimeout(timer);socket.destroy();resolve(packet);
    });
  });
}

async function preauthenticationFixture(packet){
  if(cleanupPromise)throw Error('Le nettoyage a commencé ; aucun serveur de test ne peut être lancé.');
  let connections=0,receivedBytes=0;
  const closures=[];
  const listener=createServer(socket=>{
    connections++;sockets.add(socket);
    closures.push(new Promise(resolve=>socket.once('close',()=>{sockets.delete(socket);resolve();})));
    socket.once('error',()=>{});
    socket.on('data',data=>{receivedBytes+=data.length;socket.destroy();});
    socket.write(packet);
  });
  servers.push(listener);
  await new Promise((resolve,reject)=>{listener.once('error',reject);listener.listen(0,'127.0.0.1',resolve);});
  return {port:listener.address().port,async assertNoAuthentication(){
    let timer;
    try{
      await Promise.race([Promise.all(closures),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Le socket de preuve doit se fermer après le refus TLS.')),5000);})]);
    }finally{clearTimeout(timer);}
    if(connections!==1||receivedBytes!==0)throw Error('Le mode encrypted doit fermer le protocole sans envoyer de paquet d’authentification.');
  }};
}

async function server(label,certificate,tls=true){
  const data=path.join(temporary,label);await mkdir(data,{mode:0o700});
  const log=path.join(temporary,label+'.log');
  await run(mysqld,['--no-defaults','--initialize-insecure','--basedir='+basedir,'--datadir='+data,'--log-error='+log]);
  const port=await unusedPort();
  const socket=path.join(temporary,String(children.length)+'.sock');
  if(Buffer.byteLength(socket)>100)throw Error('Le chemin temporaire est trop long pour un socket MySQL ; utiliser un TMPDIR plus court.');
  if(cleanupPromise)throw Error('Le nettoyage a commencé ; aucun serveur de test ne peut être lancé.');
  const child=spawn(mysqld,['--no-defaults','--basedir='+basedir,'--datadir='+data,'--bind-address=127.0.0.1','--port='+port,'--socket='+socket,'--pid-file='+path.join(temporary,label+'.pid'),'--log-error='+log,'--mysqlx=0','--max-allowed-packet=67108864',...(tls?['--ssl-ca='+path.join(temporary,'ca.pem'),'--ssl-cert='+path.join(temporary,certificate+'.pem'),'--ssl-key='+path.join(temporary,certificate+'.key')]:['--tls-version='])],{cwd:temporary,stdio:'ignore'});
  const closed=new Promise(resolve=>child.once('close',resolve));
  child.once('error',()=>{});children.push({child,closed,log,label});
  for(let attempt=0;attempt<200;attempt++){
    if(child.exitCode!==null||child.signalCode!==null)throw Error('MySQL '+label+' indisponible : '+(await readFile(log,'utf8')).slice(-1500));
    if((await readFile(log,'utf8')).includes('ready for connections.'))return port;
    await delay(100);
  }
  throw Error('MySQL '+label+' ne répond pas sur son port local temporaire.');
}

function cleanup(){
  return cleanupPromise??= (async()=>{
    for(const socket of sockets)socket.destroy();
    await Promise.all(servers.map(listener=>new Promise(resolve=>listener.close(()=>resolve()))));
    const owned=[...children,...commands];
    for(const {child} of owned)if(child.exitCode===null&&child.signalCode===null)child.kill('SIGTERM');
    await Promise.all(owned.map(async({child,closed})=>{
      const timer=setTimeout(()=>{if(child.exitCode===null&&child.signalCode===null)child.kill('SIGKILL');},10000);
      try{await closed;}finally{clearTimeout(timer);}
    }));
    if(temporary)await rm(temporary,{recursive:true,force:true});
  })();
}
for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>{cleanup().finally(()=>process.exit(130));});

try{
  await run(php,['-r','if(PHP_VERSION_ID<80400||!extension_loaded("pdo_mysql"))exit(1); echo PHP_VERSION;']);
  await run(openssl,['version']);await run(mysqld,['--version']);
  temporary=await mkdtemp(path.join(await realpath(tmpdir()),'reparapid-mysql-tls-'));await chmod(temporary,0o700);
  await mkdir(path.join(temporary,'public'),{mode:0o700});
  for(const name of ['ca','wrong-ca'])await run(openssl,['req','-x509','-newkey','rsa:2048','-nodes','-sha256','-days','2','-subj','/CN=Reparapid Local TLS Test '+name,'-keyout',path.join(temporary,name+'.key'),'-out',path.join(temporary,name+'.pem')]);
  for(const [name,san] of [['server','DNS:localhost,IP:127.0.0.1'],['wrong-host','DNS:wrong.invalid']]){
    await run(openssl,['req','-new','-newkey','rsa:2048','-nodes','-subj','/CN='+name,'-keyout',path.join(temporary,name+'.key'),'-out',path.join(temporary,name+'.csr')]);
    const extensions=path.join(temporary,name+'.ext');
    await writeFile(extensions,'basicConstraints=CA:FALSE\nkeyUsage=digitalSignature,keyEncipherment\nextendedKeyUsage=serverAuth\nsubjectAltName='+san+'\n',{mode:0o600});
    await run(openssl,['x509','-req','-sha256','-days','2','-in',path.join(temporary,name+'.csr'),'-CA',path.join(temporary,'ca.pem'),'-CAkey',path.join(temporary,'ca.key'),'-CAcreateserial','-extfile',extensions,'-out',path.join(temporary,name+'.pem')]);
  }
  for(const name of ['ca','wrong-ca','server','wrong-host'])for(const extension of ['key','pem'])await chmod(path.join(temporary,name+'.'+extension),0o600);
  const validPort=await server('valid-data','server');
  const wrongHostPort=await server('wrong-host-data','wrong-host');
  const cleartextPort=await server('cleartext-data','server',false);
  const preauth=await preauthenticationFixture(await greetingWithoutTls(cleartextPort));
  const output=await run(php,[path.join(root,'tests/ovh-php/integration/database-tls.php')],{...process.env,OVH_TLS_TEST_ROOT:temporary,OVH_TLS_TEST_VALID_PORT:String(validPort),OVH_TLS_TEST_WRONG_HOST_PORT:String(wrongHostPort),OVH_TLS_TEST_CLEARTEXT_PORT:String(cleartextPort),OVH_TLS_TEST_PREAUTH_PORT:String(preauth.port)});
  await preauth.assertNoAuthentication();
  process.stdout.write(output);
  process.stdout.write('ok - aucun octet d’authentification envoyé quand CLIENT_SSL est absent\n');
}catch(error){
  for(const entry of children)if(entry.child.exitCode!==null)console.error('Diagnostic MySQL '+entry.label+' : '+(await readFile(entry.log,'utf8')).slice(-1600));
  throw error;
}finally{await cleanup();}
