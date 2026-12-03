import {spawn} from 'node:child_process';
import {randomBytes} from 'node:crypto';
import {mkdtemp,readdir,rm,writeFile} from 'node:fs/promises';
import {createInterface} from 'node:readline';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url));
const suiteDirectory=path.join(root,'tests/ovh-php');

export function normalizeMysqlTestEnvironment(source){
  return {...source,OVH_MYSQL_TEST_USER:source.OVH_MYSQL_TEST_USER||'root',OVH_MYSQL_TEST_PASSWORD:source.OVH_MYSQL_TEST_PASSWORD??''};
}

export function validateMysqlTarget(dsn){
  const match=/^mysql:host=127\.0\.0\.1;port=([0-9]{1,5});charset=utf8mb4$/.exec(dsn);
  if(!match||Number(match[1])<1||Number(match[1])>65535)throw Error('MySQL de test doit viser explicitement 127.0.0.1, un port valide et aucun schéma existant.');
  return dsn;
}

export function databaseName(filename,nonce){
  if(!/^[a-z0-9.-]+$/.test(filename)||!/(?:-test\.php|\.test\.mjs)$/.test(filename)||!/^[a-f0-9]{12}$/.test(nonce))throw Error('Identifiant de suite ou nonce de test invalide.');
  const stem=filename==='lifecycle-api-test.php'?'lifecycle':filename.replace(/(?:-test\.php|\.test\.mjs)$/,'').replaceAll('-','_').slice(0,20);
  return 'reparapid_test_'+stem+'_'+nonce;
}

export async function discoverSuites(){
  return (await readdir(suiteDirectory,{withFileTypes:true})).filter(entry=>entry.isFile()&&/(?:-test\.php|\.test\.mjs)$/.test(entry.name)).map(entry=>entry.name).sort();
}

function run(command,args,env){
  return new Promise((resolve,reject)=>{
    const child=spawn(command,args,{cwd:root,env,stdio:['ignore','pipe','pipe']});let stdout='',stderr='';
    child.stdout.on('data',data=>{stdout+=data;if(stdout.length>16*1024*1024)child.kill();});
    child.stderr.on('data',data=>{stderr+=data;if(stderr.length>16*1024*1024)child.kill();});
    child.once('error',reject);child.once('exit',(status,signal)=>{
      if(stdout)process.stdout.write(stdout);if(stderr)process.stderr.write(stderr);
      if(status!==0||signal)reject(Error('Vérification échouée : '+path.basename(args.at(-1)||command)+' (sortie '+String(status)+').'));
      else if(/(?:#|ℹ) skipped [1-9][0-9]*/.test(stdout))reject(Error('Une suite a ignoré des tests ; la recette complète est refusée.'));
      else resolve();
    });
  });
}

async function databaseController(php,env){
  const child=spawn(php,[path.join(root,'scripts/test-ovh-php-db.php')],{cwd:root,env,stdio:['pipe','pipe','pipe']});
  let sequence=0,ended=false,diagnostic='';const pending=new Map();let resolveReady,rejectReady;
  const ready=new Promise((resolve,reject)=>{resolveReady=resolve;rejectReady=reject;});
  const timer=setTimeout(()=>rejectReady(Error('Préparation PHP/MySQL indisponible après 15 secondes.')),15000);
  child.stderr.on('data',data=>{diagnostic+=data;if(diagnostic.length>8192)diagnostic=diagnostic.slice(-8192);});
  const lines=createInterface({input:child.stdout});
  lines.on('line',line=>{
    let reply;try{reply=JSON.parse(line);}catch{rejectReady(Error('Réponse de contrôle PHP invalide.'));return;}
    if(reply.ready){clearTimeout(timer);resolveReady(reply);return;}
    if(reply.fatal){clearTimeout(timer);rejectReady(Error(reply.error));return;}
    const item=pending.get(reply.id);if(!item)return;pending.delete(reply.id);
    reply.ok?item.resolve(reply):item.reject(Error(reply.error||'Échec du contrôle de la base fictive.'));
  });
  child.once('error',error=>{clearTimeout(timer);rejectReady(Error('PHP est introuvable ou ne peut pas être exécuté : '+error.code));});
  child.once('exit',code=>{
    ended=true;clearTimeout(timer);const error=Error('Contrôleur PHP interrompu (sortie '+String(code)+'). '+diagnostic.trim());
    rejectReady(error);for(const item of pending.values())item.reject(error);pending.clear();
  });
  try{const info=await ready;process.stdout.write('PHP '+info.php+' · MySQL '+info.mysql+' · cible locale isolée\n');}
  catch(error){child.kill();throw error;}
  return {
    command(action,name,children=[]){
      if(ended)return Promise.reject(Error('Contrôleur PHP fermé avant nettoyage.'));
      return new Promise((resolve,reject)=>{const id=++sequence;pending.set(id,{resolve,reject});child.stdin.write(JSON.stringify({id,action,name,children})+'\n');});
    },
    async close(){if(!ended)await this.command('close');child.stdin.end();lines.close();},
  };
}

export async function main(){
  const env=normalizeMysqlTestEnvironment(process.env);
  if(env.OVH_MYSQL_TEST_DSN){
    const match=/^mysql:host=127\.0\.0\.1;port=([0-9]{1,5});dbname=reparapid_test_[a-z0-9_]+;charset=utf8mb4$/.exec(env.OVH_MYSQL_TEST_DSN);
    if(!match)throw Error('OVH_MYSQL_TEST_DSN doit être une cible locale de test ; aucun schéma fourni ne sera réutilisé.');
    env.OVH_MYSQL_TEST_ADMIN_DSN??='mysql:host=127.0.0.1;port='+match[1]+';charset=utf8mb4';
  }
  env.OVH_MYSQL_TEST_ADMIN_DSN=validateMysqlTarget(env.OVH_MYSQL_TEST_ADMIN_DSN||'mysql:host=127.0.0.1;port=33079;charset=utf8mb4');
  delete env.OVH_MYSQL_TEST_DSN;
  const php=env.PHP_BINARY||env.PHP_BIN||'php';env.PHP_BINARY=php;env.PHP_BIN=php;
  const control=await databaseController(php,env);let temporary;
  try{
    await run(process.execPath,[path.join(root,'scripts/compile-domain.cjs')],env);
    const suites=await discoverSuites();if(!suites.length)throw Error('Aucune suite PHP trouvée.');
    temporary=await mkdtemp(path.join(tmpdir(),'reparapid-php-all-'));
    let snapshot;
    if(suites.includes('migration-test.php')){
      const [{migrationFixture},{createD1Snapshot}]=await Promise.all([import('../tests/ovh-php/migration-fixture.mjs'),import('../ovh/scripts/export-d1-snapshot.mjs')]);
      const {filename}=migrationFixture(temporary);snapshot=path.join(temporary,'fiction-export.json');
      await writeFile(snapshot,JSON.stringify(await createD1Snapshot(filename)),{mode:0o600});
    }
    let passed=0;
    for(const suite of suites){
      const name=databaseName(suite,randomBytes(6).toString('hex'));
      const children=suite==='migration-test.php'?[name+'_rollback']:[];
      await control.command('create',name,children);
      const suiteEnv={...env,OVH_MYSQL_TEST_DSN:env.OVH_MYSQL_TEST_ADMIN_DSN.replace(';charset=', ';dbname='+name+';charset=')};
      process.stdout.write('\n['+(passed+1)+'/'+suites.length+'] '+suite+'\n');
      try{
        // This suite exercises the entry point/cron, rather than installing its own schema.
        if(suite==='notification-frontcontroller.test.mjs')await control.command('schema',name);
        const args=suite.endsWith('.mjs')?['--experimental-strip-types','--test','--test-reporter=tap',path.join(suiteDirectory,suite)]:[path.join(suiteDirectory,suite),...(suite==='migration-test.php'?[snapshot]:[])];
        await run(suite.endsWith('.mjs')?process.execPath:php,args,suiteEnv);passed++;
      }finally{await control.command('drop',name);}
    }
    process.stdout.write('\n'+passed+'/'+suites.length+' suites PHP/OVH réussies, aucune ignorée ; bases fictives nettoyées.\n');
  }finally{
    try{await control.close();}finally{if(temporary)await rm(temporary,{recursive:true,force:true});}
  }
}

if(process.argv[1]&&pathToFileURL(path.resolve(process.argv[1])).href===import.meta.url)main().catch(error=>{console.error('Recette PHP/OVH interrompue : '+error.message);process.exitCode=1;});
