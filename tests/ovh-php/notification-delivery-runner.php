<?php
declare(strict_types=1);
require __DIR__.'/../../ovh/php/src/Notifications.php';
use Reparapid\Ovh\{NotificationService,NotificationError};
use function Reparapid\Ovh\notificationConfiguration;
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
$uuid=bin2hex(random_bytes(16));$key=substr($uuid,0,8).'-'.substr($uuid,8,4).'-'.substr($uuid,12,4).'-'.substr($uuid,16,4).'-'.substr($uuid,20);
$now=1000000;$calls=[];
$config=notificationConfiguration(['RESEND_API_KEY'=>'synthetic-mail-test','MAIL_FROM'=>'RépaRapid <atelier@example.invalid>','APP_ORIGIN'=>'https://reparapid.example.invalid','MAIL_TEST_RECIPIENT'=>'test@example.invalid']);
$store=['revision'=>8,'settings'=>['workshop'=>'Atelier fictif','publicIntake'=>['email'=>'shop@example.invalid']],'clients'=>[['id'=>'client-1','name'=>'Camille Exemple','email'=>'client@example.invalid']],'consoles'=>[['id'=>'console-1','clientId'=>'client-1','brand'=>'Sony','model'=>'PS5','code'=>'CON-001']],'repairs'=>[['id'=>'repair-1','consoleId'=>'console-1','code'=>'REP-001','stage'=>'attente-envoi','note'=>'PRIVATE NOTE']]];
$before=$store;$before['revision']=7;$before['repairs']=[];
$clock=static function()use(&$now){return $now;};
$transport=static function(array $request)use(&$calls){$calls[]=$request;return ['status'=>200,'data'=>['id'=>'synthetic-provider-id']];};
$read=static function()use($pdo,$key){$q=$pdo->prepare('SELECT data,revision FROM rp_workshop WHERE workshop_id=?');$q->execute([$key]);$row=$q->fetch();$s=json_decode($row['data'],true,512,JSON_THROW_ON_ERROR);$s['revision']=(int)$row['revision'];return $s;};
$count=static function()use($pdo,$key){$q=$pdo->prepare('SELECT COUNT(*) FROM rp_repair_notifications WHERE workshop_id=?');$q->execute([$key]);return (int)$q->fetchColumn();};
$row=static function()use($pdo,$key){$q=$pdo->prepare('SELECT * FROM rp_repair_notifications WHERE workshop_id=? ORDER BY id LIMIT 1');$q->execute([$key]);return $q->fetch();};
try {
 foreach([['rp_workshop','workshop_id,revision,data',[$key,8,json_encode($store)]],['rp_notification_settings','workshop_id,enabled',[$key,1]],['rp_notification_preferences','workshop_id,payload',[$key,'{}']]] as [$table,$columns,$values]){$s=$pdo->prepare('INSERT INTO '.$table.'('.$columns.') VALUES('.implode(',',array_fill(0,count($values),'?')).')');$s->execute($values);}
 // The service's public root scope remains root; this isolated key is a test-only tenant UUID.
 $service=new NotificationService($pdo,$config,$key,$transport,$clock);
 $pdo->beginTransaction();$service->enqueue($before,$store);expect($count()===2,'rows enqueued');$pdo->rollBack();expect($count()===0,'rollback removed outbox rows');
 $pdo->beginTransaction();$service->enqueue($before,$store);$service->enqueue($before,$store);$pdo->commit();expect($count()===2,'duplicate event ids are deduplicated');
 $clientStatus=$service->status('client-1');expect($clientStatus['counts']['pending']===1&&count($clientStatus['recent'])===1&&$clientStatus['recent'][0]['audience']==='client','client filter excludes shop notification');
 $result=$service->deliver($read,5);expect($result['sent']===2&&count($calls)===2,'both audiences delivered');
 foreach($calls as $call){expect($call['url']==='https://api.resend.com/emails','fixed provider');expect($call['body']['to']===['test@example.invalid'],'root test routing only');expect(!str_contains(json_encode($call['body']),'PRIVATE NOTE'),'private notes omitted');expect(isset($call['headers']['Idempotency-Key']),'idempotency supplied');}
 $legacyCalls=$calls;$calls=[];$pdo->prepare('DELETE FROM rp_repair_notifications WHERE workshop_id=?')->execute([$key]);
 $multiEnv=['RESEND_API_KEY'=>'synthetic-mail-test','MAIL_FROM'=>'RépaRapid <atelier@example.invalid>','APP_ORIGIN'=>'https://reparapid.example.invalid','MAIL_TEST_RECIPIENT'=>'test@example.invalid','MAIL_TEST_RECIPIENTS'=>'TEST@example.invalid, second@example.invalid,test@example.invalid'];
 $multiService=new NotificationService($pdo,notificationConfiguration($multiEnv),$key,$transport,$clock);
 $pdo->beginTransaction();$multiService->enqueue($before,$store);$pdo->commit();
 foreach(['bad','test@example.invalid,','other@example.invalid'] as $csv){
  $invalidService=new NotificationService($pdo,notificationConfiguration([...$multiEnv,'MAIL_TEST_RECIPIENTS'=>$csv]),$key,$transport,$clock);
  $different=$store;$different['revision']=99;$pdo->beginTransaction();expect($invalidService->enqueue($before,$different)===0,'invalid routing never enqueues');$pdo->commit();
  $blocked=$invalidService->deliver($read);expect($blocked['claimed']===0&&count($calls)===0&&$count()===2,'invalid routing does not claim or fall back to real recipients');
 }
 $multiResult=$multiService->deliver($read);expect($multiResult['sent']===2&&count($calls)===2,'multi-recipient test routing delivers both audiences');
 foreach($calls as $index=>$call){
  expect($call['body']['to']===['test@example.invalid','second@example.invalid'],'both test recipients and no original customer or shop recipient');
  expect(!isset($call['body']['cc'])&&!isset($call['body']['bcc']),'no hidden delivery recipients');
  foreach(['subject','html','text'] as $field)expect($call['body'][$field]===$legacyCalls[$index]['body'][$field],'test routing leaves content unchanged');
  expect($call['headers']['Idempotency-Key']===$legacyCalls[$index]['headers']['Idempotency-Key'],'test routing preserves idempotency');
 }
 $multiStatus=$multiService->status();expect($multiStatus['testRecipients']===['test@example.invalid','second@example.invalid']&&$multiStatus['testRecipient']==='test@example.invalid','status exposes full test routing with legacy field');
 expect($service->status()['testRecipients']===['test@example.invalid'],'legacy scalar status remains compatible');
 $shopAddresses=['admin-one@example.invalid','admin-two@example.invalid','admin-three@example.invalid'];
 $normalEnv=['RESEND_API_KEY'=>'synthetic-mail-test','MAIL_FROM'=>'RépaRapid <atelier@example.invalid>','APP_ORIGIN'=>'https://reparapid.example.invalid'];
 $shopEnv=[...$normalEnv,'MAIL_SHOP_RECIPIENTS'=>implode(',',$shopAddresses)];
 foreach([
  ['normal',$shopEnv,null,['client@example.invalid'],$shopAddresses],
  ['test-list',[...$shopEnv,'MAIL_TEST_RECIPIENTS'=>'test-one@example.invalid,test-two@example.invalid,test-three@example.invalid'],null,['test-one@example.invalid','test-two@example.invalid','test-three@example.invalid'],['test-one@example.invalid','test-two@example.invalid','test-three@example.invalid']],
  ['test-legacy',[...$shopEnv,'MAIL_TEST_RECIPIENT'=>'test@example.invalid'],null,['test@example.invalid'],['test@example.invalid']],
  ['contact-default',$normalEnv,null,['client@example.invalid'],['shop@example.invalid']],
  ['tenant',[...$shopEnv,'MAIL_TEST_RECIPIENTS'=>'test-one@example.invalid,test-two@example.invalid'], $key,['client@example.invalid'],['shop@example.invalid']],
 ] as [$case,$environment,$scope,$clientTo,$shopTo]){
  $calls=[];$pdo->prepare('DELETE FROM rp_repair_notifications WHERE workshop_id=?')->execute([$key]);
  $caseConfig=notificationConfiguration($environment,$scope);$caseService=new NotificationService($pdo,$caseConfig,$key,$transport,$clock);
  $pdo->beginTransaction();$caseService->enqueue($before,$store);$pdo->commit();
  if($case==='normal')foreach(['bad','admin@example.invalid,',' '] as $invalidCSV){
   $invalidShop=new NotificationService($pdo,notificationConfiguration([...$shopEnv,'MAIL_SHOP_RECIPIENTS'=>$invalidCSV,'MAIL_TEST_RECIPIENT'=>'test@example.invalid']),$key,$transport,$clock);
   $different=$store;$different['revision']=99;$pdo->beginTransaction();expect($invalidShop->enqueue($before,$different)===0,'invalid shop routing cannot enqueue even in test mode');$pdo->commit();
   expect($invalidShop->deliver($read)['claimed']===0&&count($calls)===0&&$count()===2,'invalid shop routing cannot claim or fall back');
  }
  expect($caseService->deliver($read)['sent']===2&&count($calls)===2,$case.' delivers client and shop messages');
  foreach($calls as $call){$audience=str_ends_with($call['headers']['Idempotency-Key'],':shop')?'shop':'client';expect($call['body']['to']===($audience==='shop'?$shopTo:$clientTo),$case.' routes audiences separately');expect(!isset($call['body']['cc'])&&!isset($call['body']['bcc']),'no administrative CC or BCC on customer messages');}
  $caseStatus=$caseService->status();expect($caseStatus['shopRecipient']==='shop@example.invalid'&&!$caseStatus['shopRecipientMissing'],'business shop contact remains ownership anchor');
  expect($caseStatus['shopRecipients']===($scope===null&&isset($environment['MAIL_SHOP_RECIPIENTS'])?$shopAddresses:['shop@example.invalid']),'status exposes configured or business shop recipients');
  foreach($caseStatus['recent'] as $recent)expect($recent['to']===($recent['audience']==='shop'?'shop@example.invalid':'client@example.invalid'),'outbox retains original ownership recipients');
 }

 $calls=[];$pdo->prepare('DELETE FROM rp_repair_notifications WHERE workshop_id=?')->execute([$key]);
 $pdo->beginTransaction();$service->enqueue($before,$store);$pdo->commit();
 try{$service->updatePreferences(['enabled'=>false],static fn()=>throw new NotificationError(401,'revoked'));throw new RuntimeException('revoked guard accepted');}catch(NotificationError $e){expect($e->status===401,'revoked guard status');}
 expect($service->status()['enabled']===true,'revoked settings transaction rolled back');
 try{$service->updatePreferences(['enabled'=>false],static fn()=>false);throw new RuntimeException('false guard accepted');}catch(NotificationError $e){expect($e->status===401,'false guard status');}
 expect($service->status()['enabled']===true,'false guard transaction rolled back');
 $paused=$service->updatePreferences(['enabled'=>false],static fn()=>true);expect($paused['enabled']===false&&$paused['counts']['cancelled']===2,'pause cancels pending');
 $service->deliver($read);expect(count($calls)===0,'paused queue does not call provider');
 $service->updatePreferences(['enabled'=>true],static fn()=>true);
 $pdo->prepare('DELETE FROM rp_repair_notifications WHERE workshop_id=?')->execute([$key]);
 $pdo->beginTransaction();$service->enqueue($before,$store);$pdo->commit();
 $raceRead=static function()use($read,$pdo,$key){$snapshot=$read();$pdo->prepare('UPDATE rp_workshop SET revision=revision+1 WHERE workshop_id=?')->execute([$key]);return $snapshot;};
 $service->deliver($raceRead,1);expect(count($calls)===0&&(int)$row()['attempts']===0&&$row()['claim_token']==='','revision race releases claim without attempt');
 $store['revision']=9;$store['clients'][0]['email']='new-owner@example.invalid';$pdo->prepare('UPDATE rp_workshop SET revision=?,data=? WHERE workshop_id=?')->execute([9,json_encode($store),$key]);
 $service->deliver($read);expect(count($calls)===1&&$service->status()['counts']['cancelled']===1&&$service->status()['counts']['sent']===1,'changed client recipient cancelled while unchanged shop recipient remains valid');
 $store['clients'][0]['email']='client@example.invalid';$pdo->prepare('UPDATE rp_workshop SET data=? WHERE workshop_id=?')->execute([json_encode($store),$key]);
 $pdo->prepare('DELETE FROM rp_repair_notifications WHERE workshop_id=?')->execute([$key]);
 $pdo->beginTransaction();$service->enqueue($before,$store);$pdo->commit();
 $responseStatus=429;$retryCalls=[];$retryTransport=static function(array $request)use(&$retryCalls,&$responseStatus){$retryCalls[]=$request;return ['status'=>$responseStatus,'data'=>['id'=>'synthetic-provider-id']];};
 $retryService=new NotificationService($pdo,$config,$key,$retryTransport,$clock);
 $result=$retryService->deliver($read,1);$retryRow=$row();expect($result['pending']===1&&(int)$retryRow['attempts']===1&&(int)$retryRow['next_attempt_at']===$now+60000,'persistent bounded retry');
 $now+=60000;$responseStatus=200;$retryService->deliver($read,2);expect($retryCalls[0]['headers']['Idempotency-Key']===$retryCalls[1]['headers']['Idempotency-Key'],'retry reuses stable key');
 $status=$retryService->status();expect($status['counts']['sent']===2,'queue finished after retry');
 echo json_encode(['ok'=>true,'driver'=>$pdo->getAttribute(PDO::ATTR_DRIVER_NAME),'scenarios'=>['atomic enqueue','deduplication','test routing','multiple test recipients','invalid routing blocks delivery','shop-client separation','shop defaults','test precedence','invalid shop routing','tenant shop isolation','revoked guard','pause cancellation','revision race','ownership cancellation','retry idempotency']],JSON_THROW_ON_ERROR);
} finally {
 if($pdo->inTransaction())$pdo->rollBack();
 foreach(['rp_repair_notifications','rp_notification_preferences','rp_notification_settings','rp_workshop'] as $table){$q=$pdo->prepare('DELETE FROM '.$table.' WHERE workshop_id=?');$q->execute([$key]);}
}
