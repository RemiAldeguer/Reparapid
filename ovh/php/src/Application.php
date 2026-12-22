<?php
declare(strict_types=1);
namespace Reparapid\Ovh;

foreach(['Http','Security','PasswordReset','Storage','Domain','Proposals','Deliveries','Intakes','Notifications','Accounts'] as $module)require_once __DIR__.'/'.$module.'.php';

/** Same HTTP contract as the Node/Worker hosts; no implicit install or public setup. */
final class Application
{
    private \Closure $clock;
    private Accounts $accounts;
    private bool $secure;
    private array $pendingWorkshops=[];
    private array $pendingResets=[];
    public function __construct(private readonly Database $db,private readonly array $config,?callable $clock=null,private readonly mixed $transport=null)
    {
        $origin=$config['origin']??'';$url=parse_url($origin);
        if(!is_array($url)||!isset($url['host'],$url['scheme'])||isset($url['user'])||isset($url['pass'])||isset($url['path'])||isset($url['query'])||isset($url['fragment']))throw new \InvalidArgumentException('Origine serveur invalide.');
        $this->secure=$url['scheme']==='https';
        if(!$this->secure&&(($config['production']??true)||$url['scheme']!=='http'||!in_array($url['host'],['127.0.0.1','localhost','[::1]'],true)))throw new \InvalidArgumentException('HTTPS est obligatoire.');
        $this->clock=\Closure::fromCallable($clock??static fn()=>(int)floor(microtime(true)*1000));
        $this->accounts=new Accounts($db,$config,$this->clock);
    }
    private function now():int {return ($this->clock)();}
    private function migrationReadOnly():bool
    {
        foreach([$this->config['MIGRATION_READ_ONLY']??false,$this->config['notificationEnv']['MIGRATION_READ_ONLY']??false,getenv('MIGRATION_READ_ONLY')] as $value)if($value===true||$value==='true')return true;
        return false;
    }
    private function store(string $wid='root'):array {return Domain::normalizeRepairStages($this->db->readWorkshop($wid)??throw new StoreNotFound());}
    private function body(Request $r,int $max=4096):array
    {
        if(trim(explode(';',$r->headers['content-type']??'')[0])!=='application/json'||!in_array($r->headers['content-encoding']??'identity',['','identity'],true))throw new HttpError(415,'Le format JSON non compressé est requis.');
        return $r->json($max);
    }
    private function response(mixed $value,int $status=200):Response {return Response::json($status,$value,$this->secure);}
    private function mail(string $wid):NotificationService
    {
        $configuration=notificationConfiguration($this->config['notificationEnv']??[],$wid==='root'?null:$wid);
        return new NotificationService($this->db->pdo(),$configuration,$wid,$this->transport,$this->clock);
    }
    private function enqueue(array $before,array &$after,string $wid):void
    {
        if($before===$after)return;
        $after['revision']=$before['revision']+1;
        $this->mail($wid)->enqueue($before,$this->mailView($after,$wid));
        $this->pendingWorkshops[$wid]=true;
    }
    private function mailView(array $store,string $wid):array
    {
        if($wid==='root'&&!array_key_exists('publicIntake',$store['settings']))$store['settings']['publicIntake']=Intakes::publicSettings($store);
        return $store;
    }
    private const DEVICE_REMINDER_PASS_MS=3600000;
    /**
     * Queues the device reminders that became due, at most once an hour: after
     * a response (OVH runs no CRON task yet) or from process-notifications.php.
     */
    public function scheduleDeviceReminders():int
    {
        if($this->migrationReadOnly())return 0;
        $configuration=notificationConfiguration($this->config['notificationEnv']??[],null);
        if(!($configuration['configured']??false))return 0;
        $now=$this->now();
        if($this->config['production']??true){
            // Cheap local guard so that most requests skip the database entirely.
            $marker=sys_get_temp_dir().'/reparapid-device-reminders-'.substr(hash('sha256',__DIR__),0,16);
            $seen=@filemtime($marker);
            if($seen!==false&&$seen>time()-intdiv(self::DEVICE_REMINDER_PASS_MS,1000))return 0;
            @touch($marker);
        }
        if($this->db->limit('root','device-reminders',1,self::DEVICE_REMINDER_PASS_MS,$now)!==0)return 0;
        $rows=deviceReminderNotifications($this->mailView($this->store('root'),'root'),['origin'=>$configuration['portalOrigin'],'now'=>$now]);
        $count=$this->mail('root')->enqueueReminders($rows);
        if($count>0)$this->pendingWorkshops['root']=true;
        return $count;
    }
    /** The account is looked up after the response, so its timing reveals nothing. */
    private function sendPasswordResets():void
    {
        $addresses=$this->pendingResets;$this->pendingResets=[];
        foreach($addresses as $address)try{
            $account=$this->accounts->resettableAccount($address);
            if($account!==null)PasswordReset::send(notificationConfiguration($this->config['notificationEnv']??[],null),$account,$this->now(),$this->transport);
        }catch(\Throwable $error){error_log('Réparapid : lien de mot de passe non envoyé ('.get_class($error).').');}
    }
    /** Called after the response, preferably after fastcgi_finish_request(). */
    public function flushNotifications(int $limit=5):array
    {
        $results=[];
        $this->sendPasswordResets();
        try{$this->scheduleDeviceReminders();}catch(\Throwable $error){error_log('Réparapid : relances différées ('.get_class($error).').');}
        if($this->migrationReadOnly()){$this->pendingWorkshops=[];return $results;}
        foreach(array_keys($this->pendingWorkshops) as $wid){
            if($this->migrationReadOnly())break;
            $results[$wid]=$this->mail($wid)->deliver(fn()=>$this->mailView($this->store($wid),$wid),$limit);
        }
        $this->pendingWorkshops=[];
        return $results;
    }
    public function processNotifications(int $limit=5):array
    {
        $results=[];
        if($limit<1||$limit>20)throw new \InvalidArgumentException('Limite d’envoi invalide.');
        if($this->migrationReadOnly())return $results;
        $this->scheduleDeviceReminders();
        $rows=$this->db->query("SELECT workshop_id,MIN(next_attempt_at) AS due FROM rp_repair_notifications WHERE status='pending' AND next_attempt_at<=? GROUP BY workshop_id ORDER BY due,workshop_id LIMIT ?",[$this->now(),$limit])->fetchAll();
        $remaining=$limit;$workshops=count($rows);
        foreach($rows as $row){
            if($this->migrationReadOnly())break;
            $wid=$row['workshop_id'];$budget=max(1,intdiv($remaining,$workshops--));
            $counts=$this->mail($wid)->deliver(fn()=>$this->mailView($this->store($wid),$wid),$budget);
            $results[$wid]=$counts;$remaining-=$counts['claimed'];
        }
        return $results;
    }
    public function handle(Request $r):Response
    {
        try {
            if(!str_starts_with($r->path,'/api/')){
                require_once __DIR__.'/PublicAssets.php';
                return PublicAssets::response($r,$this->config['publicPath']??'', $this->config['assetManifest']??'',$this->secure);
            }
            $r->assertOrigin($this->config['origin']);
            if($r->mutation()&&$this->migrationReadOnly())throw new HttpError(503,'Le site est en cours de migration. Réessayez dans quelques instants.',['Retry-After'=>'60']);
            if($r->path==='/api/public/registrations')throw new HttpError(404,'Route introuvable.');
            if(str_starts_with($r->path,'/api/public/repair-intake'))return $this->publicIntake($r);
            if($r->path==='/api/auth/login'&&$r->method==='POST')return $this->accounts->login($r,'admin');
            if($r->path==='/api/client/auth/login'&&$r->method==='POST')return $this->accounts->login($r,'client');
            $kind=str_starts_with($r->path,'/api/client/')?'client':'admin';
            $auth=$this->accounts->session($r,$kind,!($r->method==='GET'&&in_array($r->path,['/api/auth/me','/api/client/auth/me','/api/client/repair-intake/session','/api/admin/notifications','/api/admin/notifications/preview','/api/admin/marketing'],true)));
            if($r->mutation())$this->accounts->csrf($r,$auth);
            if($r->path===($kind==='client'?'/api/client/auth/me':'/api/auth/me')&&$r->method==='GET')return $this->response($this->accounts->userView($auth,$kind));
            if($r->path===($kind==='client'?'/api/client/auth/logout':'/api/auth/logout')&&$r->method==='POST')return $this->accounts->logout($r,$auth,$kind);
            if($r->path===($kind==='client'?'/api/client/auth/password':'/api/auth/password')&&$r->method==='POST')return $this->accounts->changePassword($r,$auth,$kind);
            if($kind==='client')return $this->client($r,$auth);
            if($r->path==='/api/admin/administrators')return $this->accounts->administrators($r,$auth);
            if(preg_match('~^/api/admin/administrators/([^/]+)(/password)?$~',$r->path,$m))return $this->accounts->administrators($r,$auth,Request::id($m[1],'Administrateur'),isset($m[2]));
            if(preg_match('~^/api/admin/client-access/([^/]+)$~',$r->path,$m))return $this->accounts->clientAccess($r,$auth,Request::id($m[1],'Client'));
            return $this->admin($r,$auth);
        } catch(\Throwable $error) {
            $this->pendingWorkshops=[];
            $status=500;
            if($error instanceof HttpError||$error instanceof StorageError||$error instanceof NotificationError)$status=$error->status;
            elseif($error instanceof \InvalidArgumentException||$error instanceof \DomainException)$status=in_array($error->getCode(),[400,401,403,404,409,413,415,429],true)?$error->getCode():($error instanceof \DomainException?409:400);
            elseif($error instanceof \PDOException&&($error->errorInfo[0]??null)==='23000')$status=409;
            $message=$status===500?'Erreur interne du serveur.':($error instanceof \PDOException?'La demande entre en conflit avec les données actuelles.':$error->getMessage());
            if($status===500)error_log('Réparapid API: '.get_debug_type($error));
            $response=$this->response(['error'=>$message],$status);
            if($error instanceof HttpError)$response->headers=[...$response->headers,...$error->headers];
            return $response;
        }
    }
    private function guard(Request $r,string $kind):\Closure
    {
        return function()use($r,$kind):bool{$row=$this->accounts->session($r,$kind,false,true);$this->accounts->csrf($r,$row);return true;};
    }
    private function publicIntake(Request $r):Response
    {
        if(isset($r->headers['x-workshop-id']))throw new HttpError(403,'Origine de la demande invalide.');
        if($r->path==='/api/public/repair-intake'&&$r->method==='GET'){$store=$this->store();return $this->response(['shop'=>Intakes::publicSettings($store),'repairPackages'=>Intakes::publicPackages($store)]);}
        if($r->path==='/api/public/repair-intake/register'&&$r->method==='POST')return $this->register($r);
        if($r->path==='/api/public/repair-intake/forgot-password'&&$r->method==='POST'){
            $address=$this->accounts->forgotPassword($r);
            if(!(notificationConfiguration($this->config['notificationEnv']??[],null)['configured']??false))throw new HttpError(503,'L’envoi d’e-mails est indisponible. Contactez l’atelier pour rétablir votre accès.');
            $this->pendingResets[]=$address;return $this->response(['accepted'=>true],202);
        }
        if($r->path==='/api/public/repair-intake/reset-password'&&$r->method==='POST'){
            $configuration=notificationConfiguration($this->config['notificationEnv']??[],null);
            return $this->accounts->resetPassword($r,($configuration['configured']??false)?$configuration['apiKey']:'');
        }
        throw new HttpError(404,'Route introuvable.');
    }
    private function admin(Request $r,array $auth):Response
    {
        $wid=$auth['workshop_id'];
        if($r->path==='/api/admin/marketing'){
            if($wid!=='root')throw new HttpError(403,'Le suivi marketing est réservé au site Réparapid.');
            if($r->method!=='GET')throw new HttpError(405,'Méthode non autorisée.');
            if((parse_url($r->target,PHP_URL_QUERY)??'')!=='')throw new HttpError(400,'Le bilan marketing n’accepte aucun paramètre.');
            require_once __DIR__.'/Marketing.php';
            return $this->response(Marketing::published($this->config));
        }
        if($r->path==='/api/store'&&$r->method==='GET')return $this->response($this->store($wid));
        if($r->path==='/api/admin/invoice-source'&&$r->method==='GET'){$this->accounts->csrf($r,$auth);return $this->response($this->store($wid));}
        if($r->path==='/api/store'&&$r->method==='PUT'){
            $body=$this->body($r,20*1024*1024);$revision=Proposals::revision($body['revision']??null);
            $raw=$body['data']??null;$data=Domain::validateStore($raw);$hasMode=array_key_exists('mode',$body);
            $mailConfig=notificationConfiguration($this->config['notificationEnv']??[],$wid==='root'?null:$wid);
            if(!$raw instanceof \stdClass||!property_exists($raw,'clients')||$mailConfig['configured']&&!$hasMode)throw new HttpError(409,'Votre version de l’atelier est ancienne. Rechargez la page.');
            $mode=$hasMode?$body['mode']:'edit';
            if(!in_array($mode,['edit','restore','reset'],true))throw new HttpError(400,'Mode de sauvegarde invalide.');
            $saved=$this->db->mutateWorkshop($wid,$revision,function($before)use($data,$mode,$wid){
                Intakes::assertMetadataPreserved($before,$data,$mode);Proposals::assertEditPreserved($before,$data,$mode);Domain::assertEditPreserved($before,$data,$mode);
                $next=$data;$next['revision']=$before['revision']+1;
                if($mode==='edit')$this->enqueue($before,$next,$wid);
                else $this->db->query("UPDATE rp_repair_notifications SET status='cancelled',claim_token='',lease_until=0,error=? WHERE workshop_id=? AND status='pending'",['L’atelier a été restauré ou réinitialisé.',$wid]);
                $ids=array_column($next['clients'],'id');
                $clause=$ids?' AND client_id NOT IN ('.implode(',',array_fill(0,count($ids),'?')).')':'';
                $this->db->query('UPDATE rp_client_accounts SET enabled=0,updated_at=? WHERE workshop_id=? AND enabled=1'.$clause,[$this->now(),$wid,...$ids]);
                $this->db->query('DELETE s FROM rp_client_sessions s JOIN rp_client_accounts a ON a.workshop_id=s.workshop_id AND a.client_id=s.client_id WHERE s.workshop_id=? AND a.enabled=0',[$wid]);
                return $next;
            },$this->guard($r,'admin'));
            return $this->response($saved);
        }
        if(preg_match('~^/api/admin/repairs/([^/]+)/(proposal|delivery)$~',$r->path,$m)){
            if($r->method!=='POST')throw new HttpError(405,'Méthode non autorisée.');
            $body=$this->body($r,48*1024);$input=$m[2]==='proposal'?Proposals::adminRequest((object)$body):Deliveries::adminRequest((object)$body);$id=Request::id($m[1],'Dossier');
            $saved=$this->db->mutateWorkshop($wid,$input['revision'],function($before)use($wid,$id,$input,$m){
                $next=$before;$changed=($m[2]==='proposal'?Proposals::class:Deliveries::class)::applyAdmin($next,$id,$input);if(!$changed)return $before;$next=Domain::validateStore($next);$this->enqueue($before,$next,$wid);return $next;
            },$this->guard($r,'admin'));
            return $this->response($saved);
        }
        if(str_starts_with($r->path,'/api/admin/notifications'))return $this->notifications($r,$auth);
        throw new HttpError(404,'Route introuvable.');
    }
    private function throttle(string $key,int $max,int $windowMs,string $wid='root'):void
    {
        $seconds=$this->db->limit($wid,$key,$max,$windowMs,$this->now());
        if($seconds>0)throw new HttpError(429,'Trop de tentatives. Réessayez plus tard.',['Retry-After'=>(string)$seconds]);
    }
    private function lockedStore(string $wid):array
    {
        $row=$this->db->query('SELECT revision,data FROM rp_workshop WHERE workshop_id=? FOR UPDATE',[$wid])->fetch();
        if(!$row)throw new StoreNotFound();
        $store=json_decode($row['data'],true,128,JSON_THROW_ON_ERROR);
        if(!is_array($store)||($store['revision']??null)!==(int)$row['revision'])throw new \RuntimeException('Store inconsistent');
        return Domain::normalizeRepairStages($store);
    }
    private function register(Request $r):Response
    {
        $this->throttle('repair-signup-ip:'.Security::digest($r->ip),5,3600000);
        $this->throttle('repair-signup-global',30,3600000);
        $body=$this->body($r,48*1024);Request::exact($body,['customer','password','intake'],'L’inscription');
        $customer=Domain::record($body['customer']??null,['name','email','phone','address']);
        $details=['name'=>Domain::text($customer['name']??null,200,true),'email'=>Security::email(Domain::text($customer['email']??null,254,true)),'phone'=>Domain::text($customer['phone']??null,80,true),'address'=>Domain::text($customer['address']??null,1000),'notes'=>''];
        if($details['email']==='')throw new HttpError(400,'Adresse e-mail invalide.');
        Security::checkPassword($body['password']??null,Security::CLIENT_PASSWORD_MIN);$input=Intakes::validateInput($body['intake']??null);
        // A device dropped off at the shop needs no postal address.
        if($details['address']===''&&($input['handoff']??null)!=='shop')throw new HttpError(400,'L’adresse invalide.');
        $this->throttle('repair-signup-email:'.Security::digest($details['email']),3,3600000);
        $hash=$this->db->withHashLease('root',fn()=>Security::hashPassword($body['password'],Security::CLIENT_PASSWORD_MIN),$this->now());
        $value=Security::token();$csrf=Security::token();$expires=$this->now()+28800000;
        $result=$this->db->transaction(function()use($details,$input,$hash,$value,$csrf,$expires){
            $before=$this->lockedStore('root');
            $reserved=$this->db->query("SELECT 1 FROM rp_client_accounts WHERE workshop_id='root' AND email=? UNION ALL SELECT 1 FROM rp_admin WHERE email=? UNION ALL SELECT 1 FROM rp_saas_workshops WHERE email=? UNION ALL SELECT 1 FROM rp_staff_admins WHERE workshop_id='root' AND email=?",[$details['email'],$details['email'],$details['email'],$details['email']])->fetch();
            if($reserved)throw new HttpError(409,'Cette adresse possède déjà un accès. Connectez-vous avec votre compte existant.');
            $client=null;$repair=null;
            $after=$this->db->mutateWorkshop('root',$before['revision'],function($current)use($details,$input,$hash,$value,$csrf,$expires,&$client,&$repair){
                $next=$current;$client=Domain::createClient($next,$details);$repair=Intakes::createPublicRepair($next,$client['id'],$input)['repair'];$next=Domain::validateStore($next);
                $this->db->query('INSERT INTO rp_client_accounts(workshop_id,client_id,email,password_hash,enabled,created_at,updated_at) VALUES(?,?,?,?,1,?,?)',['root',$client['id'],$details['email'],$hash,$this->now(),$this->now()]);
                $this->db->query('INSERT INTO rp_client_sessions(token_hash,workshop_id,client_id,csrf,expires_at,seen_at) VALUES(?,?,?,?,?,?)',[Security::digest($value),'root',$client['id'],$csrf,$expires,$this->now()]);
                $this->enqueue($current,$next,'root');return $next;
            });
            $session=$this->accounts->userView(['email'=>$details['email'],'client_id'=>$client['id'],'csrf'=>$csrf,'expires_at'=>$expires,'workshop_id'=>'root','client'=>$client,'store'=>$after],'client');
            return ['session'=>$session,'repairId'=>$repair['id'],'repairCode'=>$repair['code']];
        });
        $response=$this->response($result,201);$response->headers['Set-Cookie']=$this->accounts->cookie('client',$value,28800);return $response;
    }
    private function client(Request $r,array $auth):Response
    {
        $wid=$auth['workshop_id'];$clientId=$auth['client_id'];
        if($r->path==='/api/client/repair-intake/session'&&$r->method==='GET'){
            if($wid!=='root')throw new HttpError(401,'Connexion au compte client RépaRapid requise.');
            return $this->response($this->accounts->userView($auth,'client'));
        }
        if($r->path==='/api/client/portal'&&$r->method==='GET')return $this->response(Intakes::clientPortal($this->store($wid),$clientId));
        if($r->path==='/api/client/portal'&&$r->method==='POST'){
            if($this->body($r,1024)!==[])throw new HttpError(400,'La source du document n’accepte aucun champ.');
            $fresh=$this->accounts->session($r,'client',false);$this->accounts->csrf($r,$fresh);
            return $this->response(Intakes::clientPortal($this->store($wid),$clientId));
        }
        if(preg_match('~^/api/client/repair-intake/([^/]+)/sheet$~',$r->path,$m)&&$r->method==='GET'){
            if($wid!=='root')throw new HttpError(404,'Route introuvable.');
            return $this->response(Intakes::sheet($this->store($wid),$clientId,Request::id($m[1],'Fiche de réparation')));
        }
        if($r->path==='/api/client/repair-intake'&&$r->method==='POST'){
            if($wid!=='root')throw new HttpError(404,'Route introuvable.');
            $this->throttle('repair-intake-client:'.Security::digest($clientId),10,3600000);
            $body=$this->body($r,48*1024);Request::exact($body,['intake']);$input=Intakes::validateInput($body['intake']??null);$repair=null;
            $this->db->transaction(function()use($r,$wid,$clientId,$input,&$repair){
                $before=$this->lockedStore($wid);
                $this->db->mutateWorkshop($wid,$before['revision'],function($current)use($wid,$clientId,$input,&$repair){$next=$current;$repair=Intakes::createPublicRepair($next,$clientId,$input)['repair'];if(count($next['repairs'])===count($current['repairs']))return $current;$next=Domain::validateStore($next);$this->enqueue($current,$next,$wid);return $next;},$this->guard($r,'client'));
            });
            return $this->response(['repairId'=>$repair['id'],'repairCode'=>$repair['code']]);
        }
        if(preg_match('~^/api/client/repairs/([^/]+)/(proposal|delivery)$~',$r->path,$m)){
            if($r->method!=='POST')throw new HttpError(405,'Méthode non autorisée.');
            $body=$this->body($r,$m[2]==='delivery'?8192:1024);$input=$m[2]==='proposal'?Proposals::clientRequest((object)$body,$wid==='root'):Deliveries::clientRequest((object)$body);$id=Request::id($m[1],'Dossier');
            $after=$this->db->transaction(function()use($r,$wid,$clientId,$input,$id,$m,$auth){
                $before=$this->lockedStore($wid);
                return $this->db->mutateWorkshop($wid,$before['revision'],function($current)use($wid,$clientId,$input,$id,$m,$auth){
                    $next=$current;
                    if($m[2]==='proposal')$changed=Proposals::applyClient($next,$clientId,$id,$input,$wid==='root',$auth['email']);
                    else $changed=Deliveries::applyClient($next,$clientId,$id,$input);
                    if(!$changed)return $current;
                    $next=Domain::validateStore($next);$this->enqueue($current,$next,$wid);return $next;
                },$this->guard($r,'client'));
            });
            return $this->response(Intakes::clientPortal($after,$clientId));
        }
        if(preg_match('~^/api/client/repairs/([^/]+)/parts/([^/]+)/available$~',$r->path,$m)){
            if($r->method!=='POST')throw new HttpError(405,'Méthode non autorisée.');
            if($this->body($r,1024)!==[])throw new HttpError(400,'La disponibilité n’accepte aucun champ.');
            $id=Request::id($m[1],'Dossier');$partId=Request::id($m[2],'Pièce');
            $after=$this->db->transaction(function()use($r,$wid,$clientId,$id,$partId){$before=$this->lockedStore($wid);return $this->db->mutateWorkshop($wid,$before['revision'],function($current)use($clientId,$id,$partId){$next=$current;Domain::markClientPartAvailable($next,$clientId,$id,$partId);return $next;},$this->guard($r,'client'));});
            return $this->response(Intakes::clientPortal($after,$clientId));
        }
        throw new HttpError(404,'Route introuvable.');
    }
    private function notifications(Request $r,array $auth):Response
    {
        $wid=$auth['workshop_id'];$service=$this->mail($wid);$view=fn()=>$this->mailView($this->store($wid),$wid);
        if($r->path==='/api/admin/notifications/preview'&&$r->method==='GET'){
            $seen=[];
            foreach(explode('&',parse_url($r->target,PHP_URL_QUERY)??'') as $pair){if($pair==='')continue;$key=urldecode(explode('=',$pair,2)[0]);if(isset($seen[$key]))throw new HttpError(400,'Paramètre d’aperçu répété.');$seen[$key]=true;}
            return $this->response(notificationPreview($r->query));
        }
        if($r->path==='/api/admin/notifications'&&$r->method==='GET'){
            $id=$r->query['clientId']??null;if($id!==null&&(!is_string($id)||!preg_match('/\A[A-Za-z0-9_-]{1,120}\z/',$id)))throw new HttpError(400,'Client invalide.');
            return $this->response($service->status($id,$view));
        }
        if($r->path==='/api/admin/notifications'&&$r->method==='PUT'){
            $body=$this->body($r,16*1024);$value=$service->updatePreferences($body,$this->guard($r,'admin'),$view);$this->pendingWorkshops[$wid]=true;return $this->response($value);
        }
        if($r->path==='/api/admin/notifications/retry'&&$r->method==='POST'){$result=$service->retry($this->body($r),$this->guard($r,'admin'));$this->pendingWorkshops[$wid]=true;return $this->response($result);}
        throw new HttpError(405,'Méthode non autorisée.');
    }
}
