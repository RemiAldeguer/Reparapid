<?php
declare(strict_types=1);
namespace Reparapid\Ovh;

final class Intakes {
    private static ?array $data=null;
    public static function catalog(): array {
        if(self::$data===null){$value=json_decode(file_get_contents(__DIR__.'/../resources/intake-catalog.json'),true,512,JSON_THROW_ON_ERROR);if(!is_array($value)||!isset($value['models'],$value['faults']))throw new \RuntimeException('Catalogue de réparation indisponible.');self::$data=$value;}
        return self::$data;
    }
    public static function faultSuggestions(string $modelId): array {return self::catalog()['faults'][$modelId]??[];}
    public static function validateInput(mixed $raw): array {
        $v=Domain::record($raw,['requestId','modelId','customModel','selectedFaults','description','serial','accessories','handoff']);
        $requestId=strtolower(Domain::text($v['requestId']??null,36));
        if(!preg_match('/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iD',$requestId))throw new \InvalidArgumentException('L’identifiant de la demande est invalide.');
        $modelId=Domain::text($v['modelId']??null,80);if(!isset(self::catalog()['faults'][$modelId]))throw new \InvalidArgumentException('Choisissez un modèle de console.');
        $customModel=Domain::text(array_key_exists('customModel',$v)?$v['customModel']:'',120);if(in_array($modelId,['other','other-phone','other-tablet','other-accessory'],true)&&$customModel==='')throw new \InvalidArgumentException('Précisez le modèle de votre appareil.');if(!in_array($modelId,['other','other-phone','other-tablet','other-accessory'],true)&&$customModel!=='')throw new \InvalidArgumentException('Le modèle personnalisé est réservé au choix « Autre appareil ».');
        $selectedFaults=[];foreach(Domain::list($v['selectedFaults']??null,10) as $fault){if(!is_string($fault)||!in_array(Domain::trim($fault),self::faultSuggestions($modelId),true))throw new \InvalidArgumentException('Une panne signalée ne correspond pas au modèle choisi.');$fault=Domain::trim($fault);if(!in_array($fault,$selectedFaults,true))$selectedFaults[]=$fault;}
        $description=Domain::text(array_key_exists('description',$v)?$v['description']:'',3000);if(!$selectedFaults&&$description==='')throw new \InvalidArgumentException('Choisissez une panne ou décrivez le problème rencontré.');
        $serial=Domain::text(array_key_exists('serial',$v)?$v['serial']:'',100);$accessories=Domain::text(array_key_exists('accessories',$v)?$v['accessories']:'',2000);
        $handoff=$v['handoff']??null;if(array_key_exists('handoff',$v)&&!in_array($handoff,['shop','parcel'],true))throw new \InvalidArgumentException('Choisissez le dépôt au magasin ou l’envoi par colis.');
        return compact('requestId','modelId','customModel','selectedFaults','description','serial','accessories')+($handoff===null?[]:['handoff'=>$handoff]);
    }
    public static function publicSettings(array $store): array {return array_key_exists('publicIntake',$store['settings'])?Domain::validatePublicIntakeSettings($store['settings']['publicIntake']):['shopName'=>'RépaRapid · Maxxi Games','address'=>'30 bis, avenue de Fontainebleau','postalCode'=>'94270','city'=>'Le Kremlin-Bicêtre','phone'=>'01 58 46 82 51','email'=>'contact@reparapid.fr','addressConfirmed'=>true];}
    public static function publicPackages(array $store): array {$out=[];foreach(Domain::validatePublicRepairPackages(array_key_exists('publicRepairPackages',$store['settings'])?$store['settings']['publicRepairPackages']:[]) as $p)if($p['published']){unset($p['published']);$out[]=$p;}return $out;}
    public static function createPublicRepair(array &$store,string $clientId,mixed $raw): array {
        $input=self::validateInput($raw);Domain::validateStore($store);$client=Domain::find($store['clients'],$clientId);if(!$client)throw new \DomainException('Client introuvable.');
        foreach($store['repairs'] as $r)if(strtolower($r['publicRequestId']??'')===$input['requestId']){$c=Domain::find($store['consoles'],$r['consoleId']);if(($c['clientId']??null)===$clientId)return ['repair'=>$r,'console'=>$c];}
        $selected=null;foreach(self::catalog()['models'] as $model)if($model['id']===$input['modelId'])$selected=$model;
        $draft=$store;$createdAt=Domain::now();$console=['id'=>Domain::uuid(),'code'=>Domain::nextConsoleCode($draft),'clientId'=>$clientId,'brand'=>$selected['brand'],'model'=>in_array($input['modelId'],['other','other-phone','other-tablet','other-accessory'],true)?$input['customModel']:$selected['model'],'variant'=>'','serial'=>$input['serial'],'state'=>'en-panne','condition'=>'','acquiredAt'=>'','purchasePrice'=>0,'estimatedValue'=>0,'source'=>'Demande de réparation en ligne','location'=>'En attente d’envoi','accessories'=>$input['accessories'],'notes'=>match($input['handoff']??''){'shop'=>'Le client prévoit de déposer l’appareil au magasin.','parcel'=>'Le client prévoit d’envoyer l’appareil par colis.',default=>''},'illustration'=>$selected['illustration'],'photos'=>[],'archived'=>false,'createdAt'=>$createdAt];
        array_unshift($draft['consoles'],$console);Domain::addEvent($draft,'Console '.$console['code'].' déclarée en ligne par '.$client['name'].'.','created',['clientId'=>$clientId,'consoleId'=>$console['id']]);
        $symptoms=implode("\n",[...$input['selectedFaults'],...($input['description']!==''?[$input['description']]:[])]);$modelName=$console['brand']==='Autre'||str_starts_with(strtolower($console['model']),strtolower($console['brand']))?$console['model']:$console['brand'].' '.$console['model'];
        $repair=Domain::createRepair($draft,['consoleId'=>$console['id'],'title'=>'Réparation '.$modelName,'symptoms'=>$symptoms,'priority'=>'normale','dueDate'=>'']);$ri=Domain::index($draft['repairs'],$repair['id']);$ci=Domain::index($draft['consoles'],$console['id']);$draft['repairs'][$ri]['stage']='attente-envoi';$draft['repairs'][$ri]['publicRequestId']=$input['requestId'];$draft['consoles'][$ci]['state']='en-panne';$draft['events'][0]['text']='Demande '.$repair['code'].' créée en ligne : en attente d’envoi de la console.';$draft['events'][0]['clientId']=$clientId;
        Domain::validateStore($draft);$store=$draft;return ['repair'=>$store['repairs'][$ri],'console'=>$store['consoles'][$ci]];
    }
    public static function sheet(array $store,string $clientId,string $repairId): array {
        $repair=Domain::find($store['repairs'],$repairId);$console=$repair?Domain::find($store['consoles'],$repair['consoleId']):null;$customer=Domain::find($store['clients'],$clientId);
        if(!$repair||!$console||!$customer||($console['clientId']??null)!==$clientId)throw new \DomainException('Fiche de réparation introuvable.',404);
        return ['repair'=>self::pick($repair,['id','code','title','symptoms','stage','createdAt']),'console'=>self::pick($console,['brand','model','variant','serial','accessories']),'customer'=>self::pick($customer,['name','email','phone','address']),'shop'=>self::publicSettings($store)];
    }
    public static function pick(array $value,array $keys): array {$out=[];foreach($keys as $key)if(array_key_exists($key,$value))$out[$key]=$value[$key];return $out;}
    public static function clientPortal(array $store,string $clientId): ?array {
        $client=Domain::find($store['clients'],$clientId);if(!$client)return null;$consoles=$repairs=$owned=[];
        foreach($store['consoles'] as $c)if(($c['clientId']??null)===$clientId){$consoles[]=self::pick($c,['id','code','brand','model','variant','serial','state','accessories']);$owned[$c['id']]=true;}
        foreach($store['repairs'] as $r)if(isset($owned[$r['consoleId']])){
            $p=$r['proposal']??null;$cost=$p?($p['kind']==='repair'&&in_array($p['decision'],['pending','repair'],true)?$p['repairAmount']:null):(!empty($r['publicRequestId'])&&($r['interventionCost']??null)===null&&!$r['parts']&&!$r['worklogs']&&!$r['timerStartedAt']?null:Domain::repairTotalCost($store,$r));
            $view=self::pick($r,['id','code','consoleId','title','symptoms','stage','dueDate']);if($view['stage']==='a-commander')$view['stage']='attente-pieces';$view['totalCost']=$cost;$view+=self::pick($r,['createdAt','updatedAt','completedAt']);if(!empty($r['publicRequestId']))$view['intakeSubmitted']=true;
            if($p){$view['proposal']=Proposals::publicProjection($p,Domain::bankTransferInstructions($store['settings']['bankTransfer']??null));if($p['decision']==='repair'&&empty($p['withdrawal']))$view['repairPaymentRecorded']=!empty($r['payment']);}
            if(isset($r['delivery']))$view['delivery']=Deliveries::publicProjection($r['delivery']);if(array_key_exists('clientParts',$r))$view['clientParts']=array_map(fn($p)=>self::pick($p,['id','name','quantity','note','status']),$r['clientParts']);$repairs[]=$view;
        }
        return ['workshop'=>['name'=>$store['settings']['workshop']],'client'=>['name'=>$client['name']],'consoles'=>$consoles,'repairs'=>$repairs];
    }
    public static function assertMetadataPreserved(array $before,array $after,string $mode): void {
        if($mode!=='edit')return;$next=[];foreach($after['repairs'] as $r)$next[$r['id']]=$r;
        foreach($before['repairs'] as $r)if(!empty($r['publicRequestId'])&&isset($next[$r['id']])&&($next[$r['id']]['publicRequestId']??null)!==$r['publicRequestId'])throw new \DomainException('Votre version de l’atelier est ancienne. Rechargez la page avant de modifier les demandes.',409);
        foreach(['publicIntake','publicRepairPackages','bankTransfer'] as $k)if(array_key_exists($k,$before['settings'])&&!array_key_exists($k,$after['settings']))throw new \DomainException('Votre version de l’atelier est ancienne. Rechargez la page avant de modifier les coordonnées du magasin.',409);
    }
}
