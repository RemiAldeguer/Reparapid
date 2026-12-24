<?php
declare(strict_types=1);
namespace Reparapid\Ovh;

/** Business validation ported from src/domain.ts. It never trusts a saved browser snapshot. */
final class Domain {
    public const STAGES=['attente-envoi','reception','diagnostic','attente-pieces','reparation','tests','terminee','irreparable','abandonnee'];
    public const STAGE_LABELS=['attente-envoi'=>'En attente d’envoi','reception'=>'Réception','diagnostic'=>'Diagnostic','attente-pieces'=>'En attente de pièces','reparation'=>'Réparation en cours','tests'=>'Tests de validation','terminee'=>'Terminée','irreparable'=>'Irréparable','abandonnee'=>'Abandonnée'];
    public const PRIORITIES=['urgente','haute','normale','basse'];
    public const ILLUSTRATIONS=['gameboy','snes','playstation','megadrive','dreamcast','switch','gamegear'];
    public const STATES=['a-tester','en-panne','en-reparation','fonctionnelle','pour-pieces'];
    public const CLIENT_PART_STATUSES=['en-attente','disponible','livree','installee'];
    public static function fail(string $label): never {throw new \InvalidArgumentException('Sauvegarde invalide : '.$label.'.');}
    public static function record(mixed $value,?array $fields=null): array {
        if($value instanceof \stdClass)$value=get_object_vars($value);
        elseif(!is_array($value)||array_is_list($value))self::fail('objet attendu');
        if($fields!==null&&array_diff(array_keys($value),$fields))throw new \InvalidArgumentException('Champ non autorisé.');
        return $value;
    }
    public static function list(mixed $value,int $max=50000): array {if(!is_array($value)||!array_is_list($value)||count($value)>$max)self::fail('liste manquante ou trop longue');return $value;}
    /** JavaScript counts UTF-16 code units; byte length would change the published limits. */
    public static function length(string $value): int {
        if(!preg_match('/[^\x00-\x7f]/',$value))return strlen($value);
        if(preg_match_all('/./us',$value,$chars)===false)self::fail('texte UTF-8 invalide');
        return count($chars[0])+preg_match_all('/[\x{10000}-\x{10FFFF}]/u',$value);
    }
    public static function trim(string $value): string {return preg_replace('/^[\x{0009}-\x{000D}\x{0020}\x{00A0}\x{1680}\x{2000}-\x{200A}\x{2028}\x{2029}\x{202F}\x{205F}\x{3000}\x{FEFF}]+|[\x{0009}-\x{000D}\x{0020}\x{00A0}\x{1680}\x{2000}-\x{200A}\x{2028}\x{2029}\x{202F}\x{205F}\x{3000}\x{FEFF}]+$/u','',$value);}
    public static function truthy(mixed $value): bool {return $value!==null&&$value!==false&&$value!==''&&!((is_int($value)||is_float($value))&&($value==0||is_nan((float)$value)));}
    public static function same(mixed $a,mixed $b): bool {
        if((is_int($a)||is_float($a))&&(is_int($b)||is_float($b)))return (float)$a===(float)$b;
        if(is_array($a)&&is_array($b)){if(array_keys($a)!==array_keys($b))return false;foreach($a as $k=>$v)if(!self::same($v,$b[$k]))return false;return true;}return $a===$b;
    }
    public static function str(mixed $value,int $max=30000): string {if(!is_string($value)||self::length($value)>$max)self::fail('texte manquant ou trop long');return $value;}
    public static function text(mixed $value,int $max,bool $required=false,bool $multiline=true): string {
        $value=self::str($value,$max);
        if(preg_match($multiline?'/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/':'/[\x00-\x1f\x7f]/',$value))throw new \InvalidArgumentException('Texte invalide.');
        $value=self::trim($value);if($required&&$value==='')throw new \InvalidArgumentException('Texte obligatoire manquant.');return $value;
    }
    public static function required(mixed $value,int $max=30000): string {$value=self::str($value,$max);if(self::trim($value)==='')self::fail('champ obligatoire vide');return $value;}
    public static function num(mixed $value,bool $integer=false): int|float {if((!is_int($value)&&!is_float($value))||!is_finite((float)$value)||$value<0||$value>1e9||($integer&&floor($value)!=$value))self::fail('nombre hors limites');return $value;}
    public static function flag(mixed $value): bool {if(!is_bool($value))self::fail('booléen attendu');return $value;}
    public static function one(mixed $value,array $values): string {if(!is_string($value)||!in_array($value,$values,true))self::fail('valeur non autorisée');return $value;}
    public static function id(mixed $value): string {$value=self::str($value,120);if(!preg_match('/^[A-Za-z0-9_-]+$/D',$value))self::fail('identifiant invalide');return $value;}
    public static function uuid(): string {$b=random_bytes(16);$b[6]=chr((ord($b[6])&15)|64);$b[8]=chr((ord($b[8])&63)|128);$h=bin2hex($b);return substr($h,0,8).'-'.substr($h,8,4).'-'.substr($h,12,4).'-'.substr($h,16,4).'-'.substr($h,20);}
    public static function now(): string {return (new \DateTimeImmutable('now',new \DateTimeZone('UTC')))->format('Y-m-d\TH:i:s.v\Z');}
    public static function timestamp(mixed $value,bool $optional=false): string {
        $value=self::str($value,40);if($optional&&$value==='')return '';
        if(!preg_match('/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d+))?)?(?:(Z)|([+-])(\d{2}):?(\d{2}))?$/D',$value,$m,PREG_UNMATCHED_AS_NULL))self::fail('horodatage invalide');
        if((int)$m[2]<1||(int)$m[2]>12||(int)$m[3]<1||(int)$m[3]>31||(int)$m[4]>24||(int)$m[5]>59||(int)($m[6]??0)>59||(int)($m[10]??0)>23||(int)($m[11]??0)>59)self::fail('horodatage invalide');
        if((int)$m[4]===24&&((int)$m[5]!==0||(int)($m[6]??0)!==0||trim($m[7]??'','0')!==''))self::fail('horodatage invalide');
        try{new \DateTimeImmutable($value);}catch(\Throwable){self::fail('horodatage invalide');}return $value;
    }
    public static function validStamp(mixed $value): bool {
        if(!is_string($value)||!preg_match('/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/D',$value))return false;
        try{return (new \DateTimeImmutable($value))->setTimezone(new \DateTimeZone('UTC'))->format('Y-m-d\TH:i:s.v\Z')===$value;}catch(\Throwable){return false;}
    }
    public static function day(mixed $value): string {
        $value=self::str($value,10);if($value==='')return '';
        if(!preg_match('/^\d{4}-\d{2}-\d{2}$/D',$value))self::fail('date invalide');
        try{if((new \DateTimeImmutable($value.'T12:00:00Z'))->format('Y-m-d')!==$value)self::fail('date invalide');}catch(\Throwable){self::fail('date invalide');}return $value;
    }
    public static function email(mixed $value): string {$value=self::str($value,254);if($value!==''&&!preg_match('/^[^\s@]+@[^\s@]+\.[^\s@]+$/uD',$value))self::fail('adresse e-mail invalide');return $value;}
    public static function cents(int|float $value): float {return floor(($value+PHP_FLOAT_EPSILON)*100+0.5)/100;}
    public static function amount(mixed $value,float $max): bool {return (is_int($value)||is_float($value))&&is_finite((float)$value)&&$value>=0&&$value<=$max&&self::cents($value)===$value*1.0;}
    public static function active(array $repair): bool {return !in_array($repair['stage'],['terminee','irreparable','abandonnee'],true);}
    public static function normalizeRepairStages(mixed $raw): mixed {
        if($raw instanceof \stdClass)$raw=get_object_vars($raw);
        if(!is_array($raw)||array_is_list($raw)||!isset($raw['repairs'])||!is_array($raw['repairs']))return $raw;
        foreach($raw['repairs'] as &$repair){if($repair instanceof \stdClass){$repair=clone $repair;if(($repair->stage??null)==='a-commander')$repair->stage='attente-pieces';}elseif(is_array($repair)&&($repair['stage']??null)==='a-commander')$repair['stage']='attente-pieces';}unset($repair);return $raw;
    }
    public static function emptyStore(): array {return ['schemaVersion'=>1,'revision'=>0,'settings'=>['workshop'=>'La Clinique Rétro','owner'=>'Rémi','hourlyRate'=>35,'demo'=>false,'lastExportAt'=>''],'clients'=>[],'consoles'=>[],'repairs'=>[],'parts'=>[],'events'=>[]];}
    public static function photos(mixed $raw): array {return array_map(function($value){$p=self::record($value);$data=self::str($p['data']??null,650000);if(!preg_match('/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/=]+$/D',$data))self::fail('image invalide');return ['id'=>self::id($p['id']??null),'data'=>$data,'caption'=>self::str($p['caption']??null,300),'createdAt'=>self::timestamp($p['createdAt']??null)];},self::list($raw,8));}
    public static function validatePublicIntakeSettings(mixed $raw): array {
        $v=self::record($raw);$s=[];foreach(['shopName'=>120,'address'=>1000,'postalCode'=>5,'city'=>120,'phone'=>80,'email'=>254] as $k=>$max)$s[$k]=self::text($v[$k]??null,$max);
        $s['addressConfirmed']=self::flag($v['addressConfirmed']??null);
        if($s['shopName']==='')throw new \InvalidArgumentException('Le nom de l’atelier d’envoi est obligatoire.');
        if($s['postalCode']!==''&&!preg_match('/^\d{5}$/D',$s['postalCode']))throw new \InvalidArgumentException('Code postal invalide.');
        self::email($s['email']);if($s['addressConfirmed']&&($s['address']===''||$s['postalCode']===''||$s['city']===''))throw new \InvalidArgumentException('Renseignez l’adresse complète de l’atelier avant de confirmer l’envoi.');return $s;
    }
    public static function validatePublicRepairPackages(mixed $raw): array {
        $ids=[];$out=[];foreach(self::list($raw,200) as $entry){$v=self::record($entry,['id','modelId','fault','label','amount','priceMode','includes','published']);$p=[];
            foreach(['id'=>120,'modelId'=>80,'fault'=>300,'label'=>160,'includes'=>1000] as $k=>$max)$p[$k]=self::text($v[$k]??null,$max,true);
            self::id($p['id']);if(isset($ids[$p['id']]))self::fail('identifiants de forfaits dupliqués');$ids[$p['id']]=true;
            if($p['modelId']==='other'||!isset(Intakes::catalog()['faults'][$p['modelId']])||!in_array($p['fault'],Intakes::faultSuggestions($p['modelId']),true))self::fail('modèle ou panne de forfait invalide');
            if(!self::amount($v['amount']??null,100000))self::fail('montant du forfait invalide');
            $p['amount']=$v['amount'];$p['priceMode']=self::one($v['priceMode']??null,['fixed','from']);$p['published']=self::flag($v['published']??null);$out[]=$p;
        }return $out;
    }
    public static function validateBankTransferSettings(mixed $raw): ?array {
        if($raw===null)return null;$v=self::record($raw,['beneficiary','iban','bic','bankName','instructions']);
        $beneficiary=self::text($v['beneficiary']??null,140,false,false);$iban=strtoupper(preg_replace('/\s/u','',self::text($v['iban']??null,60,false,false)));$bic=strtoupper(preg_replace('/\s/u','',self::text($v['bic']??null,20,false,false)));$bankName=self::text($v['bankName']??null,120,false,false);$instructions=self::text($v['instructions']??null,1000);
        $lengths=['AD'=>24,'AE'=>23,'AL'=>28,'AT'=>20,'AZ'=>28,'BA'=>20,'BE'=>16,'BG'=>22,'BH'=>22,'BR'=>29,'BY'=>28,'CH'=>21,'CR'=>22,'CY'=>28,'CZ'=>24,'DE'=>22,'DK'=>18,'DO'=>28,'EE'=>20,'EG'=>29,'ES'=>24,'FI'=>18,'FO'=>18,'FR'=>27,'GB'=>22,'GE'=>22,'GI'=>23,'GL'=>18,'GR'=>27,'GT'=>28,'HR'=>21,'HU'=>28,'IE'=>22,'IL'=>23,'IQ'=>23,'IS'=>26,'IT'=>27,'JO'=>30,'KW'=>30,'KZ'=>20,'LB'=>28,'LC'=>32,'LI'=>21,'LT'=>20,'LU'=>20,'LV'=>21,'MC'=>27,'MD'=>24,'ME'=>22,'MK'=>19,'MR'=>27,'MT'=>31,'MU'=>30,'NL'=>18,'NO'=>15,'PK'=>24,'PL'=>28,'PS'=>29,'PT'=>25,'QA'=>29,'RO'=>24,'RS'=>22,'SA'=>24,'SC'=>31,'SE'=>24,'SI'=>19,'SK'=>24,'SM'=>27,'ST'=>25,'SV'=>28,'TL'=>23,'TN'=>24,'TR'=>26,'UA'=>29,'VA'=>22,'VG'=>24,'XK'=>20];
        if($beneficiary===''||!preg_match('/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/D',$iban)||($lengths[substr($iban,0,2)]??0)!==strlen($iban))throw new \InvalidArgumentException('IBAN invalide.');
        $rem=0;foreach(str_split(substr($iban,4).substr($iban,0,4)) as $c)foreach(str_split(ctype_alpha($c)?(string)(ord($c)-55):$c) as $digit)$rem=($rem*10+(int)$digit)%97;
        if($rem!==1)throw new \InvalidArgumentException('Clé IBAN invalide.');if($bic!==''&&!preg_match('/^[A-Z]{6}[A-Z0-9]{2}(?:[A-Z0-9]{3})?$/D',$bic))throw new \InvalidArgumentException('BIC invalide.');return compact('beneficiary','iban','bic','bankName','instructions');
    }
    public static function bankTransferInstructions(mixed $settings=null): string {
        if(!self::truthy($settings))return '';$v=self::validateBankTransferSettings($settings);$lines=['Bénéficiaire : '.$v['beneficiary'],'IBAN : '.implode(' ',str_split($v['iban'],4))];if($v['bic'])$lines[]='BIC : '.$v['bic'];if($v['bankName']!=='')$lines[]='Banque : '.$v['bankName'];if($v['instructions']!==''){ $lines[]='';$lines[]=$v['instructions'];}return implode("\n",$lines);
    }
    public static function validateStore(mixed $raw): array {
        $v=self::record(self::normalizeRepairStages($raw));if(!self::same($v['schemaVersion']??null,1))self::fail('version non prise en charge');$settings=self::record($v['settings']??null);
        $s=['schemaVersion'=>1,'revision'=>self::num($v['revision']??null,true),'settings'=>['workshop'=>self::required($settings['workshop']??null,120),'owner'=>self::str($settings['owner']??null,80),'hourlyRate'=>self::num($settings['hourlyRate']??null),'demo'=>self::flag($settings['demo']??null),'lastExportAt'=>self::timestamp($settings['lastExportAt']??null,true)],'clients'=>[],'consoles'=>[],'repairs'=>[],'parts'=>[],'events'=>[]];
        foreach(['publicIntake'=>'validatePublicIntakeSettings','publicRepairPackages'=>'validatePublicRepairPackages','bankTransfer'=>'validateBankTransferSettings'] as $k=>$fn)if(array_key_exists($k,$settings))$s['settings'][$k]=self::$fn($settings[$k]);
        foreach(self::list(array_key_exists('clients',$v)?$v['clients']:[]) as $item){$c=self::record($item);$s['clients'][]=['id'=>self::id($c['id']??null),'code'=>self::required($c['code']??null,40),'name'=>self::required($c['name']??null,200),'email'=>self::email($c['email']??null),'phone'=>self::str($c['phone']??null,80),'address'=>self::str($c['address']??null,1000),'notes'=>self::str($c['notes']??null),'createdAt'=>self::timestamp($c['createdAt']??null)];}
        foreach(self::list($v['consoles']??null) as $item){$c=self::record($item);$s['consoles'][]=['id'=>self::id($c['id']??null),'code'=>self::required($c['code']??null,40),'clientId'=>!array_key_exists('clientId',$c)||$c['clientId']===''?'':self::id($c['clientId']),'brand'=>self::required($c['brand']??null,80),'model'=>self::required($c['model']??null,120),'variant'=>self::str($c['variant']??null,150),'serial'=>self::str($c['serial']??null,100),'state'=>self::one($c['state']??null,self::STATES),'condition'=>self::str($c['condition']??null,80),'acquiredAt'=>self::day($c['acquiredAt']??null),'purchasePrice'=>self::num($c['purchasePrice']??null),'estimatedValue'=>self::num($c['estimatedValue']??null),'source'=>self::str($c['source']??null,200),'location'=>self::str($c['location']??null,200),'accessories'=>self::str($c['accessories']??null),'notes'=>self::str($c['notes']??null),'illustration'=>self::one($c['illustration']??null,self::ILLUSTRATIONS),'photos'=>self::photos($c['photos']??null),'archived'=>self::flag($c['archived']??null),'createdAt'=>self::timestamp($c['createdAt']??null)];}
        foreach(self::list($v['parts']??null) as $item){$p=self::record($item);$out=['id'=>self::id($p['id']??null),'reference'=>self::required($p['reference']??null,80),'name'=>self::required($p['name']??null,200),'category'=>self::str($p['category']??null,80),'compatibility'=>self::str($p['compatibility']??null,500),'quantity'=>self::num($p['quantity']??null,true),'threshold'=>self::num($p['threshold']??null,true),'unitCost'=>self::num($p['unitCost']??null),'location'=>self::str($p['location']??null,200),'supplier'=>self::str($p['supplier']??null,200)];$s['parts'][]=$out;}
        foreach(self::list($v['repairs']??null) as $item){$r=self::record($item);$o=['id'=>self::id($r['id']??null),'code'=>self::required($r['code']??null,40),'consoleId'=>self::id($r['consoleId']??null),'title'=>self::required($r['title']??null,200),'symptoms'=>self::str($r['symptoms']??null),'diagnosis'=>self::str($r['diagnosis']??null),'stage'=>self::one($r['stage']??null,self::STAGES),'priority'=>self::one($r['priority']??null,self::PRIORITIES),'dueDate'=>self::day($r['dueDate']??null),'createdAt'=>self::timestamp($r['createdAt']??null),'updatedAt'=>self::timestamp($r['updatedAt']??null),'completedAt'=>self::timestamp($r['completedAt']??null,true),'timerStartedAt'=>self::timestamp($r['timerStartedAt']??null,true)];
            if(array_key_exists('interventionCost',$r)){if($r['interventionCost']!==null&&!self::amount($r['interventionCost'],1e6))self::fail('coût de l’intervention invalide');$o['interventionCost']=$r['interventionCost'];}
            if(array_key_exists('payment',$r)){if($r['payment']===null)$o['payment']=null;else{$p=self::record($r['payment']);if(!self::amount($p['amount']??null,1e9)||!self::validStamp($p['paidAt']??null))self::fail('règlement invalide');$o['payment']=['amount'=>$p['amount'],'paidAt'=>$p['paidAt']];}}
            if(array_key_exists('clientParts',$r)){$o['clientParts']=[];foreach(self::list($r['clientParts'],100) as $item){$p=self::record($item);$q=self::num($p['quantity']??null,true);if($q<1||$q>1000||!self::validStamp($p['createdAt']??null)||!self::validStamp($p['updatedAt']??null))self::fail('pièce client invalide');$o['clientParts'][]=['id'=>self::id($p['id']??null),'name'=>self::required($p['name']??null,200),'quantity'=>$q,'note'=>self::str($p['note']??null,1000),'status'=>self::one($p['status']??null,self::CLIENT_PART_STATUSES),'createdAt'=>$p['createdAt'],'updatedAt'=>$p['updatedAt']];}}
            if(array_key_exists('publicRequestId',$r)){if(!is_string($r['publicRequestId'])||!preg_match('/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iD',$r['publicRequestId']))self::fail('identifiant de demande publique invalide');$o['publicRequestId']=strtolower($r['publicRequestId']);}
            if(array_key_exists('proposal',$r))$o['proposal']=Proposals::validate($r['proposal']);if(array_key_exists('delivery',$r))$o['delivery']=Deliveries::validate($r['delivery']);$o['photos']=self::photos($r['photos']??null);$o['parts']=[];
            foreach(self::list($r['parts']??null) as $item){$p=self::record($item);$q=self::num($p['quantity']??null,true);if($q<1)self::fail('quantité utilisée nulle');$o['parts'][]=['id'=>self::id($p['id']??null),'partId'=>self::id($p['partId']??null),'name'=>self::required($p['name']??null,200),'quantity'=>$q,'unitCost'=>self::num($p['unitCost']??null),'usedAt'=>self::timestamp($p['usedAt']??null)];}
            $o['worklogs']=[];foreach(self::list($r['worklogs']??null) as $item){$w=self::record($item);$o['worklogs'][]=['id'=>self::id($w['id']??null),'minutes'=>self::num($w['minutes']??null,true),'note'=>self::str($w['note']??null,1000),'createdAt'=>self::timestamp($w['createdAt']??null)];}
            $o['tests']=[];foreach(self::list($r['tests']??null,100) as $item){$t=self::record($item);$o['tests'][]=['id'=>self::id($t['id']??null),'label'=>self::required($t['label']??null,300),'result'=>self::one($t['result']??null,['pending','pass','fail','na'])];}$s['repairs'][]=$o;
        }
        foreach(self::list($v['events']??null,100000) as $item){$e=self::record($item);$o=['id'=>self::id($e['id']??null),'kind'=>self::one($e['kind']??null,['created','stage','note','part','time','test','edit','system','photo']),'text'=>self::str($e['text']??null),'createdAt'=>self::timestamp($e['createdAt']??null)];foreach(['consoleId','repairId'] as $k)if(self::truthy($e[$k]??null))$o[$k]=self::id($e[$k]);if(array_key_exists('clientId',$e)&&$e['clientId']!=='')$o['clientId']=self::id($e['clientId']);$s['events'][]=$o;}
        $clients=self::unique($s['clients']);$consoles=self::unique($s['consoles']);$parts=self::unique($s['parts']);$repairs=self::unique($s['repairs']);self::unique($s['events']);$clientPartIds=$requests=$proposalIds=$references=$deliveryIds=[];
        foreach($s['repairs'] as $r){$c=self::find($s['consoles'],$r['consoleId']);$owner=$c['clientId']??'';foreach($r['clientParts']??[] as $p){if(isset($clientPartIds[$p['id']]))self::fail('identifiants de pièces client dupliqués');$clientPartIds[$p['id']]=true;}
            if(isset($r['publicRequestId'])){if($owner==='')self::fail('demande publique sans client');$key=$owner.':'.$r['publicRequestId'];if(isset($requests[$key]))self::fail('demande publique dupliquée');$requests[$key]=true;}
            if(isset($r['delivery'])){$d=$r['delivery'];if(!Deliveries::canArrange($r)||isset($deliveryIds[$d['id']])||$d['requestedAt']<$r['completedAt']||!isset($clients[$owner]))self::fail('récupération de console incohérente');$deliveryIds[$d['id']]=true;}
            if(isset($r['proposal'])){$p=$r['proposal'];if(!isset($clients[$owner])||isset($proposalIds[$p['id']]))self::fail('proposition de diagnostic incohérente');$proposalIds[$p['id']]=true;if(isset($p['transferReference'])){if(isset($references[$p['transferReference']]))self::fail('libellé de virement dupliqué');$references[$p['transferReference']]=true;}if($p['decision']==='pending'&&$r['stage']!=='diagnostic')self::fail('proposition sans réponse hors diagnostic');if(in_array($p['decision'],['return','buyback'],true)&&$r['stage']!==($p['kind']==='repair'?'abandonnee':'irreparable'))self::fail('étape incohérente avec la décision');if(isset($r['payment'])&&($p['decision']!=='repair'||$r['payment']['amount']!=$p['repairAmount']))self::fail('règlement incohérent avec le devis');if(isset($r['payment'])&&self::repairRequiresCustomerAgreement($r))self::fail('règlement sans accord du client');}
        }
        foreach(['clients'=>'code','consoles'=>'code','repairs'=>'code','parts'=>'reference'] as $collection=>$key){$seen=[];foreach($s[$collection] as $item){$value=$collection==='parts'?mb_strtolower($item[$key],'UTF-8'):$item[$key];if(isset($seen[$value]))self::fail('numéros ou références dupliqués');$seen[$value]=true;}}
        $open=$waiting=[];$timers=0;foreach($s['repairs'] as $r){if(self::active($r)&&$r['completedAt']||!self::active($r)&&!$r['completedAt']||!isset($consoles[$r['consoleId']]))self::fail('état de clôture ou console invalide');foreach(['parts','tests','worklogs','photos'] as $key)self::unique($r[$key]);foreach($r['parts'] as $p)if(!isset($parts[$p['partId']]))self::fail('référence de pièce introuvable');if(self::active($r)){if(isset($open[$r['consoleId']]))self::fail('plusieurs réparations ouvertes pour une console');$open[$r['consoleId']]=true;if($r['stage']==='attente-envoi')$waiting[$r['consoleId']]=true;}if($r['timerStartedAt']){++$timers;if(!self::active($r))self::fail('chronomètre sur un dossier fermé');}if($r['stage']==='terminee'){if(!array_filter($r['tests'],fn($t)=>$t['result']==='pass')||array_filter($r['tests'],fn($t)=>in_array($t['result'],['fail','pending'],true)))self::fail('dossier terminé sans tests validés');}}
        if($timers>1)self::fail('plusieurs chronomètres actifs');foreach($s['consoles'] as $c){self::unique($c['photos']);if($c['clientId']!==''&&!isset($clients[$c['clientId']]))self::fail('client de console introuvable');if(isset($open[$c['id']])&&($c['archived']||$c['state']!==(isset($waiting[$c['id']])?'en-panne':'en-reparation')))self::fail('état de console incohérent');}
        foreach($s['events'] as $e){if(isset($e['consoleId'])&&!isset($consoles[$e['consoleId']])||isset($e['repairId'])&&!isset($repairs[$e['repairId']])||isset($e['clientId'])&&!isset($clients[$e['clientId']]))self::fail('journal lié à une ressource introuvable');$r=isset($e['repairId'])?self::find($s['repairs'],$e['repairId']):null;if($r&&isset($e['consoleId'])&&$r['consoleId']!==$e['consoleId'])self::fail('journal lié à une autre console');$cid=$e['consoleId']??($r['consoleId']??null);if(isset($e['clientId'])&&$cid!==null&&$cid!==''&&(self::find($s['consoles'],$cid)['clientId']??null)!==$e['clientId'])self::fail('journal lié à un autre client');}
        return $s;
    }
    public static function unique(array $items): array {$ids=[];foreach($items as $item){if(isset($ids[$item['id']]))self::fail('identifiants dupliqués');$ids[$item['id']]=true;}return $ids;}
    public static function find(array $items,string $id): ?array {foreach($items as $item)if($item['id']===$id)return $item;return null;}
    public static function index(array $items,string $id): int {foreach($items as $i=>$item)if($item['id']===$id)return $i;throw new \DomainException('Dossier introuvable.');}
    public static function partsCost(array $r): float {return self::cents(array_reduce($r['parts'],fn($v,$p)=>$v+$p['quantity']*$p['unitCost'],0));}
    public static function repairInterventionCost(array $s,array $r): float {return ($r['interventionCost']??null)!==null?(float)$r['interventionCost']:self::cents(array_sum(array_column($r['worklogs'],'minutes'))*$s['settings']['hourlyRate']/60);}
    public static function repairTotalCost(array $s,array $r): float {return self::cents(self::partsCost($r)+self::repairInterventionCost($s,$r));}
    public static function repairRequiresCustomerAgreement(array $r): bool {return isset($r['proposal'])?$r['proposal']['decision']!=='repair':(!empty($r['publicRequestId'])&&in_array($r['stage'],['attente-envoi','reception','diagnostic'],true));}
    public static function repairChargeAmount(array $s,array $r): float {return isset($r['proposal'])?($r['proposal']['kind']==='repair'&&$r['proposal']['decision']==='repair'?(float)$r['proposal']['repairAmount']:0.0):self::repairTotalCost($s,$r);}
    public static function money(int|float $value): string {return number_format($value,2,',',"\u{202F}")."\u{00A0}€";}
    public static function nextCode(array $items,string $prefix): string {$max=0;foreach($items as $item)if(preg_match('/\d+$/D',$item['code'],$m))$max=max($max,(int)$m[0]);return $prefix.str_pad((string)($max+1),3,'0',STR_PAD_LEFT);}
    public static function nextConsoleCode(array $s): string {$items=$s['consoles'];foreach($s['events'] as $e)if($e['kind']==='system'&&preg_match('/^Console (CRT-\d+) supprimée :/u',$e['text'],$m))$items[]=['code'=>$m[1]];return self::nextCode($items,'CRT-');}
    public static function nextRepairCode(array $s): string {$items=$s['repairs'];foreach($s['events'] as $e)if($e['kind']==='system'&&preg_match('/^Dossier (REP-\d+) supprimé :/u',$e['text'],$m))$items[]=['code'=>$m[1]];return self::nextCode($items,'REP-');}
    public static function addEvent(array &$s,string $text,string $kind='edit',array $refs=[]): void {
        $c=isset($refs['consoleId'])?self::find($s['consoles'],$refs['consoleId']):null;$r=isset($refs['repairId'])?self::find($s['repairs'],$refs['repairId']):null;
        if(isset($refs['consoleId'])&&!$c||isset($refs['repairId'])&&!$r||isset($refs['clientId'])&&!self::find($s['clients'],$refs['clientId']))throw new \DomainException('Ressource de journal introuvable.');
        if($r&&$c&&$r['consoleId']!==$c['id'])throw new \DomainException('Journal lié à une autre console.');
        if(isset($refs['clientId'])&&($c||$r)&&(self::find($s['consoles'],$c['id']??$r['consoleId'])['clientId']??null)!==$refs['clientId'])throw new \DomainException('Journal lié à un autre client.');
        array_unshift($s['events'],['id'=>self::uuid(),'text'=>$text,'kind'=>$kind,'createdAt'=>self::now(),...$refs]);
    }
    public static function defaultTests(): array {return array_map(fn($label)=>['id'=>self::uuid(),'label'=>$label,'result'=>'pending'],['Démarrage et alimentation','Image et affichage','Son et sortie audio','Commandes et connectiques','Stabilité : 30 min minimum']);}
    public static function clientDetails(mixed $raw): array {$v=self::record($raw);$details=[];foreach(['name'=>200,'email'=>254,'phone'=>80,'address'=>1000,'notes'=>30000] as $k=>$max){$details[$k]=self::trim(self::str($v[$k]??null,$max));if($k==='name'&&$details[$k]==='')throw new \InvalidArgumentException('Le nom du client est obligatoire.');}self::email($details['email']);return $details;}
    public static function createClient(array &$s,mixed $raw): array {$details=self::clientDetails($raw);$client=[...$details,'id'=>self::uuid(),'code'=>self::nextCode($s['clients'],'CLT-'),'createdAt'=>self::now()];array_unshift($s['clients'],$client);self::addEvent($s,'Client '.$client['code'].' créé : '.$client['name'].'.','created',['clientId'=>$client['id']]);return $client;}
    public static function createRepair(array &$s,mixed $raw): array {
        $input=self::record($raw);$ci=self::index($s['consoles'],self::id($input['consoleId']??null));$c=$s['consoles'][$ci];if($c['archived'])throw new \DomainException('Choisissez une console non archivée.');foreach($s['repairs'] as $r)if($r['consoleId']===$c['id']&&self::active($r))throw new \DomainException('Cette console possède déjà un dossier en cours.');
        $r=['consoleId'=>$c['id'],'title'=>self::required($input['title']??null,200),'symptoms'=>self::str($input['symptoms']??null),'priority'=>self::one($input['priority']??null,self::PRIORITIES),'dueDate'=>self::day($input['dueDate']??null),'id'=>self::uuid(),'code'=>self::nextRepairCode($s),'stage'=>'reception','diagnosis'=>'','createdAt'=>self::now(),'updatedAt'=>self::now(),'completedAt'=>'','timerStartedAt'=>'','interventionCost'=>null,'payment'=>null,'clientParts'=>[],'photos'=>[],'parts'=>[],'worklogs'=>[],'tests'=>self::defaultTests()];
        array_unshift($s['repairs'],$r);$s['consoles'][$ci]['state']='en-reparation';self::addEvent($s,'Dossier '.$r['code'].' ouvert : '.$r['title'].'.','created',['consoleId'=>$c['id'],'repairId'=>$r['id']]);return $r;
    }
    public static function stopTimer(array &$s,int $ri): void {$r=&$s['repairs'][$ri];if(!$r['timerStartedAt'])return;$minutes=max(1,(int)ceil((microtime(true)-(new \DateTimeImmutable($r['timerStartedAt']))->format('U.u'))/60));$r['worklogs'][]=['id'=>self::uuid(),'minutes'=>$minutes,'note'=>'Session chronométrée','createdAt'=>self::now()];$r['timerStartedAt']='';$formatted=$minutes<60?$minutes.' min':floor($minutes/60).' h'.($minutes%60?' '.str_pad((string)($minutes%60),2,'0',STR_PAD_LEFT):'');self::addEvent($s,$formatted.' d’intervention enregistrées.','time',['consoleId'=>$r['consoleId'],'repairId'=>$r['id']]);}
    public static function moveRepair(array &$s,string $id,string $stage): void {
        $ri=self::index($s['repairs'],$id);$r=&$s['repairs'][$ri];if(!in_array($stage,self::STAGES,true))throw new \DomainException('Étape inconnue.');if($r['stage']===$stage)return;if(isset($r['delivery']))throw new \DomainException('Un choix de récupération est déjà enregistré. Ouvrez un nouveau dossier si une autre intervention est nécessaire.');
        if(!empty($r['publicRequestId'])&&in_array($r['stage'],['attente-envoi','reception','diagnostic'],true)&&in_array($stage,['attente-pieces','reparation','tests','terminee'],true)&&($r['proposal']['decision']??null)!=='repair')throw new \DomainException('Publiez le diagnostic et attendez l’accord du client avant de lancer la réparation.');
        if(!empty($r['publicRequestId'])&&$r['stage']==='diagnostic'&&!isset($r['proposal'])&&in_array($stage,['irreparable','abandonnee'],true))throw new \DomainException('Publiez le diagnostic pour laisser le client choisir le retour ou le rachat proposé.');
        if(isset($r['proposal'])){$p=$r['proposal'];if($p['decision']==='pending')throw new \DomainException('La réponse du client à la proposition est attendue avant de changer d’étape.');if(in_array($stage,['attente-pieces','reparation','tests','terminee'],true)&&$p['decision']!=='repair')throw new \DomainException('Le client doit accepter la réparation avant sa prise en charge.');if(in_array($p['decision'],['return','buyback'],true)&&$stage!==($p['kind']==='repair'?'abandonnee':'irreparable'))throw new \DomainException('Le choix de retour ou de rachat du client ne permet plus de rouvrir cette réparation.');}
        $ci=self::index($s['consoles'],$r['consoleId']);$c=&$s['consoles'][$ci];$targetOpen=!in_array($stage,['terminee','abandonnee','irreparable'],true);if($targetOpen){if($c['archived'])throw new \DomainException('Restaurez d’abord cette console dans l’inventaire.');foreach($s['repairs'] as $other)if($other['id']!==$id&&$other['consoleId']===$c['id']&&self::active($other))throw new \DomainException('Cette console possède déjà une réparation ouverte.');}
        self::applyStage($s,$ri,$stage);
    }
    /** Record a stage already checked by the caller, with its tests, timer, console state and journal. */
    public static function applyStage(array &$s,int $ri,string $stage): void {
        $r=&$s['repairs'][$ri];$id=$r['id'];$ci=self::index($s['consoles'],$r['consoleId']);$c=&$s['consoles'][$ci];$targetOpen=!in_array($stage,['terminee','abandonnee','irreparable'],true);
        $previous=self::STAGE_LABELS[$r['stage']];if($r['stage']==='attente-envoi'&&$stage==='reception'&&$c['location']==='En attente d’envoi')$c['location']='À l’atelier';
        if($targetOpen&&(!self::active($r)||($r['stage']==='tests'&&$stage!=='tests')))foreach($r['tests'] as &$t)$t['result']='pending';unset($t);
        if($stage==='terminee'){if(!$r['tests'])$r['tests']=self::defaultTests();foreach($r['tests'] as &$t)$t['result']='pass';unset($t);self::addEvent($s,'Tests marqués OK lors de la clôture directe.','test',['consoleId'=>$c['id'],'repairId'=>$r['id']]);}
        $r['stage']=$stage;$r['updatedAt']=self::now();$r['completedAt']=self::active($r)?'':self::now();if(!self::active($r))self::stopTimer($s,$ri);
        $otherOpen=null;foreach($s['repairs'] as $other)if($other['id']!==$id&&$other['consoleId']===$c['id']&&self::active($other)){$otherOpen=$other;break;}
        $c['state']=$otherOpen?($otherOpen['stage']==='attente-envoi'?'en-panne':'en-reparation'):($stage==='terminee'?'fonctionnelle':($stage==='irreparable'?'pour-pieces':(in_array($stage,['abandonnee','attente-envoi'],true)?'en-panne':'en-reparation')));
        self::addEvent($s,$previous.' → '.self::STAGE_LABELS[$stage],'stage',['consoleId'=>$c['id'],'repairId'=>$r['id']]);
    }
    /** Snapshot mutation and full validation make failed proposal/logistics actions atomic. */
    public static function proposalMutation(array &$s,string $id,callable $mutate): bool {
        $ri=self::index($s['repairs'],$id);$c=self::find($s['consoles'],$s['repairs'][$ri]['consoleId']);if(!$c||(!isset($c['clientId'])||$c['clientId']==='')||!self::find($s['clients'],$c['clientId']))throw new \DomainException('Associez la console à un client avant de publier ou traiter sa proposition.');self::validateStore($s);$draft=$s;if(!$mutate($draft,$ri))return false;self::validateStore($draft);$s=$draft;return true;
    }
    public static function proposalEvent(array &$s,int $ri,string $text): void {$s['repairs'][$ri]['updatedAt']=self::now();$r=$s['repairs'][$ri];self::addEvent($s,$text,'edit',['repairId'=>$r['id'],'consoleId'=>$r['consoleId'],'clientId'=>self::find($s['consoles'],$r['consoleId'])['clientId']]);}
    public static function assertEditPreserved(array $before,array $after,string $mode): void {
        if($mode!=='edit')return;Intakes::assertMetadataPreserved($before,$after,$mode);Proposals::assertEditPreserved($before,$after,$mode);$next=[];foreach($after['repairs'] as $r)$next[$r['id']]=$r;
        foreach($before['repairs'] as $r){$n=$next[$r['id']]??null;if(!$n)continue;foreach(['interventionCost','payment','clientParts'] as $k){$mustKeep=$k==='clientParts'?!empty($r[$k]):isset($r[$k]);if($mustKeep&&!array_key_exists($k,$n))throw new \DomainException('Votre version de l’atelier est ancienne. Rechargez la page avant de modifier les coûts, paiements ou pièces clients.',409);}}
    }
    /** Client-provided pieces never become workshop stock or billed consumed parts. */
    public static function markClientPartAvailable(array &$s,string $clientId,string $repairId,string $partId): bool {
        $r=self::find($s['repairs'],$repairId);$c=$r?self::find($s['consoles'],$r['consoleId']):null;$client=self::find($s['clients'],$clientId);$item=$r?self::find($r['clientParts']??[],$partId):null;
        if(!$client||!$r||!$c||($c['clientId']??null)!==$clientId||!$item)throw new \DomainException('Pièce client introuvable dans ce dossier.',404);
        self::validateStore($s);if($item['status']==='disponible')return false;if($item['status']!=='en-attente')throw new \DomainException('Cette pièce a déjà été livrée ou installée.');
        $draft=$s;$ri=self::index($draft['repairs'],$repairId);$pi=self::index($draft['repairs'][$ri]['clientParts'],$partId);$draft['repairs'][$ri]['clientParts'][$pi]['status']='disponible';$draft['repairs'][$ri]['clientParts'][$pi]['updatedAt']=self::now();$draft['repairs'][$ri]['updatedAt']=self::now();
        self::addEvent($draft,'Le client '.$client['name'].' a signalé la pièce « '.$item['name'].' » disponible ('.$item['quantity'].' unité(s)).','part',['consoleId'=>$c['id'],'repairId'=>$r['id'],'clientId'=>$clientId]);self::validateStore($draft);$s=$draft;return true;
    }
}
