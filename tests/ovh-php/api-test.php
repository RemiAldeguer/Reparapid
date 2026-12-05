<?php
declare(strict_types=1);
require __DIR__.'/../../ovh/php/src/Application.php';
use Reparapid\Ovh\{Application,Database,Domain,Security,Request};
function check(bool $ok,string $label):void {if(!$ok)throw new RuntimeException($label);}
$dsn=getenv('OVH_MYSQL_TEST_DSN')?:'';
if(!preg_match('/\Amysql:host=127\.0\.0\.1;port=\d+;dbname=reparapid_test_[a-z0-9_]+;charset=utf8mb4\z/',$dsn))throw new RuntimeException('Dedicated local test database required');
$pdo=new PDO($dsn,getenv('OVH_MYSQL_TEST_USER')?:'root',getenv('OVH_MYSQL_TEST_PASSWORD')?:'');
check((int)$pdo->query('SELECT COUNT(*) FROM information_schema.tables WHERE table_schema=DATABASE()')->fetchColumn()===0,'Refusing a nonempty test schema');
foreach(explode(';',file_get_contents(__DIR__.'/../../ovh/php/schema.sql')) as $sql)if(trim($sql)!=='')$pdo->exec($sql);
$db=new Database($pdo);$store=Domain::emptyStore();$store['settings']['workshop']='Atelier fictif';
$db->query('INSERT INTO rp_workshop(workshop_id,revision,data) VALUES(?,0,?)',['root',json_encode($store,JSON_THROW_ON_ERROR)]);
$phrase='Une phrase totalement fictive 2026';
$db->query('INSERT INTO rp_admin(workshop_id,id,email,password_hash,role) VALUES(?,1,?,?,?)',['root','admin@example.invalid',Security::hashPassword($phrase),'admin']);
$app=new Application($db,['origin'=>'https://reparapid.example'],fn()=>1796300000000);
$send=function(string $method,string $path,mixed $body=null,array $headers=[])use($app){
 $headers+=['Origin'=>'https://reparapid.example','Content-Type'=>'application/json'];
 return $app->handle(new Request($method,$path,$headers,$body===null?'':json_encode($body,JSON_THROW_ON_ERROR),'127.0.0.1'));
};
$json=fn($r)=>json_decode($r->body,true,128,JSON_THROW_ON_ERROR);
check($send('GET','/api/store')->status===401,'Anonymous store was exposed');
check($send('POST','/api/auth/login',['email'=>'admin@example.invalid','password'=>$phrase],['Origin'=>'https://wrong.invalid'])->status===403,'Foreign origin accepted');
$login=$send('POST','/api/auth/login',['email'=>'admin@example.invalid','password'=>$phrase]);check($login->status===200,'Admin login failed');
$session=$json($login);check($session['user']['role']==='super_admin','Root role mismatch');
check(preg_match('/\A__Host-clinique_session=([A-Za-z0-9_-]{43});/',$login->headers['Set-Cookie'],$m)===1,'Opaque admin cookie absent');
$cookie='__Host-clinique_session='.$m[1];$auth=['Cookie'=>$cookie,'X-CSRF-Token'=>$session['csrfToken']];
check(str_contains($login->headers['Set-Cookie'],'HttpOnly; SameSite=Strict;'),'Cookie protections missing');
check($send('GET','/api/store',null,$auth)->status===200,'Authenticated store failed');
check($send('GET','/api/store',null,['Cookie'=>$cookie.'; '.$cookie])->status===401,'Duplicate session cookies accepted');
$store['settings']['owner']='Nom fictif';
check($send('PUT','/api/store',['revision'=>0,'data'=>$store,'mode'=>'edit'],['Cookie'=>$cookie])->status===403,'Missing CSRF accepted');
$saved=$send('PUT','/api/store',['revision'=>0,'data'=>$store,'mode'=>'edit'],$auth);check($saved->status===200,'Store save failed: '.$saved->body);
check($json($saved)['revision']===1,'Revision did not advance');
check($send('PUT','/api/store',['revision'=>0,'data'=>$store,'mode'=>'edit'],$auth)->status===409,'Stale store accepted');
$logout=$send('POST','/api/auth/logout',new stdClass(),$auth);check($logout->status===200,'Logout failed');
check($send('GET','/api/store',null,$auth)->status===401,'Logged-out session replayed');
check($send('GET','/api/public/repair-intake')->status===200,'Public intake metadata unavailable');
echo "API auth/store integration passed\n";
