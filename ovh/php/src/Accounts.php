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
    private function table(string $kind): string {$this->kind($kind);return $kind==='admin'?'rp_sessions':'rp_client_sessions';}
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
        $table=$this->table($kind);$this->db->query('DELETE FROM rp_saas_session_index WHERE workshop_id=? AND kind=? AND (expires_at<=? OR token_hash NOT IN (SELECT token_hash FROM '.$table.' WHERE workshop_id=?))',[$wid,$kind,$at,$wid]);
    }
    private function createSession(string $wid,string $kind,string|int $owner,int $at): array {
        $table=$this->table($kind);$ownerKey=$kind==='admin'?'admin_id':'client_id';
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
        $body=$this->json($req);Request::exact($body,$kind==='client'?['email','password','workshopId']:['email','password'],'La connexion');$address=Security::email($body['email']??null);$wid='root';
        if($kind==='admin'){$tenant=$this->db->query('SELECT id FROM rp_saas_workshops WHERE email=?',[$address])->fetch();if($tenant!==false)$wid=Database::workshopId($tenant['id']);}
        elseif(isset($body['workshopId'])){try{$wid=$this->tenantId($body['workshopId']);}catch(HttpError){throw new HttpError(401,'Identifiants incorrects.');}if($this->db->query('SELECT id FROM rp_saas_workshops WHERE id=?',[$wid])->fetch()===false)throw new HttpError(401,'Identifiants incorrects.');}
        $emailKey=$prefix.'email:'.Security::digest($address?:'invalid');$this->throttle($emailKey,5,self::HOUR/4,$at,$wid);
        if($kind==='admin'){$account=$this->db->query('SELECT * FROM rp_admin WHERE workshop_id=? AND id=1',[$wid])->fetch();if($account===false)throw new HttpError(503,'Le compte administrateur doit être initialisé sur le serveur.');$match=$address===$account['email'];}
        else {$account=$this->db->query('SELECT * FROM rp_client_accounts WHERE workshop_id=? AND email=? AND enabled=1',[$wid,$address])->fetch();$match=$account!==false;}
        $valid=$this->withHash(fn()=>Security::verifyPassword($body['password']??null,$match?$account['password_hash']:null),$at);$issuedAt=$this->now();if(!$valid||!$match)throw new HttpError(401,'Identifiants incorrects.');
        $result=$this->db->transaction(function()use($wid,$kind,$account,$address,$emailKey,$issuedAt){
            // Every auth writer takes workshop before account/session locks, matching Store mutations.
            $this->lockWorkshop($wid);$client=null;
            if($kind==='admin')$fresh=$this->db->query('SELECT * FROM rp_admin WHERE workshop_id=? AND id=1 FOR UPDATE',[$wid])->fetch();
            else {$fresh=$this->db->query('SELECT * FROM rp_client_accounts WHERE workshop_id=? AND client_id=? AND enabled=1 FOR UPDATE',[$wid,$account['client_id']])->fetch();$store=$this->db->readWorkshop($wid);$client=$store?Domain::find($store['clients']??[],$account['client_id']):null;}
            if($fresh===false||!Security::equal($fresh['password_hash'],$account['password_hash'])||$fresh['email']!==$address||($kind==='admin'&&$fresh['role']!=='admin')||($kind==='client'&&!$client))throw new HttpError(401,'Identifiants incorrects.');
            $this->db->clearLimit($wid,$emailKey);$session=$this->createSession($wid,$kind,$kind==='admin'?1:$fresh['client_id'],$issuedAt);return [...$fresh,...$session,...($client?['client'=>$client]:[])];
        });
        $r=Response::json(200,$this->userView($result,$kind),$this->secure);$r->headers['Set-Cookie']=$this->cookie($kind,$result['value'],intdiv($this->sessionMs,1000));return $r;
    }
    public function session(Request $req,string $kind,bool $touch=true,bool $lock=false): array {
        $this->kind($kind);$req->assertOrigin($this->origin);if($lock&&!$this->db->pdo()->inTransaction())throw new \LogicException('La garde verrouillée exige une transaction.');
        $value=$req->cookie($this->cookieName($kind));if($value===null)throw new HttpError(401,$kind==='client'?'Connexion client requise.':'Connexion administrateur requise.');$hash=Security::digest($value);$at=$this->now();
        $sql=$kind==='admin'?'SELECT s.*,a.email,a.role FROM rp_sessions s JOIN rp_admin a ON a.workshop_id=s.workshop_id AND a.id=s.admin_id WHERE s.token_hash=?':'SELECT s.*,a.email,a.enabled FROM rp_client_sessions s JOIN rp_client_accounts a ON a.workshop_id=s.workshop_id AND a.client_id=s.client_id WHERE s.token_hash=?';
        if($lock)$sql.=' FOR UPDATE';$row=$this->db->query($sql,[$hash])->fetch();$client=null;$store=null;
        if($row!==false&&$kind==='client'){$store=$this->db->readWorkshop($row['workshop_id']);$store=$store?Domain::normalizeRepairStages($store):null;$client=$store?Domain::find($store['clients']??[],$row['client_id']):null;}
        if($row===false||(int)$row['expires_at']<=$at||(int)$row['seen_at']+$this->idleMs<=$at||($kind==='client'&&((int)$row['enabled']!==1||!$client))){$table=$this->table($kind);$this->db->query('DELETE FROM '.$table.' WHERE token_hash=?',[$hash]);$this->db->query('DELETE FROM rp_saas_session_index WHERE token_hash=? AND kind=?',[$hash,$kind]);throw new HttpError(401,$kind==='client'?'Votre accès client a expiré ou a été désactivé.':'Votre session a expiré. Reconnectez-vous.');}
        if($kind==='admin'&&$row['role']!=='admin')throw new HttpError(403,'Accès administrateur requis.');
        if($kind==='client'&&isset($req->headers['x-workshop-id'])&&$req->headers['x-workshop-id']!==''){$declared=$this->tenantId($req->headers['x-workshop-id']);if($declared!==$row['workshop_id'])throw new HttpError(401,'Connexion à cet atelier requise.');}
        if($touch){$table=$this->table($kind);$this->db->query('UPDATE '.$table.' SET seen_at=? WHERE token_hash=? AND workshop_id=?',[$at,$hash,$row['workshop_id']]);$row['seen_at']=$at;}
        return [...$row,...($kind==='client'?['client'=>$client,'store'=>$store]:[])];
    }
    public function userView(array $row,string $kind): array {
        $this->kind($kind);if($kind==='client')$user=['email'=>$row['email'],'role'=>'client','clientId'=>$row['client_id'],'name'=>$row['client']['name']??''];
        else $user=['email'=>$row['email'],'role'=>$row['workshop_id']==='root'?'super_admin':'admin','workshopId'=>$row['workshop_id']==='root'?null:$row['workshop_id']];
        return ['user'=>$user,'csrfToken'=>$row['csrf'],'expiresAt'=>(int)$row['expires_at']];
    }
    public function csrf(Request $req,array $row): void {if(!Security::equal($req->headers['x-csrf-token']??null,$row['csrf']??null))throw new HttpError(403,'Jeton de protection invalide. Rechargez la page.');}
    private function fresh(Request $req,array $row,string $kind): array {$fresh=$this->session($req,$kind,false,true);if($fresh['token_hash']!==$row['token_hash']||$fresh['workshop_id']!==$row['workshop_id'])throw new HttpError(401,'La session a changé.');$this->csrf($req,$fresh);return $fresh;}
    public function logout(Request $req,array $row,string $kind): Response {
        $req->assertOrigin($this->origin);$this->csrf($req,$row);$this->db->transaction(function()use($req,$row,$kind){$this->lockWorkshop($row['workshop_id']);$fresh=$this->fresh($req,$row,$kind);$this->db->query('DELETE FROM '.$this->table($kind).' WHERE workshop_id=? AND token_hash=?',[$fresh['workshop_id'],$fresh['token_hash']]);$this->db->query('DELETE FROM rp_saas_session_index WHERE workshop_id=? AND token_hash=? AND kind=?',[$fresh['workshop_id'],$fresh['token_hash'],$kind]);});$r=Response::json(200,['ok'=>true],$this->secure);$r->headers['Set-Cookie']=$this->cookie($kind,'',0);return $r;
    }
    public function changePassword(Request $req,array $row,string $kind): Response {
        $this->kind($kind);if($kind!=='admin')throw new HttpError(404,'Route introuvable.');$req->assertOrigin($this->origin);$this->csrf($req,$row);$at=$this->now();$this->throttle('password:'.$row['admin_id'],5,self::HOUR/4,$at,$row['workshop_id']);$body=$this->json($req);Request::exact($body,['currentPassword','newPassword'],'Le changement de mot de passe');try{Security::checkPassword($body['newPassword']??null);}catch(\InvalidArgumentException $e){throw new HttpError(400,$e->getMessage());}
        $admin=$this->db->query('SELECT password_hash FROM rp_admin WHERE workshop_id=? AND id=1',[$row['workshop_id']])->fetch();if($admin===false)throw new HttpError(401,'Compte indisponible.');
        $encoded=$this->withHash(function()use($body,$admin){if(!Security::verifyPassword($body['currentPassword']??null,$admin['password_hash']))throw new HttpError(400,'Mot de passe actuel incorrect.');return Security::hashPassword($body['newPassword']);},$at);
        $this->db->transaction(function()use($req,$row,$admin,$encoded){$this->lockWorkshop($row['workshop_id']);$fresh=$this->fresh($req,$row,'admin');$changed=$this->db->query('UPDATE rp_admin SET password_hash=? WHERE workshop_id=? AND id=1 AND password_hash=?',[$encoded,$fresh['workshop_id'],$admin['password_hash']])->rowCount();if($changed!==1)throw new HttpError(409,'Le compte a changé. Reconnectez-vous.');$this->db->query('DELETE FROM rp_sessions WHERE workshop_id=?',[$fresh['workshop_id']]);$this->db->query('DELETE FROM rp_saas_session_index WHERE workshop_id=? AND kind=?',[$fresh['workshop_id'],'admin']);});
        $r=Response::json(200,['ok'=>true],$this->secure);$r->headers['Set-Cookie']=$this->cookie('admin','',0);return $r;
    }
    private function accessView(array|false $row): ?array {return $row===false?null:['email'=>$row['email'],'enabled'=>(int)$row['enabled']===1,'createdAt'=>(int)$row['created_at'],'updatedAt'=>(int)$row['updated_at']];}
    private function revokeClient(string $wid,string $clientId,int $at): void {$this->db->query('DELETE FROM rp_saas_session_index WHERE workshop_id=? AND kind=? AND token_hash IN (SELECT token_hash FROM rp_client_sessions WHERE workshop_id=? AND client_id=?)',[$wid,'client',$wid,$clientId]);$this->db->query('DELETE FROM rp_client_sessions WHERE workshop_id=? AND client_id=?',[$wid,$clientId]);$this->cleanIndex($wid,'client',$at);}
    public function clientAccess(Request $req,array $adminRow,string $clientId): Response {
        $req->assertOrigin($this->origin);Domain::id($clientId);$wid=$adminRow['workshop_id'];$current=$this->session($req,'admin',false);if($current['token_hash']!==$adminRow['token_hash']||$current['workshop_id']!==$wid)throw new HttpError(401,'La session a changé.');$store=$this->db->readWorkshop($wid);if(!$store||!Domain::find($store['clients']??[],$clientId))throw new HttpError(404,'Client introuvable.');
        if($req->method==='GET')return Response::json(200,['access'=>$this->accessView($this->db->query('SELECT * FROM rp_client_accounts WHERE workshop_id=? AND client_id=?',[$wid,$clientId])->fetch())],$this->secure);
        if(!in_array($req->method,['POST','DELETE'],true))throw new HttpError(405,'Méthode non autorisée.');$this->csrf($req,$current);$at=$this->now();$address=$encoded=null;
        if($req->method==='POST'){$this->throttle('client-access:'.$current['admin_id'],30,self::HOUR/4,$at,$wid);$body=$this->json($req);Request::exact($body,['email','password'],'L’accès client');$address=Security::email($body['email']??null);if(!$address)throw new HttpError(400,'Adresse e-mail invalide.');$admin=$this->db->query('SELECT email FROM rp_admin WHERE workshop_id=? AND id=1',[$wid])->fetch();if($admin!==false&&$address===$admin['email'])throw new HttpError(400,'L’adresse administrateur ne peut pas servir d’accès client.');try{Security::checkPassword($body['password']??null);}catch(\InvalidArgumentException $e){throw new HttpError(400,$e->getMessage());}$encoded=$this->withHash(fn()=>Security::hashPassword($body['password']),$at);}
        $changedAt=$this->now();$result=$this->db->transaction(function()use($req,$adminRow,$clientId,$wid,$address,$encoded,$changedAt){
            $this->lockWorkshop($wid);$this->fresh($req,$adminRow,'admin');$store=$this->db->readWorkshop($wid);if(!$store||!Domain::find($store['clients']??[],$clientId))throw new HttpError(404,'Client introuvable.');
            if($req->method==='DELETE')$this->db->query('UPDATE rp_client_accounts SET enabled=0,updated_at=? WHERE workshop_id=? AND client_id=?',[$changedAt,$wid,$clientId]);
            else {$admin=$this->db->query('SELECT email FROM rp_admin WHERE workshop_id=? AND id=1 FOR UPDATE',[$wid])->fetch();if($admin!==false&&$address===$admin['email'])throw new HttpError(400,'Adresse administrateur réservée.');$duplicate=$this->db->query('SELECT client_id FROM rp_client_accounts WHERE workshop_id=? AND email=? AND client_id<>? FOR UPDATE',[$wid,$address,$clientId])->fetch();if($duplicate!==false)throw new HttpError(409,'Cette adresse possède déjà un accès client.');$old=$this->db->query('SELECT client_id FROM rp_client_accounts WHERE workshop_id=? AND client_id=? FOR UPDATE',[$wid,$clientId])->fetch();try{if($old===false)$this->db->query('INSERT INTO rp_client_accounts(workshop_id,client_id,email,password_hash,enabled,created_at,updated_at) VALUES(?,?,?,?,1,?,?)',[$wid,$clientId,$address,$encoded,$changedAt,$changedAt]);else $this->db->query('UPDATE rp_client_accounts SET email=?,password_hash=?,enabled=1,updated_at=? WHERE workshop_id=? AND client_id=?',[$address,$encoded,$changedAt,$wid,$clientId]);}catch(\PDOException $e){if(($e->errorInfo[1]??null)===1062)throw new HttpError(409,'Cette adresse possède déjà un accès client.');throw $e;}}
            $this->revokeClient($wid,$clientId,$changedAt);return $this->db->query('SELECT * FROM rp_client_accounts WHERE workshop_id=? AND client_id=?',[$wid,$clientId])->fetch();
        });return Response::json(200,['access'=>$this->accessView($result)],$this->secure);
    }
}
