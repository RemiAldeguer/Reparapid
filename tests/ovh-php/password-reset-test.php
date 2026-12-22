<?php
declare(strict_types=1);
require __DIR__.'/../../ovh/php/src/Application.php';
use Reparapid\Ovh\{Application,Database,Domain,PasswordReset,Request,Security};
function check(bool $ok,string $label):void {if(!$ok)throw new RuntimeException($label);}
$dsn=getenv('OVH_MYSQL_TEST_DSN')?:'';
if(!preg_match('/\Amysql:host=127\.0\.0\.1;port=\d+;dbname=reparapid_test_[a-z0-9_]+;charset=utf8mb4\z/',$dsn))throw new RuntimeException('Dedicated local test database required');
$pdo=new PDO($dsn,getenv('OVH_MYSQL_TEST_USER')?:'root',getenv('OVH_MYSQL_TEST_PASSWORD')?:'');
check((int)$pdo->query('SELECT COUNT(*) FROM information_schema.tables WHERE table_schema=DATABASE()')->fetchColumn()===0,'Refusing a nonempty test schema');
foreach(explode(';',file_get_contents(__DIR__.'/../../ovh/php/schema.sql')) as $sql)if(trim($sql)!=='')$pdo->exec($sql);
// --- scenario
$db=new Database($pdo);$store=Domain::emptyStore();$store['settings']['workshop']='Atelier fictif';
$db->query('INSERT INTO rp_workshop(workshop_id,revision,data) VALUES(?,0,?)',['root',json_encode($store,JSON_THROW_ON_ERROR)]);
$at=1796300000000;$mails=[];$email='oubli@example.invalid';
$config=['origin'=>'https://reparapid.example','notificationEnv'=>['RESEND_API_KEY'=>'re_synthetic_test_key','MAIL_FROM'=>'RépaRapid <atelier@example.com>','MAIL_PORTAL_ORIGIN'=>'https://reparapid.example']];
$app=new Application($db,$config,function()use(&$at){return $at;},function(array $request)use(&$mails){$mails[]=$request;return ['status'=>200,'data'=>['id'=>'synthetic']];});
$post=function(string $path,array $body)use($app){return $app->handle(new Request('POST',$path,['Origin'=>'https://reparapid.example','Content-Type'=>'application/json'],json_encode($body,JSON_THROW_ON_ERROR),'127.0.0.1'));};
$forgot='/api/public/repair-intake/forgot-password';$reset='/api/public/repair-intake/reset-password';$login='/api/client/auth/login';
$intake=static fn(array $extra=[]):array=>$extra+['requestId'=>Domain::uuid(),'modelId'=>'ps5','selectedFaults'=>[],'description'=>'Panne fictive.'];
$signup=static fn(array $request):array=>['customer'=>['name'=>'Client fictif','email'=>'oubli@example.invalid','phone'=>'0600000000','address'=>''],'password'=>'douze-lettre','intake'=>$request];
check($post('/api/public/repair-intake/register',$signup($intake()))->status===400,'A parcel request without an address was accepted');
check($post('/api/public/repair-intake/register',$signup($intake(['handoff'=>'autre'])))->status===400,'An unknown handoff was accepted');
$created=$post('/api/public/repair-intake/register',$signup($intake(['handoff'=>'shop'])));check($created->status===201,'Drop-off registration failed: '.$created->body);
$saved=$db->readWorkshop();check($saved['clients'][0]['address']===''&&$saved['consoles'][0]['notes']==='Le client prévoit de déposer l’appareil au magasin.','Handoff was not recorded');
$app->flushNotifications();$mails=[];
foreach(['inconnu@example.invalid',$email] as $address){$answer=$post($forgot,['email'=>$address]);check($answer->status===202&&$answer->body==='{"accepted":true}','The answer reveals an account');}
check($mails===[],'The mail left before the response');$app->flushNotifications();
$sent=array_values(array_filter($mails,fn($mail)=>str_contains($mail['body']['subject'],'mot de passe')));check(count($sent)===1&&$sent[0]['body']['to']===[$email],'Reset mail mismatch');
check(preg_match('~reinitialiser=(\S+)~',$sent[0]['body']['text'],$m)===1&&str_contains($sent[0]['body']['html'],$m[1]),'Reset link absent');$link=$m[1];
$app->flushNotifications();check(count(array_filter($mails,fn($mail)=>str_contains($mail['body']['subject'],'mot de passe')))===1,'Reset mail was sent twice');
check($post($reset,['token'=>substr($link,0,-1).(str_ends_with($link,'0')?'1':'0'),'password'=>'nouveau-mot-1'])->status===400,'Forged link accepted');
check($post($reset,['token'=>$link,'password'=>'trop-court'])->status===400,'Short password accepted');
$done=$post($reset,['token'=>$link,'password'=>'nouveau-mot-1']);check($done->status===200,'Reset failed: '.$done->body);
check((int)$db->query('SELECT COUNT(*) FROM rp_client_sessions')->fetchColumn()===0,'Open sessions survived');
check($post($login,['email'=>$email,'password'=>'douze-lettre'])->status===401,'Old password still valid');
check($post($login,['email'=>$email,'password'=>'nouveau-mot-1'])->status===200,'New password refused');
check($post($reset,['token'=>$link,'password'=>'nouveau-mot-2'])->status===400,'Link was reusable');
$account=$db->query('SELECT * FROM rp_client_accounts')->fetch();$late=PasswordReset::create('re_synthetic_test_key',$account,$at);
$at+=PasswordReset::LIFETIME_MS+1;check($post($reset,['token'=>$late,'password'=>'nouveau-mot-2'])->status===400,'Expired link accepted');
for($i=0;$i<3;$i++)check($post($forgot,['email'=>$email])->status===202,'Reset request refused');
check($post($forgot,['email'=>$email])->status===429,'Requests are not limited');
$fixed=['client_id'=>'client-1','email'=>$email,'password_hash'=>'hash-a','enabled'=>1];
check(PasswordReset::create('re_synthetic_test_key',$fixed,1766400000000)==='1766403600000.client-1.7211bb3338e5cde8350c23600635b975996e19e1a03f3ddcafb40b843355fa3c','Token differs from the Node version');
echo "Password reset integration passed\n";
