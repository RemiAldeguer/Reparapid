<?php
declare(strict_types=1);
require __DIR__.'/../../ovh/php/src/Http.php';
use Reparapid\Ovh\{Request,Response,HttpError};
function ensure(bool $condition,string $message):void { if(!$condition)throw new RuntimeException($message); }
function rejected(callable $fn,int $status):void {try{$fn();}catch(HttpError $e){ensure($e->status===$status,'wrong HTTP status');return;}throw new RuntimeException('Request was accepted');}
$r=new Request('POST','/api/auth/login',['Origin'=>'https://reparapid.example','Cookie'=>'__Host-clinique_session='.str_repeat('a',43)],'{"email":"client@example.invalid","data":{},"list":[]}','127.0.0.1');
$r->assertOrigin('https://reparapid.example');
$body=$r->json(4096);
ensure($body['data'] instanceof stdClass,'empty object preserved');
ensure(is_array($body['list'])&&$body['list']===[],'empty list preserved');
ensure($r->cookie('__Host-clinique_session')===str_repeat('a',43),'session read');
foreach(['{}','[]','null','false','"x"'] as $raw){$q=new Request('POST','/api/x',[],$raw,'127.0.0.1');if($raw==='{}')ensure($q->json(20)===[],'empty object body');else rejected(fn()=>$q->json(20),400);}
rejected(fn()=>(new Request('POST','/api/x',[],'{','127.0.0.1'))->json(4096),400);
rejected(fn()=>(new Request('POST','/api/x',[],str_repeat(' ',5000),'127.0.0.1'))->json(4096),413);
rejected(fn()=>(new Request('POST','/api/x',['Origin'=>'https://other.invalid'],'{}','127.0.0.1'))->assertOrigin('https://reparapid.example'),403);
rejected(fn()=>(new Request('GET','/api/x',['Sec-Fetch-Site'=>'cross-site'],'','127.0.0.1'))->assertOrigin('https://reparapid.example'),403);
$dup=new Request('GET','/api/x',['Cookie'=>'sid='.str_repeat('a',43).'; sid='.str_repeat('b',43)],'','127.0.0.1');
ensure($dup->cookie('sid')===null,'duplicate cookies refused');
$response=Response::json(401,['error'=>'Connexion requise.']);
ensure($response->status===401&&str_contains($response->body,'Connexion requise.'),'JSON response');
ensure($response->headers['Cache-Control']==='no-store','private response no-store');
ensure(!str_contains($response->headers['Content-Security-Policy'],'googletagmanager'),'API has no vendor CSP');
ensure($response->headers['X-Content-Type-Options']==='nosniff','nosniff response');
echo "HTTP boundaries passed\n";
