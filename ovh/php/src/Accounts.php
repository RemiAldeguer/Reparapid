<?php
declare(strict_types=1);
namespace Reparapid\Ovh;

/** Authentication boundaries. Only digests are persisted, with independent client/admin audiences. */
final class Accounts {
    private const HOUR=3600000;
    private readonly \Closure $clock;
    private readonly string $origin;
    private readonly bool $secure;
    private readonly int $sessionMs;
    private readonly int $idleMs;
    public function __construct(private readonly Database $db,array $config,?callable $clock=null) {
        $origin=$config['origin']??null;$production=$config['production']??true;
        if(!is_string($origin)||!is_bool($production)||preg_match('/[\x00-\x20\x7f]/',$origin))throw new \InvalidArgumentException('Origine de publication invalide.');
        $url=parse_url($origin);if(!$url||!isset($url['scheme'],$url['host'])||!in_array($url['scheme'],['http','https'],true)||isset($url['user'],$url['pass'])||isset($url['user'])||isset($url['pass'])||isset($url['path'])||isset($url['query'])||isset($url['fragment']))throw new \InvalidArgumentException('APP_ORIGIN doit être une origine sans chemin.');
        $normalized=$url['scheme'].'://'.strtolower($url['host']);$port=$url['port']??null;if($port!==null&&!(($url['scheme']==='https'&&$port===443)||($url['scheme']==='http'&&$port===80)))$normalized.=':'.$port;
        if($normalized!==$origin)throw new \InvalidArgumentException('APP_ORIGIN doit être une origine canonique.');
        $this->secure=$url['scheme']==='https';if(!$this->secure&&($production||!in_array($url['host'],['localhost','127.0.0.1','[::1]'],true)))throw new \InvalidArgumentException('HTTPS est obligatoire hors développement local.');
        $this->origin=$origin;$this->clock=$clock===null?static fn()=>(int)floor(microtime(true)*1000):\Closure::fromCallable($clock);
        $session=$config['sessionMs']??8*self::HOUR;$idle=$config['idleMs']??self::HOUR/2;
        if(!is_int($session)||!is_int($idle)||$session<1000||$session>8*self::HOUR||$idle<1000||$idle>self::HOUR/2)throw new \InvalidArgumentException('Durées de session invalides.');
        $this->sessionMs=$session;$this->idleMs=$idle;
    }
    private function now(): int {$n=($this->clock)();if(!is_int($n)||$n<0||$n>9007199225940991)throw new \RuntimeException('Horloge du serveur invalide.');return $n;}
    private function kind(string $kind): void {if(!in_array($kind,['admin','client'],true))throw new \LogicException('Type de session invalide.');}
    private function table(string $kind,string $source='principal'): string {$this->kind($kind);return $kind==='admin'?($source==='staff'?'rp_staff_sessions':'rp_sessions'):'rp_client_sessions';}
    private function source(array $row):string {return ($row['admin_source']??'principal')==='staff'?'staff':'principal';}
    private function actor(array $row):string {return $this->source($row)==='staff'?'staff:'.$row['staff_id']:'principal:1';}
    private function cookieName(string $kind): string {$this->kind($kind);return ($this->secure?'__Host-':'').'clinique_'.($kind==='client'?'client_':'').'session';}
    public function cookie(string $kind,string $value,int $seconds): string {
        if($value!==''&&!preg_match('/\A[A-Za-z0-9_-]{43}\z/',$value)||$seconds<0||$seconds>28800)throw new \LogicException('Cookie de session invalide.');
        return $this->cookieName($kind).'='.$value.'; Path=/; HttpOnly; SameSite=Strict; Max-Age='.$seconds.($this->secure?'; Secure':'');
    }
    private function json(Request $req,int $limit=4096): array {
        if(trim(explode(';',$req->headers['content-type']??'',2)[0])!=='application/json')throw new HttpError(415,'Le format JSON est requis.');
        if(isset($req->headers['content-encoding'])&&$req->headers['content-encoding']!=='identity')throw new HttpError(415,'Le contenu compressé n’est pas accepté.');return $req->json($limit);
    }
    private function throttle(string $key,int $max,int $window,int $at,string $workshopId='root'): void {
        $seconds=$this->db->limit($workshopId,$key,$max,$window,$at);if($seconds)throw new HttpError(429,'Trop de tentatives. Réessayez plus tard.',['Retry-After'=>(string)$seconds]);
    }
    private function withHash(callable $work,int $at): mixed {
        try{return $this->db->withHashLease('root',$work,$at);}catch(StorageError $e){throw new HttpError($e->status,$e->getMessage(),$e->status===429?['Retry-After'=>'1']:[]);}
    }
    private function tenantId(mixed $value): string {
        if(!is_string($value)||!preg_match('/\A[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\z/i',$value))throw new HttpError(401,'Connexion à cet atelier requise.');return strtolower($value);
    }
    private function lockWorkshop(string $wid): void {if($this->db->query('SELECT workshop_id FROM rp_workshop WHERE workshop_id=? FOR UPDATE',[$wid])->fetch()===false)throw new HttpError(401,'Atelier indisponible.');}
    private function index(string $wid,string $kind,string $hash,int $expires): void {if($wid!=='root')$this->db->query('INSERT INTO rp_saas_session_index(token_hash,workshop_id,kind,expires_at) VALUES(?,?,?,?)',[$hash,$wid,$kind,$expires]);}
    private function cleanIndex(string $wid,string $kind,int $at): void {
        $sql='SELECT token_hash FROM '.$this->table($kind).' WHERE workshop_id=?';$values=[$wid];if($kind==='admin'){$sql.=' UNION SELECT token_hash FROM rp_staff_sessions WHERE workshop_id=?';$values[]=$wid;}$this->db->query('DELETE FROM rp_saas_session_index WHERE workshop_id=? AND kind=? AND (expires_at<=? OR token_hash NOT IN ('.$sql.'))',[$wid,$kind,$at,...$values]);
    }
    private function createSession(string $wid,string $kind,string|int $owner,int $at,string $source='principal'): array {
        $table=$this->table($kind,$source);$ownerKey=$kind==='admin'?($source==='staff'?'staff_id':'admin_id'):'client_id';
        $this->db->query('DELETE FROM '.$table.' WHERE workshop_id=? AND (expires_at<=? OR seen_at<=?)',[$wid,$at,$at-$this->idleMs]);
        $keep=$this->db->query('SELECT token_hash FROM '.$table.' WHERE workshop_id=? AND '.$ownerKey.'=? ORDER BY seen_at DESC,token_hash DESC LIMIT 9 FOR UPDATE',[$wid,$owner])->fetchAll(\PDO::FETCH_COLUMN);
        $sql='DELETE FROM '.$table.' WHERE workshop_id=? AND '.$ownerKey.'=?';$params=[$wid,$owner];if($keep){$sql.=' AND token_hash NOT IN ('.implode(',',array_fill(0,count($keep),'?')).')';$params=[...$params,...$keep];}$this->db->query($sql,$params);
        $token=Security::token();$csrf=Security::token();$hash=Security::digest($token);$expires=$at+$this->sessionMs;
        $this->db->query('INSERT INTO '.$table.'(token_hash,workshop_id,'.$ownerKey.',csrf,expires_at,seen_at) VALUES(?,?,?,?,?,?)',[$hash,$wid,$owner,$csrf,$expires,$at]);$this->index($wid,$kind,$hash,$expires);$this->cleanIndex($wid,$kind,$at);
        return ['value'=>$token,'token_hash'=>$hash,'csrf'=>$csrf,'expires_at'=>$expires,'seen_at'=>$at,'workshop_id'=>$wid];
    }
    public function login(Request $req,string $kind): Response {
        $this->kind($kind);if($req->method!=='POST')throw new HttpError(405,'Méthode non autorisée.');$req->assertOrigin($this->origin);$at=$this->now();
        $prefix=$kind==='client'?'client-':'';$this->throttle($prefix.'ip:'.Security::digest($req->ip),30,self::HOUR/4,$at);$this->throttle($prefix.'global',60,60000,$at);
        $body=$this->json($req);Request::exact($body,$kind==='client'?['email','password','workshopId']:['email','password'],'La connexion');$address=Security::email($body['email']??null);$wid='root';$source='principal';
        if($kind==='admin'){
            $primary=$this->db->query('SELECT * FROM rp_admin WHERE email=?',[$address])->fetch();$staff=$this->db->query('SELECT * FROM rp_staff_admins WHERE email=?',[$address])->fetch();
            $account=$primary!==false&&$staff===false?$primary:($staff!==false&&$primary===false?$staff:false);$source=$staff!==false?'staff':'principal';
            if($account!==false)$wid=Database::workshopId($account['workshop_id']);
            if($account===false&&$this->db->query("SELECT 1 FROM rp_admin WHERE workshop_id='root' AND id=1")->fetch()===false)throw new HttpError(503,'Le compte administrateur doit être initialisé sur le serveur.');
            $match=$account!==false&&($source==='principal'?$account['role']==='admin':(int)$account['enabled']===1);
            if($wid!=='root'&&$this->db->query('SELECT id FROM rp_saas_workshops WHERE id=?',[$wid])->fetch()===false)$match=false;
        }else{
            if(isset($body['workshopId'])){try{$wid=$this->tenantId($body['workshopId']);}catch(HttpError){throw new HttpError(401,'Identifiants incorrects.');}if($this->db->query('SELECT id FROM rp_saas_workshops WHERE id=?',[$wid])->fetch()===false)throw new HttpError(401,'Identifiants incorrects.');}
            $account=$this->db->query('SELECT * FROM rp_client_accounts WHERE workshop_id=? AND email=? AND enabled=1',[$wid,$address])->fetch();$match=$account!==false;
        }
        $emailKey=$prefix.'email:'.Security::digest($address?:'invalid');$this->throttle($emailKey,5,self::HOUR/4,$at,$wid);
        $valid=$this->withHash(fn()=>Security::verifyPassword($body['password']??null,$match?$account['password_hash']:null),$at);$issuedAt=$this->now();if(!$valid||!$match)throw new HttpError(401,'Identifiants incorrects.');
        $result=$this->db->transaction(function()use($wid,$kind,$source,$account,$address,$emailKey,$issuedAt){
            $this->lockWorkshop($wid);$client=null;
            if($kind==='admin')$fresh=$source==='staff'?$this->db->query('SELECT * FROM rp_staff_admins WHERE workshop_id=? AND id=? AND enabled=1 FOR UPDATE',[$wid,$account['id']])->fetch():$this->db->query('SELECT * FROM rp_admin WHERE workshop_id=? AND id=1 FOR UPDATE',[$wid])->fetch();
            else{$fresh=$this->db->query('SELECT * FROM rp_client_accounts WHERE workshop_id=? AND client_id=? AND enabled=1 FOR UPDATE',[$wid,$account['client_id']])->fetch();$store=$this->db->readWorkshop($wid);$client=$store?Domain::find($store['clients']??[],$account['client_id']):null;}
            if($fresh===false||!Security::equal($fresh['password_hash'],$account['password_hash'])||$fresh['email']!==$address||($kind==='admin'&&$source==='principal'&&$fresh['role']!=='admin')||($kind==='client'&&!$client))throw new HttpError(401,'Identifiants incorrects.');
            $this->db->clearLimit($wid,$emailKey);$session=$this->createSession($wid,$kind,$kind==='admin'?($source==='staff'?$fresh['id']:1):$fresh['client_id'],$issuedAt,$source);
            return [...$fresh,...$session,...($kind==='admin'?['admin_source'=>$source,...($source==='staff'?['staff_id'=>$fresh['id']]:['admin_id'=>1])]:[]),...($client?['client'=>$client]:[])];
        });
        $r=Response::json(200,$this->userView($result,$kind),$this->secure);$r->headers['Set-Cookie']=$this->cookie($kind,$result['value'],intdiv($this->sessionMs,1000));return $r;
    }
    /** Validates the address and the limits; the account is only looked up after the response. */
    public function forgotPassword(Request $req): string {
        $req->assertOrigin($this->origin);$at=$this->now();
        $this->throttle('client-reset-ip:'.Security::digest($req->ip),10,self::HOUR,$at);$this->throttle('client-reset-global',60,self::HOUR,$at);
        $body=$this->json($req);Request::exact($body,['email'],'La demande');$address=Security::email($body['email']??null);if($address==='')throw new HttpError(400,'Adresse e-mail invalide.');
        $this->throttle('client-reset-email:'.Security::digest($address),3,self::HOUR,$at);return $address;
    }
    public function resettableAccount(string $address): ?array {return $this->db->query("SELECT * FROM rp_client_accounts WHERE workshop_id='root' AND email=? AND enabled=1",[$address])->fetch()?:null;}
    public function resetPassword(Request $req,#[\SensitiveParameter] string $secret): Response {
        $req->assertOrigin($this->origin);$at=$this->now();$this->throttle('client-reset-confirm-ip:'.Security::digest($req->ip),20,self::HOUR,$at);
        $body=$this->json($req);Request::exact($body,['token','password'],'La demande');$link=PasswordReset::read($body['token']??null,$at);
        try{Security::checkPassword($body['password']??null,Security::CLIENT_PASSWORD_MIN);}catch(\InvalidArgumentException $e){throw new HttpError(400,$e->getMessage());}
        $sql="SELECT * FROM rp_client_accounts WHERE workshop_id='root' AND client_id=?";
        if($secret===''||!PasswordReset::matches($secret,$link,$this->db->query($sql,[$link['clientId']])->fetch()?:null))throw PasswordReset::invalid();
        $encoded=$this->withHash(fn()=>Security::hashPassword($body['password'],Security::CLIENT_PASSWORD_MIN),$at);
        $this->db->transaction(function()use($secret,$link,$sql,$encoded){
            $this->lockWorkshop('root');$account=$this->db->query($sql.' FOR UPDATE',[$link['clientId']])->fetch()?:null;
            if(!PasswordReset::matches($secret,$link,$account))throw PasswordReset::invalid();$changedAt=$this->now();
            $this->db->query("UPDATE rp_client_accounts SET password_hash=?,updated_at=? WHERE workshop_id='root' AND client_id=?",[$encoded,$changedAt,$account['client_id']]);
            $this->revokeClient('root',$account['client_id'],$changedAt);$this->db->clearLimit('root','client-email:'.Security::digest($account['email']));
        });
        return Response::json(200,['ok'=>true],$this->secure);
    }
    public function session(Request $req,string $kind,bool $touch=true,bool $lock=false): array {
        $this->kind($kind);$req->assertOrigin($this->origin);if($lock&&!$this->db->pdo()->inTransaction())throw new \LogicException('La garde verrouillée exige une transaction.');
        $value=$req->cookie($this->cookieName($kind));if($value===null)throw new HttpError(401,$kind==='client'?'Connexion client requise.':'Connexion administrateur requise.');$hash=Security::digest($value);$at=$this->now();
        if($kind==='admin'){
            $suffix=$lock?' FOR UPDATE':'';
            $primary=$this->db->query('SELECT s.*,a.email,a.role FROM rp_sessions s JOIN rp_admin a ON a.workshop_id=s.workshop_id AND a.id=s.admin_id WHERE s.token_hash=?'.$suffix,[$hash])->fetch();
            $staff=$this->db->query("SELECT s.*,a.email,a.name,a.enabled,'admin' AS role FROM rp_staff_sessions s JOIN rp_staff_admins a ON a.workshop_id=s.workshop_id AND a.id=s.staff_id WHERE s.token_hash=?".$suffix,[$hash])->fetch();
            $row=$primary!==false&&$staff===false?[...$primary,'admin_source'=>'principal']:($staff!==false&&$primary===false?[...$staff,'admin_source'=>'staff']:false);
        }else{$sql='SELECT s.*,a.email,a.enabled FROM rp_client_sessions s JOIN rp_client_accounts a ON a.workshop_id=s.workshop_id AND a.client_id=s.client_id WHERE s.token_hash=?'.($lock?' FOR UPDATE':'');$row=$this->db->query($sql,[$hash])->fetch();}
        $client=null;$store=null;
        if($row!==false&&$kind==='client'){$store=$this->db->readWorkshop($row['workshop_id']);$store=$store?Domain::normalizeRepairStages($store):null;$client=$store?Domain::find($store['clients']??[],$row['client_id']):null;}
        if($row===false||(int)$row['expires_at']<=$at||(int)$row['seen_at']+$this->idleMs<=$at||($kind==='client'&&((int)$row['enabled']!==1||!$client))||($kind==='admin'&&$this->source($row)==='staff'&&(int)$row['enabled']!==1)){
            foreach($kind==='admin'?['rp_sessions','rp_staff_sessions']:['rp_client_sessions'] as $table)$this->db->query('DELETE FROM '.$table.' WHERE token_hash=?',[$hash]);
            $this->db->query('DELETE FROM rp_saas_session_index WHERE token_hash=? AND kind=?',[$hash,$kind]);throw new HttpError(401,$kind==='client'?'Votre accès client a expiré ou a été désactivé.':'Votre session a expiré. Reconnectez-vous.');
        }
        if($kind==='admin'&&$row['role']!=='admin')throw new HttpError(403,'Accès administrateur requis.');
        if($kind==='client'&&isset($req->headers['x-workshop-id'])&&$req->headers['x-workshop-id']!==''){$declared=$this->tenantId($req->headers['x-workshop-id']);if($declared!==$row['workshop_id'])throw new HttpError(401,'Connexion à cet atelier requise.');}
        if($touch){$table=$this->table($kind,$this->source($row));$this->db->query('UPDATE '.$table.' SET seen_at=? WHERE token_hash=? AND workshop_id=?',[$at,$hash,$row['workshop_id']]);$row['seen_at']=$at;}
        return [...$row,...($kind==='client'?['client'=>$client,'store'=>$store]:[])];
    }
    public function userView(array $row,string $kind): array {
        $this->kind($kind);if($kind==='client')$user=['email'=>$row['email'],'role'=>'client','clientId'=>$row['client_id'],'name'=>$row['client']['name']??''];
        else {$principal=$this->source($row)==='principal';$user=['email'=>$row['email'],'role'=>$principal&&$row['workshop_id']==='root'?'super_admin':'admin','workshopId'=>$row['workshop_id']==='root'?null:$row['workshop_id'],'canManageAdmins'=>$principal];}
        return ['user'=>$user,'csrfToken'=>$row['csrf'],'expiresAt'=>(int)$row['expires_at']];
    }
    public function csrf(Request $req,array $row): void {if(!Security::equal($req->headers['x-csrf-token']??null,$row['csrf']??null))throw new HttpError(403,'Jeton de protection invalide. Rechargez la page.');}
    private function fresh(Request $req,array $row,string $kind): array {$fresh=$this->session($req,$kind,false,true);if($fresh['token_hash']!==$row['token_hash']||$fresh['workshop_id']!==$row['workshop_id']||($kind==='admin'&&($this->source($fresh)!==$this->source($row)||$this->actor($fresh)!==$this->actor($row))))throw new HttpError(401,'La session a changé.');$this->csrf($req,$fresh);return $fresh;}
    public function logout(Request $req,array $row,string $kind): Response {
        $req->assertOrigin($this->origin);$this->csrf($req,$row);$this->db->transaction(function()use($req,$row,$kind){$this->lockWorkshop($row['workshop_id']);$fresh=$this->fresh($req,$row,$kind);$this->db->query('DELETE FROM '.$this->table($kind,$this->source($fresh)).' WHERE workshop_id=? AND token_hash=?',[$fresh['workshop_id'],$fresh['token_hash']]);$this->db->query('DELETE FROM rp_saas_session_index WHERE workshop_id=? AND token_hash=? AND kind=?',[$fresh['workshop_id'],$fresh['token_hash'],$kind]);});$r=Response::json(200,['ok'=>true],$this->secure);$r->headers['Set-Cookie']=$this->cookie($kind,'',0);return $r;
    }
    public function changePassword(Request $req,array $row,string $kind): Response {
        if($kind!=='admin')throw new HttpError(404,'Route introuvable.');$req->assertOrigin($this->origin);$this->csrf($req,$row);$at=$this->now();$this->throttle('password:'.$this->actor($row),5,self::HOUR/4,$at,$row['workshop_id']);
        $body=$this->json($req);Request::exact($body,['currentPassword','newPassword'],'Le changement de mot de passe');Security::checkPassword($body['newPassword']??null);
        $staff=$this->source($row)==='staff';$table=$staff?'rp_staff_admins':'rp_admin';$id=$staff?$row['staff_id']:1;
        $admin=$this->db->query('SELECT password_hash FROM '.$table.' WHERE workshop_id=? AND id=?',[$row['workshop_id'],$id])->fetch();if($admin===false)throw new HttpError(401,'Compte indisponible.');
        $encoded=$this->withHash(function()use($body,$admin){if(!Security::verifyPassword($body['currentPassword']??null,$admin['password_hash']))throw new HttpError(400,'Mot de passe actuel incorrect.');return Security::hashPassword($body['newPassword']);},$at);
        $this->db->transaction(function()use($req,$row,$admin,$encoded,$staff,$table,$id){$this->lockWorkshop($row['workshop_id']);$fresh=$this->fresh($req,$row,'admin');$changed=$this->db->query('UPDATE '.$table.' SET password_hash=?'.($staff?',updated_at=?':'').' WHERE workshop_id=? AND id=? AND password_hash=?',[$encoded,...($staff?[$this->now()]:[]),$fresh['workshop_id'],$id,$admin['password_hash']])->rowCount();if($changed!==1)throw new HttpError(409,'Le compte a changé. Reconnectez-vous.');
            if($staff)$this->revokeStaff($fresh['workshop_id'],$id);else{$this->db->query('DELETE FROM rp_sessions WHERE workshop_id=?',[$fresh['workshop_id']]);$this->cleanIndex($fresh['workshop_id'],'admin',$this->now());}
        });$r=Response::json(200,['ok'=>true],$this->secure);$r->headers['Set-Cookie']=$this->cookie('admin','',0);return $r;
    }
    private function staffEmailReserved(string $address,string $wid):bool {return $this->db->query('SELECT 1 FROM rp_staff_admins WHERE workshop_id=? AND email=?',[$wid,$address])->fetch()!==false;}
    private function principal(Request $req,array $row,bool $lock=false):array {
        $fresh=$this->session($req,'admin',false,$lock);
        if($fresh['token_hash']!==$row['token_hash']||$fresh['workshop_id']!==$row['workshop_id'])throw new HttpError(401,'La session a changé.');
        if($this->source($fresh)!=='principal'||(int)($fresh['admin_id']??0)!==1)throw new HttpError(403,'Seul le compte principal peut gérer les administrateurs.');
        if($req->mutation())$this->csrf($req,$fresh);return $fresh;
    }
    private function staffName(mixed $raw):string {
        if(!is_string($raw)||preg_match('//u',$raw)!==1)throw new HttpError(400,'Nom invalide.');$name=Domain::trim($raw);
        if($name===''||Domain::length($name)>80||preg_match('/[\x00-\x1f\x7f-\x{009f}]/u',$name))throw new HttpError(400,'Le nom doit contenir de 1 à 80 caractères, sans caractère de contrôle.');return $name;
    }
    private function staffView(array $row):array {return ['id'=>$row['id'],'name'=>$row['name'],'email'=>$row['email'],'enabled'=>(int)$row['enabled']===1,'isPrincipal'=>false,'createdAt'=>(int)$row['created_at'],'updatedAt'=>(int)$row['updated_at']];}
    private function revokeStaff(string $wid,string $id):void {
        $this->db->query("DELETE FROM rp_saas_session_index WHERE workshop_id=? AND kind='admin' AND token_hash IN (SELECT token_hash FROM rp_staff_sessions WHERE workshop_id=? AND staff_id=?)",[$wid,$wid,$id]);
        $this->db->query('DELETE FROM rp_staff_sessions WHERE workshop_id=? AND staff_id=?',[$wid,$id]);$this->cleanIndex($wid,'admin',$this->now());
    }
    public function administrators(Request $req,array $auth,?string $id=null,bool $password=false):Response {
        $current=$this->principal($req,$auth);$wid=$current['workshop_id'];
        if($id!==null){if(!preg_match('/\A[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\z/i',$id))throw new HttpError(404,'Administrateur introuvable.');$id=strtolower($id);}
        if($id===null&&$req->method==='GET'){
            $primary=['id'=>'principal','name'=>'Compte principal','email'=>$current['email'],'enabled'=>true,'isPrincipal'=>true,'createdAt'=>null,'updatedAt'=>null];
            $staff=$this->db->query('SELECT id,name,email,enabled,created_at,updated_at FROM rp_staff_admins WHERE workshop_id=? ORDER BY created_at,id',[$wid])->fetchAll();
            return Response::json(200,['administrators'=>[$primary,...array_map(fn($r)=>$this->staffView($r),$staff)],'limit'=>20],$this->secure);
        }
        $create=$id===null;if(($create||$password)&&$req->method!=='POST'||!$create&&!$password&&$req->method!=='PUT')throw new HttpError(405,'Méthode non autorisée.');
        $body=$this->json($req);Request::exact($body,$create?['name','email','password','currentPassword']:($password?['newPassword','currentPassword']:['enabled','currentPassword']),'La gestion des administrateurs');
        $name=$address=$encoded=null;$enabled=null;
        if($create){$name=$this->staffName($body['name']??null);$address=Security::email($body['email']??null);if(!$address)throw new HttpError(400,'Adresse e-mail invalide.');Security::checkPassword($body['password']??null);}
        elseif($password)Security::checkPassword($body['newPassword']??null);else{if(!is_bool($body['enabled']??null))throw new HttpError(400,'État du compte invalide.');$enabled=$body['enabled'];}
        if(!$create&&$this->db->query('SELECT id FROM rp_staff_admins WHERE workshop_id=? AND id=?',[$wid,$id])->fetch()===false)throw new HttpError(404,'Administrateur introuvable.');
        $at=$this->now();$limit='administrators:'.$this->actor($current);$this->throttle($limit,5,self::HOUR/4,$at,$wid);
        $primary=$this->db->query('SELECT password_hash FROM rp_admin WHERE workshop_id=? AND id=1',[$wid])->fetch();if($primary===false)throw new HttpError(401,'Compte principal indisponible.');
        $encoded=$this->withHash(function()use($body,$primary,$create,$password){if(!Security::verifyPassword($body['currentPassword']??null,$primary['password_hash']))throw new HttpError(400,'Mot de passe actuel incorrect.');return $create||$password?Security::hashPassword($body[$create?'password':'newPassword']):null;},$at);
        $changedAt=$this->now();$result=$this->db->transaction(function()use($req,$auth,$wid,$id,$create,$password,$name,$address,$enabled,$encoded,$primary,$limit,$changedAt){
            $this->lockWorkshop($wid);$this->principal($req,$auth,true);$fresh=$this->db->query('SELECT password_hash FROM rp_admin WHERE workshop_id=? AND id=1 FOR UPDATE',[$wid])->fetch();if($fresh===false||!Security::equal($primary['password_hash'],$fresh['password_hash']))throw new HttpError(401,'Le compte principal a changé. Reconnectez-vous.');
            if($create){
                if((int)$this->db->query('SELECT COUNT(*) FROM rp_staff_admins WHERE workshop_id=?',[$wid])->fetchColumn()>=20)throw new HttpError(409,'La limite de 20 administrateurs supplémentaires est atteinte.');
                $reserved=$this->db->query('SELECT 1 FROM rp_admin WHERE email=? UNION ALL SELECT 1 FROM rp_saas_workshops WHERE email=? UNION ALL SELECT 1 FROM rp_staff_admins WHERE email=? UNION ALL SELECT 1 FROM rp_client_accounts WHERE workshop_id=? AND email=?',[$address,$address,$address,$wid,$address])->fetch();if($reserved!==false)throw new HttpError(409,'Cette adresse possède déjà un accès.');
                $target=Domain::uuid();$this->db->query('INSERT INTO rp_staff_admins(id,workshop_id,name,email,password_hash,enabled,created_at,updated_at) VALUES(?,?,?,?,?,1,?,?)',[$target,$wid,$name,$address,$encoded,$changedAt,$changedAt]);
            }else{
                $target=$id;if($this->db->query('SELECT id FROM rp_staff_admins WHERE workshop_id=? AND id=? FOR UPDATE',[$wid,$target])->fetch()===false)throw new HttpError(404,'Administrateur introuvable.');
                if($password)$this->db->query('UPDATE rp_staff_admins SET password_hash=?,updated_at=? WHERE workshop_id=? AND id=?',[$encoded,$changedAt,$wid,$target]);
                else $this->db->query('UPDATE rp_staff_admins SET enabled=?,updated_at=? WHERE workshop_id=? AND id=?',[$enabled?1:0,$changedAt,$wid,$target]);
                if($password||!$enabled)$this->revokeStaff($wid,$target);
            }
            $this->db->clearLimit($wid,$limit);return $password?['ok'=>true]:['administrator'=>$this->staffView($this->db->query('SELECT * FROM rp_staff_admins WHERE workshop_id=? AND id=?',[$wid,$target])->fetch())];
        });return Response::json($create?201:200,$result,$this->secure);
    }
    private function accessView(array|false $row): ?array {return $row===false?null:['email'=>$row['email'],'enabled'=>(int)$row['enabled']===1,'createdAt'=>(int)$row['created_at'],'updatedAt'=>(int)$row['updated_at']];}
    private function revokeClient(string $wid,string $clientId,int $at): void {$this->db->query('DELETE FROM rp_saas_session_index WHERE workshop_id=? AND kind=? AND token_hash IN (SELECT token_hash FROM rp_client_sessions WHERE workshop_id=? AND client_id=?)',[$wid,'client',$wid,$clientId]);$this->db->query('DELETE FROM rp_client_sessions WHERE workshop_id=? AND client_id=?',[$wid,$clientId]);$this->cleanIndex($wid,'client',$at);}
    public function clientAccess(Request $req,array $adminRow,string $clientId): Response {
        $req->assertOrigin($this->origin);Domain::id($clientId);$wid=$adminRow['workshop_id'];$current=$this->session($req,'admin',false);if($current['token_hash']!==$adminRow['token_hash']||$current['workshop_id']!==$wid)throw new HttpError(401,'La session a changé.');$store=$this->db->readWorkshop($wid);if(!$store||!Domain::find($store['clients']??[],$clientId))throw new HttpError(404,'Client introuvable.');
        if($req->method==='GET')return Response::json(200,['access'=>$this->accessView($this->db->query('SELECT * FROM rp_client_accounts WHERE workshop_id=? AND client_id=?',[$wid,$clientId])->fetch())],$this->secure);
        if(!in_array($req->method,['POST','DELETE'],true))throw new HttpError(405,'Méthode non autorisée.');$this->csrf($req,$current);$at=$this->now();$address=$encoded=null;
        if($req->method==='POST'){$this->throttle('client-access:'.$this->actor($current),30,self::HOUR/4,$at,$wid);$body=$this->json($req);Request::exact($body,['email','password'],'L’accès client');$address=Security::email($body['email']??null);if(!$address)throw new HttpError(400,'Adresse e-mail invalide.');$admin=$this->db->query('SELECT email FROM rp_admin WHERE workshop_id=? AND id=1',[$wid])->fetch();if(($admin!==false&&$address===$admin['email'])||$this->staffEmailReserved($address,$wid))throw new HttpError(400,'L’adresse administrateur ne peut pas servir d’accès client.');try{Security::checkPassword($body['password']??null,Security::CLIENT_PASSWORD_MIN);}catch(\InvalidArgumentException $e){throw new HttpError(400,$e->getMessage());}$encoded=$this->withHash(fn()=>Security::hashPassword($body['password'],Security::CLIENT_PASSWORD_MIN),$at);}
        $changedAt=$this->now();$result=$this->db->transaction(function()use($req,$adminRow,$clientId,$wid,$address,$encoded,$changedAt){
            $this->lockWorkshop($wid);$this->fresh($req,$adminRow,'admin');$store=$this->db->readWorkshop($wid);if(!$store||!Domain::find($store['clients']??[],$clientId))throw new HttpError(404,'Client introuvable.');
            if($req->method==='DELETE')$this->db->query('UPDATE rp_client_accounts SET enabled=0,updated_at=? WHERE workshop_id=? AND client_id=?',[$changedAt,$wid,$clientId]);
            else {$admin=$this->db->query('SELECT email FROM rp_admin WHERE workshop_id=? AND id=1 FOR UPDATE',[$wid])->fetch();if(($admin!==false&&$address===$admin['email'])||$this->staffEmailReserved($address,$wid))throw new HttpError(400,'Adresse administrateur réservée.');$duplicate=$this->db->query('SELECT client_id FROM rp_client_accounts WHERE workshop_id=? AND email=? AND client_id<>? FOR UPDATE',[$wid,$address,$clientId])->fetch();if($duplicate!==false)throw new HttpError(409,'Cette adresse possède déjà un accès client.');$old=$this->db->query('SELECT client_id FROM rp_client_accounts WHERE workshop_id=? AND client_id=? FOR UPDATE',[$wid,$clientId])->fetch();try{if($old===false)$this->db->query('INSERT INTO rp_client_accounts(workshop_id,client_id,email,password_hash,enabled,created_at,updated_at) VALUES(?,?,?,?,1,?,?)',[$wid,$clientId,$address,$encoded,$changedAt,$changedAt]);else $this->db->query('UPDATE rp_client_accounts SET email=?,password_hash=?,enabled=1,updated_at=? WHERE workshop_id=? AND client_id=?',[$address,$encoded,$changedAt,$wid,$clientId]);}catch(\PDOException $e){if(($e->errorInfo[1]??null)===1062)throw new HttpError(409,'Cette adresse possède déjà un accès client.');throw $e;}}
            $this->revokeClient($wid,$clientId,$changedAt);return $this->db->query('SELECT * FROM rp_client_accounts WHERE workshop_id=? AND client_id=?',[$wid,$clientId])->fetch();
        });return Response::json(200,['access'=>$this->accessView($result)],$this->secure);
    }
}
