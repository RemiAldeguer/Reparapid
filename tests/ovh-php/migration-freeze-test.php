<?php
declare(strict_types=1);
namespace Reparapid\Ovh\Tests\MigrationFreeze;
require_once __DIR__.'/../../ovh/php/src/Application.php';
use Reparapid\Ovh\{Application,Database,Domain,Request,Security};
function expect(bool $ok,string $label):void {if(!$ok)throw new \RuntimeException($label);}
$dsn=getenv('OVH_MYSQL_TEST_DSN')?:'';
if(!preg_match('/\Amysql:host=127\.0\.0\.1;port=\d+;dbname=reparapid_test_[a-z0-9_]+;charset=utf8mb4\z/',$dsn))throw new \RuntimeException('Fresh dedicated local test schema required');
$pdo=new \PDO($dsn,getenv('OVH_MYSQL_TEST_USER')?:'root',getenv('OVH_MYSQL_TEST_PASSWORD')?:'');
expect((int)$pdo->query('SELECT COUNT(*) FROM information_schema.tables WHERE table_schema=DATABASE()')->fetchColumn()===0,'Refusing a nonempty test schema');
foreach(explode(';',file_get_contents(__DIR__.'/../../ovh/php/schema.sql')) as $sql)if(trim($sql)!=='')$pdo->exec($sql);
$db=new Database($pdo);$now=1796310000000;$clock=fn()=>$now;$store=Domain::emptyStore();
$store['settings']['workshop']='Atelier fictif';
$db->query('INSERT INTO rp_workshop(workshop_id,revision,data) VALUES(?,0,?)',['root',json_encode($store,JSON_THROW_ON_ERROR)]);
$db->query('INSERT INTO rp_admin(workshop_id,id,email,password_hash,role) VALUES(?,1,?,?,?)',['root','admin@example.invalid','synthetic-unused-hash','admin']);
$token=str_repeat('A',43);$csrf='synthetic-freeze-csrf';
$db->query('INSERT INTO rp_sessions(token_hash,workshop_id,admin_id,csrf,expires_at,seen_at) VALUES(?,?,1,?,?,?)',[Security::digest($token),'root',$csrf,$now+3600000,$now]);
$db->query('INSERT INTO rp_notification_settings(workshop_id,enabled) VALUES(?,1)',['root']);
$db->query('INSERT INTO rp_notification_preferences(workshop_id,payload) VALUES(?,?)',['root','{}']);
$config=['origin'=>'https://reparapid.example','notificationEnv'=>['RESEND_API_KEY'=>'synthetic-freeze-key','MAIL_FROM'=>'sender@example.invalid','MAIL_PORTAL_ORIGIN'=>'https://reparapid.example']];
$calls=[];$transport=function(array $request)use(&$calls){$calls[]=$request;return ['status'=>200,'data'=>['id'=>'synthetic-freeze-receipt']];};
$auth=['Cookie'=>'__Host-clinique_session='.$token,'X-CSRF-Token'=>$csrf];
$send=function(Application $app,string $method,string $path,array $headers=[])use($auth){return $app->handle(new Request($method,$path,$headers+$auth+['Origin'=>'https://reparapid.example','Content-Type'=>'application/json'],'{}','127.0.0.1'));};
$snapshot=function()use($db){$out=[];foreach(['rp_workshop','rp_admin','rp_sessions','rp_client_accounts','rp_client_sessions','rp_limits','rp_repair_notifications','rp_notification_settings','rp_notification_preferences'] as $table)$out[$table]=$db->query('SELECT * FROM '.$table.' ORDER BY 1')->fetchAll();return $out;};
$flagBefore=getenv('MIGRATION_READ_ONLY');putenv('MIGRATION_READ_ONLY');
try {
 $app=new Application($db,$config+['MIGRATION_READ_ONLY'=>'true'],$clock,$transport);
 expect($send($app,'GET','/api/auth/me')->status===200,'Existing admin read unavailable under freeze');
 expect($send($app,'GET','/api/auth/me',['Cookie'=>''])->status===401,'Anonymous private read exposed');
 expect($send($app,'GET','/api/public/repair-intake')->status===200,'Public metadata unavailable');
 $before=$snapshot();
 foreach([['POST','/api/auth/login'],['POST','/api/auth/logout'],['POST','/api/auth/password'],['POST','/api/client/auth/login'],['POST','/api/client/auth/logout'],['POST','/api/public/registrations'],['POST','/api/public/repair-intake/register'],['POST','/api/client/repair-intake'],['PUT','/api/store'],['POST','/api/admin/repairs/fake/proposal'],['POST','/api/client/repairs/fake/delivery'],['PUT','/api/admin/notifications'],['POST','/api/admin/notifications/retry'],['PATCH','/api/unknown'],['DELETE','/api/unknown']] as [$method,$path]){
  $r=$send($app,$method,$path);expect($r->status===503,$method.' '.$path.' was not frozen: '.$r->status);expect(($r->headers['Retry-After']??null)==='60','Missing maintenance retry header');expect(str_contains($r->body,'migration'),'Maintenance explanation absent');
 }
 expect($send($app,'POST','/api/auth/login',['Origin'=>'https://foreign.invalid'])->status===403,'Foreign origin accepted under freeze');
 expect($send($app,'POST','/api/auth/login',['Sec-Fetch-Site'=>'cross-site'])->status===403,'Cross-site request accepted under freeze');
 expect($snapshot()===$before,'Freeze modified business/accounts/session/rate-limit/outbox data');
 foreach([['MIGRATION_READ_ONLY'=>true],['notificationEnv'=>['MIGRATION_READ_ONLY'=>'true']+$config['notificationEnv']]] as $patch){$frozen=new Application($db,array_replace($config,$patch),$clock,$transport);expect($send($frozen,'POST','/api/auth/logout')->status===503,'Alternate private configuration freeze ignored');}
 $unfrozen=new Application($db,$config,$clock,$transport);
 putenv('MIGRATION_READ_ONLY=true');expect($send($unfrozen,'POST','/api/auth/logout')->status===503,'Process flag ignored');
 putenv('MIGRATION_READ_ONLY=false');expect($send($unfrozen,'GET','/api/auth/me')->status===200,'Unfreeze invalidated existing session');
 // Create an actual synthetic admission without flushing, so both the
 // response-triggered queue and the scheduled consumer have real pending work.
 $body=['customer'=>['name'=>'Client fictif','email'=>'client@example.invalid','phone'=>'0100000000','address'=>'Adresse fictive'],'password'=>'Une phrase totalement fictive 2026','intake'=>['requestId'=>'00000000-0000-4000-8000-000000000001','modelId'=>'ps5','customModel'=>'','selectedFaults'=>['La console ne s’allume plus'],'description'=>'Description fictive','serial'=>'','accessories'=>'']];
 $created=$unfrozen->handle(new Request('POST','/api/public/repair-intake/register',['Origin'=>'https://reparapid.example','Content-Type'=>'application/json'],json_encode($body,JSON_THROW_ON_ERROR),'127.0.0.1'));
 expect($created->status===201,'Synthetic admission failed before freeze: '.$created->body);
 $pending=(int)$db->query("SELECT COUNT(*) FROM rp_repair_notifications WHERE status='pending'")->fetchColumn();
 expect($pending>=1,'Admission did not queue its real lifecycle notifications');
 putenv('MIGRATION_READ_ONLY=true');$before=$snapshot();
 expect($unfrozen->processNotifications()===[],'Frozen cron started a consumer');expect($unfrozen->flushNotifications()===[],'Frozen post-response dispatch started');expect($snapshot()===$before,'Frozen cron/response dispatch claimed, cancelled or consumed an attempt');expect(count($calls)===0,'Frozen consumer contacted provider');
 putenv('MIGRATION_READ_ONLY=false');$unfrozen->processNotifications();
 expect((int)$db->query("SELECT COUNT(*) FROM rp_repair_notifications WHERE status='sent'")->fetchColumn()===$pending,'Resumed consumer did not send preserved messages');expect(count($calls)===$pending,'Resumed messages duplicated or missing');
 expect($send($unfrozen,'POST','/api/auth/logout')->status===200,'Default false did not restore authorized mutation');
 echo "Migration freeze HTTP, Origin, private reads, reversible configuration and cron passed (synthetic data only)\n";
} finally {if($flagBefore===false)putenv('MIGRATION_READ_ONLY');else putenv('MIGRATION_READ_ONLY='.$flagBefore);}
