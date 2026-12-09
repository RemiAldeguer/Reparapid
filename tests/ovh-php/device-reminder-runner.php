<?php
declare(strict_types=1);
require __DIR__.'/../../ovh/php/src/Notifications.php';
use Reparapid\Ovh\{NotificationService,NotificationError};
use function Reparapid\Ovh\{notificationConfiguration,deviceReminderNotifications};
function expect(bool $condition,string $message):void {if(!$condition)throw new RuntimeException($message);}
$dsn=getenv('OVH_MYSQL_TEST_DSN')?:'sqlite::memory:';
if($dsn!=='sqlite::memory:'&&!preg_match('/^mysql:host=127\.0\.0\.1;port=[0-9]{1,5};dbname=reparapid_test_[a-z0-9_]+;charset=utf8mb4$/D',$dsn))throw new RuntimeException('An explicitly temporary local database is required');
$pdo=new PDO($dsn,getenv('OVH_MYSQL_TEST_USER')?:null,getenv('OVH_MYSQL_TEST_PASSWORD')?:null,[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC]);
if($pdo->getAttribute(PDO::ATTR_DRIVER_NAME)==='sqlite'){
 $pdo->exec("CREATE TABLE rp_workshop(workshop_id TEXT PRIMARY KEY,revision INTEGER NOT NULL,data TEXT NOT NULL);
 CREATE TABLE rp_notification_settings(workshop_id TEXT PRIMARY KEY,enabled INTEGER NOT NULL DEFAULT 1);
 CREATE TABLE rp_notification_preferences(workshop_id TEXT PRIMARY KEY,payload TEXT NOT NULL);
 CREATE TABLE rp_repair_notifications(workshop_id TEXT NOT NULL,id TEXT NOT NULL,client_id TEXT NOT NULL,console_id TEXT NOT NULL,repair_id TEXT NOT NULL,recipient TEXT NOT NULL,payload TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'pending',attempts INTEGER NOT NULL DEFAULT 0,created_at INTEGER NOT NULL,next_attempt_at INTEGER NOT NULL,claim_token TEXT NOT NULL DEFAULT '',lease_until INTEGER NOT NULL DEFAULT 0,sent_at INTEGER,provider_id TEXT NOT NULL DEFAULT '',error TEXT NOT NULL,PRIMARY KEY(workshop_id,id));");
} else {$schema=file_get_contents(__DIR__.'/../../ovh/php/schema.sql');$pdo->exec($schema);}

// Reminders belong to the public root workshop only.
$now=1765800000000;$calls=[];$day=86400000;
$config=notificationConfiguration(['RESEND_API_KEY'=>'synthetic-mail-test','MAIL_FROM'=>'RépaRapid <atelier@example.invalid>','APP_ORIGIN'=>'https://reparapid.example.invalid','MAIL_TEST_RECIPIENT'=>'test@example.invalid']);
$iso=static fn(float $days)=>gmdate('Y-m-d\TH:i:s.000\Z',intdiv($now-(int)($days*$day),1000));
$store=['revision'=>3,'settings'=>['workshop'=>'La Clinique Rétro','publicIntake'=>['email'=>'shop@example.invalid']],
 'clients'=>[['id'=>'client-1','name'=>'Camille Exemple','email'=>'client@example.invalid']],
 'consoles'=>[['id'=>'console-1','clientId'=>'client-1','brand'=>'Sony','model'=>'PlayStation 5','code'=>'CON-1']],
 'repairs'=>[['id'=>'repair-b','code'=>'REP-B','consoleId'=>'console-1','stage'=>'attente-envoi','createdAt'=>$iso(3.5)],['id'=>'repair-c','code'=>'REP-C','consoleId'=>'console-1','stage'=>'attente-envoi','createdAt'=>$iso(8)],['id'=>'repair-r','code'=>'REP-R','consoleId'=>'console-1','stage'=>'reception','createdAt'=>$iso(4)]]];
$clock=static function()use(&$now){return $now;};
$transport=static function(array $request)use(&$calls){$calls[]=$request;return ['status'=>200,'data'=>['id'=>'synthetic-provider-id']];};
$save=static function(array $value)use($pdo){$q=$pdo->prepare('UPDATE rp_workshop SET data=?,revision=? WHERE workshop_id=?');$q->execute([json_encode($value,JSON_THROW_ON_ERROR),$value['revision'],'root']);};
$read=static function()use($pdo){$q=$pdo->prepare('SELECT data,revision FROM rp_workshop WHERE workshop_id=?');$q->execute(['root']);$row=$q->fetch();$s=json_decode($row['data'],true,512,JSON_THROW_ON_ERROR);$s['revision']=(int)$row['revision'];return $s;};
$status=static function(string $id)use($pdo){$q=$pdo->prepare('SELECT status FROM rp_repair_notifications WHERE workshop_id=? AND id=?');$q->execute(['root',$id]);return $q->fetchColumn();};
try {
 foreach([['rp_workshop','workshop_id,revision,data',['root',3,json_encode($store)]],['rp_notification_settings','workshop_id,enabled',['root',1]],['rp_notification_preferences','workshop_id,payload',['root','{}']]] as [$table,$columns,$values]){$q=$pdo->prepare("INSERT INTO $table ($columns) VALUES (".implode(',',array_fill(0,count($values),'?')).")");$q->execute($values);}
 $service=new NotificationService($pdo,$config,'root',$transport,$clock);
 $rows=deviceReminderNotifications($store,['origin'=>$config['portalOrigin'],'now'=>$now]);
 expect(array_column($rows,'id')===['device-reminder:1:repair-b:client','device-reminder:2:repair-c:client'],'due reminders only');
 expect($service->enqueueReminders($rows)===2,'reminders queued');
 expect($service->enqueueReminders($rows)===0,'a reminder is queued once');
 $tenant=new NotificationService($pdo,$config,'11111111-2222-4333-8444-555555555555',$transport,$clock);
 expect($tenant->enqueueReminders($rows)===0,'tenants never queue reminders');
 // The device of REP-B arrives before the e-mail leaves: its reminder is cancelled.
 $arrived=$store;$arrived['revision']=4;$arrived['repairs'][0]['stage']='reception';$save($arrived);
 $result=$service->deliver($read,5);
 expect($result['sent']===1&&$result['cancelled']>=1,'sent '.$result['sent'].' cancelled '.$result['cancelled']);
 expect($status('device-reminder:1:repair-b:client')==='cancelled','arrived device: reminder cancelled');
 expect($status('device-reminder:2:repair-c:client')==='sent','awaited device: reminder sent');
 expect(count($calls)===1&&$calls[0]['body']['to']===['test@example.invalid'],'test routing only');
 expect(str_ends_with($calls[0]['body']['subject'],'Sony PlayStation 5 : Appareil attendu à l’atelier (rappel)'),'reminder subject');
 expect(str_contains($calls[0]['body']['text'],'REP-C')&&str_contains($calls[0]['body']['html'],'DEUX FAÇONS DE NOUS CONFIER'),'reminder content');
 // A disabled preference queues nothing.
 $pdo->prepare('UPDATE rp_notification_preferences SET payload=? WHERE workshop_id=?')->execute(['{"client":{"device-reminder":false}}','root']);
 $later=$rows;foreach($later as &$row)$row['id'].=':later';unset($row);
 expect($service->enqueueReminders($later)===0,'disabled reminders are not queued');
 echo json_encode(['ok'=>true],JSON_THROW_ON_ERROR)."\n";
} catch(Throwable $error){echo json_encode(['ok'=>false,'error'=>$error->getMessage()],JSON_UNESCAPED_UNICODE)."\n";exit(1);}
