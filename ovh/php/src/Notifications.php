<?php
declare(strict_types=1);
namespace Reparapid\Ovh;

use PDO;
use RuntimeException;
use Throwable;

final class NotificationError extends RuntimeException {
    public function __construct(public readonly int $status,string $message) {parent::__construct($message);}
}

const REPAIR_STAGE_LABELS=[
    'attente-envoi'=>'En attente d’envoi','reception'=>'Réception','diagnostic'=>'Diagnostic',
    'attente-pieces'=>'En attente de pièces','reparation'=>'Réparation en cours','tests'=>'Tests de validation',
    'terminee'=>'Terminée','irreparable'=>'Irréparable','abandonnee'=>'Abandonnée',
];
function notificationEvents(): array {
    $events=[['key'=>'created','label'=>'Demande ou dossier créé']];
    foreach(REPAIR_STAGE_LABELS as $key=>$label)$events[]=['key'=>$key,'label'=>$label];
    foreach(['proposal-published'=>'Diagnostic et proposition publiés','proposal-decided'=>'Choix du client enregistré',
        'return-transfer-declared'=>'Virement de retour déclaré','return-payment-confirmed'=>'Virement de retour reçu',
        'return-dispatched'=>'Retour expédié','buyback-completed'=>'Rachat finalisé','delivery-chosen'=>'Choix de récupération enregistré',
        'delivery-completed'=>'Console remise ou expédiée','withdrawal-requested'=>'Rétractation enregistrée','device-reminder'=>'Appareil attendu à l’atelier (rappel)'] as $key=>$label)$events[]=['key'=>$key,'label'=>$label];
    return $events;
}
function notificationEventLabel(string $key): string {foreach(notificationEvents() as $event)if($event['key']===$key)return $event['label'];return '';}
function normalizeNotificationPreferences(mixed $value=null): array {
    $value=is_object($value)?(array)$value:$value;
    $out=[];
    foreach(['client','shop'] as $audience){$choices=$value[$audience]??[];$choices=is_object($choices)?(array)$choices:$choices;foreach(notificationEvents() as $event)$out[$audience][$event['key']]=($choices[$event['key']]??null)!==false;}
    return $out;
}
function notificationObject(mixed $value): bool {return $value instanceof \stdClass || is_array($value)&&!array_is_list($value);}
function notificationTrim(string $value): string {
    $space='\x{0009}-\x{000d}\x{0020}\x{00a0}\x{1680}\x{2000}-\x{200a}\x{2028}\x{2029}\x{202f}\x{205f}\x{3000}\x{feff}';
    return preg_replace('/^['.$space.']+|['.$space.']+$/u','',$value)??$value;
}
function notificationStringLength(string $value): int {return intdiv(strlen(mb_convert_encoding($value,'UTF-16LE','UTF-8')),2);}
function validateNotificationPreferences(mixed $value): array {
    if(!notificationObject($value))throw new NotificationError(400,'Préférences de notification invalides.');
    $value=(array)$value;
    foreach($value as $audience=>$choices){
        if(!in_array($audience,['client','shop'],true)||!notificationObject($choices))throw new NotificationError(400,'Préférences de notification invalides.');
        foreach((array)$choices as $key=>$enabled)if(!notificationEventLabel((string)$key)||!is_bool($enabled))throw new NotificationError(400,'Préférences de notification invalides.');
    }
    return normalizeNotificationPreferences($value);
}
function notificationRecipient(mixed $value): string {
    if(!is_string($value))return '';
    if(preg_match('//u',$value)!==1)return '';
    $address=mb_strtolower(notificationTrim($value),'UTF-8');
    $space='\x{0009}-\x{000d}\x{0020}\x{00a0}\x{1680}\x{2000}-\x{200a}\x{2028}\x{2029}\x{202f}\x{205f}\x{3000}\x{feff}';
    return notificationStringLength($address)<=254&&preg_match('/^[^'.$space.'@<>,;]+@[^'.$space.'@<>,;]+\.[^'.$space.'@<>,;]+$/uD',$address)?$address:'';
}
function notificationSender(mixed $input): string {
    $from=is_string($input)?notificationTrim($input):'';
    if($from===''||notificationStringLength($from)>320||preg_match('/[\r\n\x00-\x1f\x7f]/',$from))return '';
    if(notificationRecipient($from))return $from;
    return preg_match('/^([^<>]+)\s*<([^<>]+)>$/uD',$from,$match)&&notificationTrim($match[1])!==''&&notificationRecipient($match[2])?$from:'';
}
function notificationOrigin(string $input,bool $localOnlyHttp=false): string {
    $url=parse_url(notificationTrim($input));
    if(!$url||!isset($url['scheme'],$url['host'])||isset($url['user'],$url['pass'])||isset($url['user'])||isset($url['pass'])||isset($url['query'])||isset($url['fragment'])||!in_array($url['path']??'',['','/'],true))return '';
    $scheme=strtolower($url['scheme']);$host=strtolower($url['host']);
    if(!in_array($scheme,['https','http'],true)||$localOnlyHttp&&$scheme==='http'&&!in_array($host,['localhost','127.0.0.1','[::1]'],true))return '';
    $port=$url['port']??null;
    return $scheme.'://'.$host.($port!==null&&!(($scheme==='https'&&$port===443)||($scheme==='http'&&$port===80))?':'.$port:'');
}
function notificationRoutingRecipient(mixed $raw): string {
    return is_string($raw)&&preg_match('//u',$raw)===1&&!preg_match('/[\x00-\x1f\x7f]/',$raw)?notificationRecipient($raw):'';
}
function notificationRecipientCSV(mixed $raw): ?array {
    if(!is_string($raw)||preg_match('//u',$raw)!==1||notificationStringLength($raw)>4096||preg_match('/[\x00-\x1f\x7f]/',$raw))return null;
    $recipients=[];
    foreach(explode(',',$raw) as $part){
        $recipient=notificationRoutingRecipient($part);if($recipient==='')return null;
        if(!in_array($recipient,$recipients,true))$recipients[]=$recipient;
        if(count($recipients)>5)return null;
    }
    return $recipients;
}
/** Test routing belongs only to the public shop; malformed routing never restores real recipients. */
function notificationTestRouting(array $env,?string $workshopId): array {
    $empty=['testRecipient'=>'','testRecipients'=>[],'issue'=>''];
    if($workshopId!==null)return $empty;
    $singleRequested=array_key_exists('MAIL_TEST_RECIPIENT',$env)&&$env['MAIL_TEST_RECIPIENT']!=='';
    $multipleRequested=array_key_exists('MAIL_TEST_RECIPIENTS',$env)&&$env['MAIL_TEST_RECIPIENTS']!=='';
    $single=$singleRequested?notificationRoutingRecipient($env['MAIL_TEST_RECIPIENT']):'';
    if($singleRequested&&$single==='')return [...$empty,'issue'=>'L’adresse de redirection des e-mails de test est invalide.'];
    $recipients=$singleRequested?[$single]:[];
    if($multipleRequested){
        $recipients=notificationRecipientCSV($env['MAIL_TEST_RECIPIENTS']);
        if($recipients===null)return [...$empty,'issue'=>'La liste de redirection des e-mails de test est invalide.'];
        if($singleRequested&&!in_array($single,$recipients,true))return [...$empty,'issue'=>'Les adresses de redirection des e-mails de test sont incompatibles.'];
    }
    return ['testRecipient'=>$recipients[0]??'','testRecipients'=>$recipients,'issue'=>''];
}
function notificationShopRouting(array $env,?string $workshopId): array {
    $empty=['shopRecipients'=>[],'issue'=>''];
    if($workshopId!==null||!array_key_exists('MAIL_SHOP_RECIPIENTS',$env)||$env['MAIL_SHOP_RECIPIENTS']==='')return $empty;
    $recipients=notificationRecipientCSV($env['MAIL_SHOP_RECIPIENTS']);
    return $recipients===null?[...$empty,'issue'=>'La liste des destinataires du magasin est invalide.']:['shopRecipients'=>$recipients,'issue'=>''];
}
function notificationConfiguration(array $env=[],?string $workshopId=null): array {
    $value=static fn($input)=>is_string($input)?notificationTrim($input):'';
    $apiKey=$value($env['RESEND_API_KEY']??null);$from=notificationSender($env['MAIL_FROM']??null);
    $rawReply=$value($env['MAIL_REPLY_TO']??null);$reply=notificationRecipient($rawReply);
    $origin=notificationOrigin($value($env['MAIL_PORTAL_ORIGIN']??($env['APP_ORIGIN']??'')),true);$serviceIssue='';
    if($apiKey===''||notificationStringLength($apiKey)>1024||preg_match('/\s/u',$apiKey))$serviceIssue='La clé du service d’e-mail reste à configurer.';
    elseif(!$from)$serviceIssue='L’adresse d’expédition reste à configurer avec un domaine vérifié.';
    elseif($rawReply!==''&&!$reply)$serviceIssue='L’adresse de réponse est invalide.';
    elseif(!$origin)$serviceIssue='L’adresse de l’espace client reste à configurer.';
    $routing=notificationTestRouting($env,$workshopId);$shopRouting=notificationShopRouting($env,$workshopId);$issue=$routing['issue']?:($shopRouting['issue']?:$serviceIssue);
    return ['configured'=>$issue==='','serviceConfigured'=>$serviceIssue==='','provider'=>'resend','from'=>$from,'replyTo'=>$reply,'portalOrigin'=>$origin,'issue'=>$issue,'apiKey'=>$apiKey,'testRecipient'=>$routing['testRecipient'],'testRecipients'=>$routing['testRecipients'],'shopRecipients'=>$shopRouting['shopRecipients']];
}
function notificationMetadata(array $payload): array {
    if(!array_key_exists('version',$payload)){
        $type=array_search($payload['newStage']??null,REPAIR_STAGE_LABELS,true);$type=is_string($type)?$type:'';
        return ['audience'=>'client','eventType'=>$type,'eventLabel'=>notificationEventLabel($type)?:($payload['newStage']??'')];
    }
    $type=$payload['eventType']??'';$audience=$payload['audience']??'';
    if($payload['version']!==2||!in_array($audience,['client','shop'],true)||!is_string($type)||!notificationEventLabel($type))throw new NotificationError(400,'Message de notification invalide.');
    return ['audience'=>$audience,'eventType'=>$type,'eventLabel'=>notificationEventLabel($type)];
}
function notificationPortalURL(string $origin,?string $workshopId=null,?string $repairId=null): string {
    $origin=notificationOrigin($origin);
    if(!$origin)throw new NotificationError(400,'Origine des notifications invalide.');
    if($workshopId!==null&&!preg_match('/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/D',$workshopId))throw new NotificationError(400,'Atelier des notifications invalide.');
    if($repairId!==null&&!preg_match('/^[A-Za-z0-9_-]{1,120}$/D',$repairId))throw new NotificationError(400,'Dossier des notifications invalide.');
    return $origin.'/'.($workshopId!==null?'?atelier='.$workshopId:'').'#/'.($repairId===null?'espace-client':'repairs/'.$repairId);
}
function notificationTruthy(mixed $value): bool {return $value!==null&&$value!==false&&$value!==0&&$value!==0.0&&$value!=='';}
function notificationRepairEvents(?array $previous,array $repair): array {
    if($previous===null)return ['created'];
    $events=[];$old=$previous['proposal']??null;$proposal=$repair['proposal']??null;
    $same=$proposal!==null&&($old['id']??null)===($proposal['id']??null);
    if($proposal!==null&&!$same)$events[]='proposal-published';
    $decided=$same&&($old['decision']??null)==='pending'&&($proposal['decision']??null)!=='pending';
    if($decided)$events[]='proposal-decided';
    // Closed at the counter: one message about the handover, nothing about a choice left to make.
    $closedInShop=!notificationTruthy($previous['delivery']??null)&&notificationTruthy($repair['delivery']['completedAt']??null);
    if($closedInShop)$events[]='delivery-completed';
    elseif(!notificationTruthy($previous['delivery']??null)&&notificationTruthy($repair['delivery']??null))$events[]='delivery-chosen';
    if(($previous['delivery']['id']??null)===($repair['delivery']['id']??null)&&notificationTruthy($repair['delivery']['completedAt']??null)&&!notificationTruthy($previous['delivery']['completedAt']??null))$events[]='delivery-completed';
    if($same&&!notificationTruthy($old['withdrawal']??null)&&notificationTruthy($proposal['withdrawal']??null))$events[]='withdrawal-requested';
    if($same)foreach(['transferDeclaredAt'=>'return-transfer-declared','returnPaidAt'=>'return-payment-confirmed','returnedAt'=>'return-dispatched','buybackCompletedAt'=>'buyback-completed'] as $field=>$event)if(!notificationTruthy($old[$field]??null)&&notificationTruthy($proposal[$field]??null))$events[]=$event;
    $canonical=static fn($stage)=>$stage==='a-commander'?'attente-pieces':$stage;
    if($canonical($previous['stage']??null)!==$canonical($repair['stage']??null)&&!$decided&&!$closedInShop)$events[]=$canonical($repair['stage']??null);
    return $events;
}
function repairNotifications(array $before,array $after,array $options): array {
    $revision=$after['revision']??null;$now=$options['now']??(int)floor(microtime(true)*1000);$workshopId=$options['workshopId']??null;
    if(!is_int($revision)||$revision<0||$revision>9007199254740991||!is_int($now)||$now<0||$now>9007199254740991)throw new NotificationError(400,'Révision ou date de notification invalide.');
    $clientUrl=notificationPortalURL($options['origin'],$workshopId);$rows=[];
    $index=static fn($values)=>array_column($values,null,'id');
    $oldRepairs=$index($before['repairs']??[]);$oldConsoles=$index($before['consoles']??[]);$oldClients=$index($before['clients']??[]);
    $consoles=$index($after['consoles']??[]);$clients=$index($after['clients']??[]);
    foreach($after['repairs']??[] as $repair){
        $old=$oldRepairs[$repair['id']]??null;if($old!==null&&$old['consoleId']!==$repair['consoleId'])continue;
        $events=notificationRepairEvents($old,$repair);if(!$events)continue;
        $console=$consoles[$repair['consoleId']]??null;$oldConsole=$oldConsoles[$repair['consoleId']]??null;
        if(!$console||empty($console['clientId'])||$oldConsole!==null&&$oldConsole['clientId']!==$console['clientId']||$old!==null&&($oldConsole===null||!isset($oldClients[$console['clientId']])))continue;
        $client=$clients[$console['clientId']]??null;if(!$client)continue;
        $oldStage=($old['stage']??null)==='a-commander'?'attente-pieces':($old['stage']??'');$newStage=$repair['stage']==='a-commander'?'attente-pieces':$repair['stage'];
        if(!isset(REPAIR_STAGE_LABELS[$newStage]))throw new NotificationError(400,'Statut de réparation inconnu.');
        foreach($events as $event)if(!is_string($event)||!notificationEventLabel($event))throw new NotificationError(400,'Statut de réparation inconnu.');
        $common=['clientName'=>$client['name'],'workshopName'=>notificationWorkshopName($after['settings']['workshop'],$workshopId===null),'consoleName'=>trim($console['brand'].' '.$console['model']),'consoleCode'=>$console['code'],'repairCode'=>$repair['code'],'oldStage'=>REPAIR_STAGE_LABELS[$oldStage]??'','newStage'=>REPAIR_STAGE_LABELS[$newStage]];
        foreach($events as $event)foreach(['client','shop'] as $audience){
            $recipient=notificationRecipient($audience==='client'?($client['email']??null):($after['settings']['publicIntake']['email']??null));if(!$recipient)continue;
            $payload=['version'=>2,'audience'=>$audience,'eventType'=>$event,...$common,'portalUrl'=>$audience==='client'?$clientUrl:notificationPortalURL($options['origin'],$workshopId,$repair['id'])];
            if($event==='proposal-decided')$payload['decision']=$repair['proposal']['decision'];
            if($event==='proposal-published'&&isset($repair['proposal']['kind']))$payload['proposalKind']=$repair['proposal']['kind'];
            if($event==='return-dispatched'&&isset($repair['proposal']['tracking']))$payload['tracking']=$repair['proposal']['tracking'];
            if(str_starts_with($event,'delivery-'))$payload['deliveryMethod']=$repair['delivery']['method'];
            if($event==='delivery-completed'&&$repair['delivery']['method']==='shipping'&&isset($repair['delivery']['tracking']))$payload['tracking']=$repair['delivery']['tracking'];
            $rows[]=['id'=>($workshopId!==null?$workshopId.':':'').'repair-event:'.$revision.':'.$repair['id'].':'.$event.':'.$audience,'client_id'=>$client['id'],'console_id'=>$console['id'],'repair_id'=>$repair['id'],'recipient'=>$recipient,'payload'=>json_encode($payload,JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES|JSON_THROW_ON_ERROR),'created_at'=>$now,'next_attempt_at'=>$now];
        }
    }
    return $rows;
}
// Reminders for requests whose device has not reached the workshop (public
// RépaRapid workshop only). Fixed ids: a reminder is queued once.
const DEVICE_REMINDER_DAY_MS=86400000;
const DEVICE_REMINDERS=[['number'=>1,'afterDays'=>3,'untilDays'=>7],['number'=>2,'afterDays'=>7,'untilDays'=>11]];
function deviceReminderNotifications(array $store,array $options): array {
    $now=$options['now']??(int)floor(microtime(true)*1000);
    if(!is_int($now)||$now<0||$now>9007199254740991)throw new NotificationError(400,'Date de notification invalide.');
    $clientUrl=notificationPortalURL($options['origin']);$rows=[];
    $consoles=array_column($store['consoles']??[],null,'id');$clients=array_column($store['clients']??[],null,'id');
    foreach($store['repairs']??[] as $repair){
        if(($repair['stage']??null)!=='attente-envoi'||notificationTruthy($repair['onlineOrder']??null))continue;
        $createdAt=is_string($repair['createdAt']??null)?strtotime($repair['createdAt']):false;
        if($createdAt===false)continue;$created=$createdAt*1000;if($created>$now)continue;$age=$now-$created;
        $reminder=null;foreach(DEVICE_REMINDERS as $item)if($age>=$item['afterDays']*DEVICE_REMINDER_DAY_MS&&$age<$item['untilDays']*DEVICE_REMINDER_DAY_MS){$reminder=$item;break;}
        $console=$consoles[$repair['consoleId']??'']??null;$client=!empty($console['clientId'])?($clients[$console['clientId']]??null):null;
        $recipient=$client?notificationRecipient($client['email']??null):'';
        if($reminder===null||$recipient==='')continue;
        $payload=['version'=>2,'audience'=>'client','eventType'=>'device-reminder','clientName'=>$client['name'],'workshopName'=>notificationWorkshopName($store['settings']['workshop']??'',true),'consoleName'=>trim(($console['brand']??'').' '.($console['model']??'')),'consoleCode'=>$console['code'],'repairCode'=>$repair['code'],'oldStage'=>'','newStage'=>REPAIR_STAGE_LABELS['attente-envoi'],'portalUrl'=>$clientUrl];
        $rows[]=['id'=>'device-reminder:'.$reminder['number'].':'.$repair['id'].':client','client_id'=>$client['id'],'console_id'=>$console['id'],'repair_id'=>$repair['id'],'recipient'=>$recipient,'payload'=>json_encode($payload,JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES|JSON_THROW_ON_ERROR),'created_at'=>$now,'next_attempt_at'=>$now];
    }
    return $rows;
}
function notificationLine(mixed $value): string {return notificationTrim(preg_replace('/[\x00-\x1f\x7f]+/u',' ',is_scalar($value)?(string)$value:''));}
function notificationWorkshopName(mixed $name,bool $root): mixed {return $root&&notificationLine($name)==='La Clinique Rétro'?'RépaRapid · Maxxi Games':$name;}
function notificationEsc(mixed $value): string {return htmlspecialchars(notificationLine($value),ENT_QUOTES|ENT_SUBSTITUTE|ENT_HTML5,'UTF-8');}
function notificationValidatedURL(string $input,string $audience): array {
    $url=parse_url($input);if(!$url||!isset($url['scheme'],$url['host'])||isset($url['user'])||isset($url['pass'])||!in_array($url['path']??'',['','/'],true))throw new NotificationError(400,'Lien de suivi invalide.');
    $origin=notificationOrigin($url['scheme'].'://'.$url['host'].(isset($url['port'])?':'.$url['port']:''));
    if(!$origin)throw new NotificationError(400,'Lien de suivi invalide.');
    $query=[];parse_str($url['query']??'',$query);$workshop=$query['atelier']??null;$repairId=null;
    if($audience==='shop'){if(!preg_match('/^\/repairs\/([A-Za-z0-9_-]{1,120})$/D',$url['fragment']??'',$match))throw new NotificationError(400,'Lien de suivi invalide.');$repairId=$match[1];}
    if($workshop!==null&&!is_string($workshop))throw new NotificationError(400,'Lien de suivi invalide.');
    $href=$origin.'/'.(array_key_exists('query',$url)?'?'.$url['query']:'').(array_key_exists('fragment',$url)?'#'.$url['fragment']:'');
    if(notificationPortalURL($origin,$workshop?:null,$repairId)!==$href)throw new NotificationError(400,'Lien de suivi invalide.');
    return ['origin'=>$origin,'href'=>$href,'root'=>$workshop===null];
}
function renderRepairNotification(array $payload): array {
    $metadata=notificationMetadata($payload);$audience=$metadata['audience'];$event=$metadata['eventType'];$label=notificationLine($metadata['eventLabel']);
    $message=[];foreach(['workshopName','consoleName','clientName','consoleCode','repairCode','oldStage','newStage'] as $field)$message[$field]=notificationLine($payload[$field]??'');
    $url=notificationValidatedURL(is_string($payload['portalUrl']??null)?$payload['portalUrl']:'',$audience);
    $message['workshopName']=notificationWorkshopName($message['workshopName'],$url['root']);
    if(!array_key_exists('version',$payload)){
        $subject=$message['workshopName'].' · '.$message['consoleName'].' : '.$message['newStage'];
        $text=implode("\n",['Bonjour '.$message['clientName'].',','','Le statut de la réparation de votre '.$message['consoleName'].' ('.$message['consoleCode'].') a changé.','Dossier : '.$message['repairCode'],'Ancien statut : '.$message['oldStage'],'Nouveau statut : '.$message['newStage'],'','Consultez le suivi de vos consoles dans votre espace client : '.$url['href'],'Si vous ne disposez pas encore d’un accès, contactez l’atelier.','','À bientôt,','L’équipe de '.$message['workshopName']]);
        return ['subject'=>$subject,'text'=>$text,'html'=>notificationEmail([...$message,'subject'=>$subject,'greeting'=>'Bonjour '.$message['clientName'].',','eventLabel'=>$message['newStage'],'description'=>'La réparation de votre '.$message['consoleName'].' a changé de statut. Précédemment : '.$message['oldStage'].'.','audience'=>'client','tracking'=>'','url'=>$url,'eventType'=>$event,'accessNote'=>'Si vous ne disposez pas encore d’un accès, contactez l’atelier.'])];
    }
    $description=notificationDescription($event,$payload);
    $greeting=$audience==='client'?'Bonjour '.$message['clientName'].',':'Bonjour,';
    $action=$audience==='client'?'Consulter mon espace client':'Consulter le dossier';
    $tracking=($event==='return-dispatched'||$event==='delivery-completed'&&($payload['deliveryMethod']??null)==='shipping')&&notificationLine($payload['tracking']??'')!==''?'Suivi du retour : '.notificationLine($payload['tracking']):'';
    $subject=$message['workshopName'].' · '.$message['consoleName'].' : '.$label;
    $lines=[$greeting,'',$message['consoleName'].' ('.$message['consoleCode'].') · Dossier '.$message['repairCode']];
    if($audience==='shop')$lines[]='Client : '.$message['clientName'];$lines[]=$label;
    if(array_key_exists($event,REPAIR_STAGE_LABELS))$lines[]='Nouveau statut : '.$label;
    $lines[]=$description;if($tracking!=='')$lines[]=$tracking;
    if(notificationShowsHandoff(['audience'=>$audience,'eventType'=>$event,'newStage'=>notificationLine($payload['newStage']??'')],$url['root']))array_push($lines,'',...notificationHandoffLines());
    array_push($lines,'',$action.' : '.$url['href'],'','L’équipe de '.$message['workshopName']);
    return ['subject'=>$subject,'text'=>implode("\n",$lines),'html'=>notificationEmail([...$message,...$payload,'workshopName'=>$message['workshopName'],'subject'=>$subject,'greeting'=>$greeting,'eventLabel'=>$label,'description'=>$description,'audience'=>$audience,'tracking'=>$tracking,'url'=>$url,'eventType'=>$event])];
}
function notificationDescription(string $event,array $payload): string {
    if(str_starts_with($event,'delivery-')&&!in_array($payload['deliveryMethod']??null,['pickup','shipping'],true))throw new NotificationError(400,'Message de récupération invalide.');
    $description=match($event){
        'created'=>($payload['newStage']??null)===REPAIR_STAGE_LABELS['attente-envoi']?'La demande de réparation est enregistrée. La console peut être déposée en boutique ou envoyée par colis avec sa fiche d’envoi.':'Le dossier de réparation est enregistré. Consultez son suivi pour connaître les prochaines étapes.',
        'attente-envoi'=>'Imprimez la fiche et préparez le colis selon les consignes d’envoi du dossier.',
        'reception'=>'La console est bien arrivée à l’atelier.','diagnostic'=>'L’atelier analyse la console avant de publier sa proposition.',
        'attente-pieces'=>'L’atelier attend les pièces nécessaires à la suite de la réparation.','reparation'=>'L’intervention sur la console est en cours.',
        'tests'=>'Le fonctionnement de la console est en cours de contrôle.','terminee'=>'La réparation est terminée. Le client peut maintenant choisir le retrait en magasin ou l’envoi inclus dans son espace.',
        'irreparable'=>'La console est déclarée irréparable. Consultez le dossier et les options proposées par l’atelier.','abandonnee'=>'L’intervention est clôturée. Consultez le dossier pour connaître la suite avec l’atelier.',
        'proposal-published'=>($payload['proposalKind']??null)==='unrepairable'?'Le diagnostic indique que la console est irréparable. Consultez les choix proposés dans le dossier.':'Le diagnostic et le devis sont disponibles. Consultez la proposition dans le dossier pour choisir la suite.',
        'proposal-decided'=>match($payload['decision']??null){'repair'=>'La réparation proposée est acceptée.','return'=>'Le retour de la console est demandé.','buyback'=>'Le rachat pour pièces proposé est accepté.',default=>''},
        'return-transfer-declared'=>'Le client déclare avoir effectué le virement des frais de retour. Sa réception doit être confirmée par le magasin.',
        'return-payment-confirmed'=>'Le magasin confirme avoir reçu le virement des frais de retour.','return-dispatched'=>'Le magasin a expédié le retour de la console.','buyback-completed'=>'Le magasin a finalisé le rachat pour pièces accepté.',
        'delivery-chosen'=>($payload['deliveryMethod']??null)==='pickup'?'Le client a choisi le retrait de sa console en magasin.':'Le client a choisi l’envoi inclus de sa console réparée. Le magasin peut préparer le colis ; l’adresse confirmée reste dans le dossier privé.',
        'delivery-completed'=>($payload['deliveryMethod']??null)==='pickup'?'Le magasin confirme avoir remis la console au client.':'Le magasin confirme l’expédition incluse de la console réparée.',
        'device-reminder'=>'L’atelier n’a pas encore reçu l’appareil de cette demande de réparation. Il peut être déposé en boutique ou envoyé par colis avec sa fiche d’envoi.',
        'withdrawal-requested'=>'Le client a notifié sa rétractation du contrat de réparation. La déclaration et son accusé sont enregistrés dans le dossier. Contactez le magasin pour organiser les suites et tout remboursement légalement dû.',default=>'',
    };
    if($description==='')throw new NotificationError(400,'Message de notification invalide.');return $description;
}
function notificationPreview(array $query): array {
    if(array_diff(array_keys($query),['event','audience','variant']))throw new NotificationError(400,'Aperçu d’e-mail invalide.');
    $event=$query['event']??null;$audience=$query['audience']??null;
    if(!is_string($event)||!notificationEventLabel($event)||!in_array($audience,['client','shop'],true))throw new NotificationError(400,'Aperçu d’e-mail invalide.');
    $map=[
        'created'=>[['key'=>'request','label'=>'Demande depuis le site'],['key'=>'workshop','label'=>'Dossier créé à l’atelier']],
        'proposal-published'=>[['key'=>'repairable','label'=>'Console réparable'],['key'=>'unrepairable','label'=>'Console irréparable']],
        'proposal-decided'=>[['key'=>'repair','label'=>'Réparation acceptée'],['key'=>'return','label'=>'Retour demandé'],['key'=>'buyback','label'=>'Rachat accepté']],
        'return-dispatched'=>[['key'=>'tracked','label'=>'Avec suivi de colis'],['key'=>'untracked','label'=>'Sans suivi renseigné']],
        'delivery-chosen'=>[['key'=>'pickup','label'=>'Retrait en magasin'],['key'=>'shipping','label'=>'Envoi inclus']],
        'delivery-completed'=>[['key'=>'pickup','label'=>'Console remise'],['key'=>'shipping','label'=>'Console expédiée']],
    ];
    $variants=$map[$event]??[['key'=>'default','label'=>'Exemple']];$variant=$query['variant']??$variants[0]['key'];
    if(!is_string($variant)||!in_array($variant,array_column($variants,'key'),true))throw new NotificationError(400,'Aperçu d’e-mail invalide.');
    $stage=REPAIR_STAGE_LABELS[$event]??REPAIR_STAGE_LABELS[$event==='created'&&$variant==='request'?'attente-envoi':($event==='proposal-published'||$event==='proposal-decided'&&$variant==='repair'?'diagnostic':(str_starts_with($event,'delivery-')?'terminee':'reception'))];
    $payload=['version'=>2,'eventType'=>$event,'audience'=>$audience,'workshopName'=>'RépaRapid · Maxxi Games','clientName'=>'Camille Exemple','consoleName'=>'Sony PlayStation 5','consoleCode'=>'CON-EXEMPLE','repairCode'=>'REP-EXEMPLE','oldStage'=>REPAIR_STAGE_LABELS['reception'],'newStage'=>$stage,'portalUrl'=>'https://reparapid.example.invalid/#/'.($audience==='client'?'espace-client':'repairs/dossier-exemple')];
    if($event==='proposal-published')$payload['proposalKind']=$variant==='unrepairable'?'unrepairable':'repair';
    if($event==='proposal-decided')$payload['decision']=$variant;
    if($event==='return-dispatched'&&$variant==='tracked')$payload['tracking']='EXEMPLE-SUIVI';
    if(str_starts_with($event,'delivery-'))$payload['deliveryMethod']=$variant;
    if($event==='delivery-completed'&&$variant==='shipping')$payload['tracking']='EXEMPLE-SUIVI';
    return ['eventType'=>$event,'eventLabel'=>notificationEventLabel($event),'audience'=>$audience,'variant'=>$variant,'variants'=>$variants,...renderRepairNotification($payload),'recipient'=>$audience==='client'?'camille@example.invalid':'magasin@example.invalid','sender'=>'RépaRapid <expediteur@example.invalid>','sample'=>true];
}

require_once __DIR__.'/NotificationEmail.php';

/** Durable outbox. Call enqueue inside the same transaction as the Store CAS. */
final class NotificationService {
    private \Closure $clock;
    private \Closure $transport;
    private const LEASE_MS=60000;
    private const RETRY_WINDOW_MS=23*60*60*1000;
    private const MAX_ATTEMPTS=6;
    private const ERRORS=[
        'invalid'=>'Le message de notification est invalide.',
        'unavailable'=>'Le service d’e-mail est momentanément indisponible.',
        'timeout'=>'Le service d’e-mail n’a pas répondu à temps.',
        'limited'=>'La limite d’envoi est atteinte. Une nouvelle tentative est prévue.',
        'rejected'=>'L’envoi a été refusé par le service d’e-mail. Vérifiez sa configuration.',
        'confirmation'=>'Le service d’e-mail n’a pas confirmé l’envoi.',
        'exhausted'=>'L’e-mail n’a pas pu être envoyé après plusieurs tentatives.',
        'expired'=>'Le délai de nouvelle tentative est dépassé. L’envoi reste à vérifier.',
        'recipient'=>'Le client ou le destinataire de cette réparation a changé.',
        'paused'=>'Les notifications ont été mises en pause.',
        'restored'=>'L’atelier a été restauré ou réinitialisé.',
        'preference'=>'Cet e-mail a été désactivé dans les préférences de notification.',
    ];
    public function __construct(private PDO $pdo,private array $config,private string $workshopKey='root',?callable $transport=null,?callable $clock=null) {
        if($workshopKey!=='root'&&!preg_match('/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/D',$workshopKey))throw new RuntimeException('Atelier des notifications invalide.');
        $this->clock=\Closure::fromCallable($clock??static fn()=>(int)floor(microtime(true)*1000));
        $this->transport=\Closure::fromCallable($transport??self::send(...));
    }
    private function query(string $sql,array $parameters=[]): \PDOStatement {$q=$this->pdo->prepare($sql);$q->execute($parameters);return $q;}
    private function lockSuffix(): string {return $this->pdo->getAttribute(PDO::ATTR_DRIVER_NAME)==='mysql'?' FOR UPDATE':'';}
    private function atomic(callable $work): mixed {
        if($this->pdo->inTransaction())return $work();
        $this->pdo->beginTransaction();try{$result=$work();$this->pdo->commit();return $result;}catch(Throwable $error){if($this->pdo->inTransaction())$this->pdo->rollBack();throw $error;}
    }
    private function authorize(callable $guard): void {
        if($guard()===false)throw new NotificationError(401,'Votre session a expiré. Reconnectez-vous.');
    }
    private function preferences(bool $lock=false): array {
        $settings=$this->query('SELECT enabled FROM rp_notification_settings WHERE workshop_id=?'.($lock?$this->lockSuffix():''),[$this->workshopKey])->fetch(PDO::FETCH_ASSOC);
        $row=$this->query('SELECT payload FROM rp_notification_preferences WHERE workshop_id=?',[$this->workshopKey])->fetch(PDO::FETCH_ASSOC);
        try{$preferences=normalizeNotificationPreferences(json_decode($row['payload']??'{}',true,512,JSON_THROW_ON_ERROR));}catch(Throwable){$preferences=normalizeNotificationPreferences();}
        return ['enabled'=>(bool)($settings['enabled']??false),'preferences'=>$preferences];
    }
    private function enabled(array $state,array $payload): bool {
        if(!$state['enabled'])return false;
        try{$meta=notificationMetadata($payload);}catch(Throwable){return true;}
        return ($state['preferences'][$meta['audience']][$meta['eventType']]??true)!==false;
    }
    private function payload(array $row): ?array {
        try{$value=json_decode($row['payload'],true,512,JSON_THROW_ON_ERROR);return is_array($value)&&(!array_is_list($value)||$value===[])?$value:null;}catch(Throwable){return null;}
    }
    public function enqueue(array $before,array $after): int {
        if(!$this->pdo->inTransaction())throw new RuntimeException('Les notifications doivent être enregistrées dans la transaction du dossier.');
        if(!($this->config['configured']??false))return 0;
        $state=$this->preferences(true);if(!$state['enabled'])return 0;
        $events=repairNotifications($before,$after,['origin'=>$this->config['portalOrigin'],'workshopId'=>$this->workshopKey==='root'?null:$this->workshopKey,'now'=>($this->clock)()]);
        $count=0;$insert=$this->pdo->getAttribute(PDO::ATTR_DRIVER_NAME)==='mysql'?'INSERT IGNORE':'INSERT OR IGNORE';
        foreach($events as $row){if(!$this->enabled($state,json_decode($row['payload'],true,512,JSON_THROW_ON_ERROR)))continue;
            $count+=$this->query($insert.' INTO rp_repair_notifications (workshop_id,id,client_id,console_id,repair_id,recipient,payload,created_at,next_attempt_at,error) VALUES (?,?,?,?,?,?,?,?,?,?)',[$this->workshopKey,$row['id'],$row['client_id'],$row['console_id'],$row['repair_id'],$row['recipient'],$row['payload'],$row['created_at'],$row['next_attempt_at'],''])->rowCount();
        }
        return $count;
    }
    /** Queues reminder rows built by deviceReminderNotifications(); duplicates are ignored. */
    public function enqueueReminders(array $rows): int {
        if(!($this->config['configured']??false)||$this->workshopKey!=='root'||!$rows)return 0;
        return $this->atomic(function()use($rows){
            $state=$this->preferences(true);if(!$state['enabled'])return 0;
            $count=0;$insert=$this->pdo->getAttribute(PDO::ATTR_DRIVER_NAME)==='mysql'?'INSERT IGNORE':'INSERT OR IGNORE';
            foreach($rows as $row){if(!$this->enabled($state,json_decode($row['payload'],true,512,JSON_THROW_ON_ERROR)))continue;
                $count+=$this->query($insert.' INTO rp_repair_notifications (workshop_id,id,client_id,console_id,repair_id,recipient,payload,created_at,next_attempt_at,error) VALUES (?,?,?,?,?,?,?,?,?,?)',[$this->workshopKey,$row['id'],$row['client_id'],$row['console_id'],$row['repair_id'],$row['recipient'],$row['payload'],$row['created_at'],$row['next_attempt_at'],''])->rowCount();
            }
            return $count;
        });
    }
    private function cancelDisabled(): int {
        return $this->atomic(function(){
            $state=$this->preferences(true);$count=0;$cursor='';
            do {
                $rows=$this->query("SELECT id,payload FROM rp_repair_notifications WHERE workshop_id=? AND status='pending' AND id>? ORDER BY id LIMIT 200".$this->lockSuffix(),[$this->workshopKey,$cursor])->fetchAll(PDO::FETCH_ASSOC);
                foreach($rows as $row){$cursor=$row['id'];if($this->enabled($state,$this->payload($row)??[]))continue;
                    $count+=$this->query("UPDATE rp_repair_notifications SET status='cancelled',claim_token='',lease_until=0,error=? WHERE workshop_id=? AND id=? AND status='pending'",[self::ERRORS[$state['enabled']?'preference':'paused'],$this->workshopKey,$row['id']])->rowCount();
                }
            }while(count($rows)===200);
            return $count;
        });
    }
    private function claim(int $now): ?array {
        return $this->atomic(function()use($now){
            $state=$this->preferences(true);if(!$state['enabled'])return null;
            $active=$this->query("SELECT id FROM rp_repair_notifications WHERE workshop_id=? AND status='pending' AND claim_token<>'' AND lease_until>? LIMIT 1",[$this->workshopKey,$now])->fetchColumn();
            if($active!==false)return null;
            $row=$this->query("SELECT * FROM rp_repair_notifications WHERE workshop_id=? AND status='pending' AND next_attempt_at<=? AND lease_until<=? ORDER BY created_at,id LIMIT 1".$this->lockSuffix(),[$this->workshopKey,$now,$now])->fetch(PDO::FETCH_ASSOC);
            if(!$row)return null;$token=rtrim(strtr(base64_encode(random_bytes(32)),'+/','-_'),'=');
            $changed=$this->query("UPDATE rp_repair_notifications SET claim_token=?,lease_until=? WHERE workshop_id=? AND id=? AND status='pending' AND lease_until<=?",[$token,$now+self::LEASE_MS,$this->workshopKey,$row['id'],$now])->rowCount();
            if(!$changed)return null;$row['claim_token']=$token;$row['lease_until']=$now+self::LEASE_MS;return $row;
        });
    }
    private function finish(array $row,string $status,string $error='',?int $next=null,?int $sentAt=null,string $providerId=''): bool {
        return $this->query("UPDATE rp_repair_notifications SET status=?,error=?,next_attempt_at=?,sent_at=?,provider_id=?,claim_token='',lease_until=0 WHERE workshop_id=? AND id=? AND status='pending' AND claim_token=?",[$status,$error,$next??($this->clock)(),$sentAt,$providerId,$this->workshopKey,$row['id'],$row['claim_token']])->rowCount()>0;
    }
    private function retryRow(array $row,string $error,array &$counts): void {
        $now=($this->clock)();$expired=$now-(int)$row['created_at']>=self::RETRY_WINDOW_MS;
        if((int)$row['attempts']>=self::MAX_ATTEMPTS||$expired){if($this->finish($row,'failed',self::ERRORS[$expired?'expired':'exhausted']))$counts['failed']++;return;}
        $delay=min(3600000,60000*2**max(0,(int)$row['attempts']-1));
        if($this->finish($row,'pending',$error,min($now+$delay,(int)$row['created_at']+self::RETRY_WINDOW_MS)))$counts['pending']++;
    }
    private function owns(array $store,array $row,array $payload): bool {
        $clients=array_column($store['clients']??[],null,'id');$consoles=array_column($store['consoles']??[],null,'id');$repairs=array_column($store['repairs']??[],null,'id');
        $client=$clients[$row['client_id']]??null;$console=$consoles[$row['console_id']]??null;$repair=$repairs[$row['repair_id']]??null;
        $audience=notificationMetadata($payload)['audience'];$recipient=$audience==='shop'?($store['settings']['publicIntake']['email']??null):($client['email']??null);
        // A reminder is pointless once the device has arrived or the request moved on.
        $stillAwaited=notificationMetadata($payload)['eventType']!=='device-reminder'||($repair['stage']??null)==='attente-envoi';
        return $client!==null&&notificationRecipient($recipient)===$row['recipient']&&($console['clientId']??null)===$row['client_id']&&($repair['consoleId']??null)===$row['console_id']&&$stillAwaited;
    }
    private function authorizeAttempt(array $row,array $store,int $now): bool {
        return $this->atomic(function()use($row,$store,$now){
            // Same lock order as Store mutation + enqueue. Locking reads use the
            // current revision, never an older repeatable-read snapshot.
            $revision=$this->query('SELECT revision FROM rp_workshop WHERE workshop_id=?'.$this->lockSuffix(),[$this->workshopKey])->fetchColumn();
            if($revision===false||(int)$revision!==$store['revision'])return false;
            $state=$this->preferences(true);if(!$this->enabled($state,$this->payload($row)??[]))return false;
            return $this->query("UPDATE rp_repair_notifications SET attempts=attempts+1 WHERE workshop_id=? AND id=? AND status='pending' AND claim_token=? AND lease_until>? AND EXISTS (SELECT 1 FROM rp_workshop WHERE workshop_id=? AND revision=?)",[$this->workshopKey,$row['id'],$row['claim_token'],$now+10000,$this->workshopKey,$store['revision']])->rowCount()>0;
        });
    }
    public function deliver(callable $readStore,int $limit=5): array {
        $counts=['claimed'=>0,'sent'=>0,'failed'=>0,'cancelled'=>0,'pending'=>0];if(!($this->config['configured']??false))return $counts;
        for($index=0;$index<max(0,min(20,$limit));$index++){
            $counts['cancelled']+=$this->cancelDisabled();$row=$this->claim(($this->clock)());if($row===null)break;$counts['claimed']++;
            $payload=$this->payload($row);
            try{if($payload===null||notificationRecipient($row['recipient'])==='')throw new RuntimeException('Invalid payload');$message=renderRepairNotification($payload);if($message['subject']===''||$message['text']===''||$message['html']==='')throw new RuntimeException('Invalid message');}
            catch(Throwable){if($this->finish($row,'failed',self::ERRORS['invalid']))$counts['failed']++;continue;}
            try{$store=$readStore();if(!is_array($store)||!is_int($store['revision']??null)||$store['revision']<0)throw new RuntimeException('Invalid store');}
            catch(Throwable){if($this->finish($row,'pending',self::ERRORS['unavailable'],($this->clock)()+60000))$counts['pending']++;break;}
            if(!$this->owns($store,$row,$payload)){if($this->finish($row,'cancelled',self::ERRORS['recipient']))$counts['cancelled']++;continue;}
            $now=($this->clock)();
            if((int)$row['attempts']>=self::MAX_ATTEMPTS||((int)$row['attempts']>0&&$now-(int)$row['created_at']>=self::RETRY_WINDOW_MS)){if($this->finish($row,'failed',self::ERRORS[(int)$row['attempts']>=self::MAX_ATTEMPTS?'exhausted':'expired']))$counts['failed']++;continue;}
            if(!$this->authorizeAttempt($row,$store,$now)){
                $counts['cancelled']+=$this->cancelDisabled();$this->query("UPDATE rp_repair_notifications SET claim_token='',lease_until=0 WHERE workshop_id=? AND id=? AND claim_token=? AND status='pending'",[$this->workshopKey,$row['id'],$row['claim_token']]);break;
            }
            $row['attempts']=(int)$row['attempts']+1;
            $testRecipients=($this->config['testRecipients']??[])?:(!empty($this->config['testRecipient'])?[$this->config['testRecipient']]:[]);
            $shopRecipients=$this->config['shopRecipients']??[];
            $to=$testRecipients?:((notificationMetadata($payload)['audience']==='shop'&&$shopRecipients)?$shopRecipients:[$row['recipient']]);
            $body=['from'=>$this->config['from'],'to'=>$to,'subject'=>$message['subject'],'html'=>$message['html'],'text'=>$message['text']];if($this->config['replyTo'])$body['reply_to']=$this->config['replyTo'];
            try{
                $response=($this->transport)(['url'=>'https://api.resend.com/emails','headers'=>['Content-Type'=>'application/json','Authorization'=>'Bearer '.$this->config['apiKey'],'Idempotency-Key'=>$row['id']],'body'=>$body]);
                $status=(int)($response['status']??0);$data=$response['data']??null;
                if($status===409){if(($data['name']??null)==='concurrent_idempotent_requests')$this->retryRow($row,self::ERRORS['unavailable'],$counts);elseif($this->finish($row,'failed',self::ERRORS['rejected']))$counts['failed']++;}
                elseif($status===429||$status>=500||$status===408||$status===0)$this->retryRow($row,self::ERRORS[$status===429?'limited':'unavailable'],$counts);
                elseif($status<200||$status>=300){if($this->finish($row,'failed',self::ERRORS['rejected']))$counts['failed']++;}
                elseif(!is_array($data)||!is_string($data['id']??null)||!preg_match('/^[A-Za-z0-9_-]{1,256}$/D',$data['id']))$this->retryRow($row,self::ERRORS['confirmation'],$counts);
                elseif($this->finish($row,'sent','',null,($this->clock)(),$data['id']))$counts['sent']++;
            }catch(Throwable $error){$this->retryRow($row,self::ERRORS[$error->getCode()===28?'timeout':'unavailable'],$counts);}
        }
        return $counts;
    }
    public function status(?string $clientId=null,?callable $readStore=null): array {
        $state=$this->preferences();$where='workshop_id=?';$parameters=[$this->workshopKey];
        if($clientId!==null){
            $safe="CASE WHEN JSON_VALID(payload) THEN payload ELSE '{}' END";
            $audience=$this->pdo->getAttribute(PDO::ATTR_DRIVER_NAME)==='mysql'?"NULLIF(JSON_UNQUOTE(JSON_EXTRACT(($safe),'$.audience')),'null')":"JSON_EXTRACT(($safe),'$.audience')";
            $where.=" AND client_id=? AND COALESCE($audience,'client')='client'";$parameters[]=$clientId;
        }
        $counts=['pending'=>0,'sent'=>0,'failed'=>0,'cancelled'=>0];
        foreach($this->query('SELECT status,COUNT(*) AS total FROM rp_repair_notifications WHERE '.$where.' GROUP BY status',$parameters)->fetchAll(PDO::FETCH_ASSOC) as $row)if(array_key_exists($row['status'],$counts))$counts[$row['status']]=(int)$row['total'];
        $rows=$this->query('SELECT * FROM rp_repair_notifications WHERE '.$where.' ORDER BY created_at DESC,id DESC LIMIT 20',$parameters)->fetchAll(PDO::FETCH_ASSOC);
        $recent=[];foreach($rows as $row){
            $payload=$this->payload($row)??[];try{$metadata=notificationMetadata($payload);}catch(Throwable){$metadata=['audience'=>($payload['audience']??null)==='shop'?'shop':'client','eventType'=>'','eventLabel'=>''];}
            $recent[]=['id'=>$row['id'],'clientId'=>$row['client_id'],'consoleId'=>$row['console_id'],'repairId'=>$row['repair_id'],'to'=>$row['recipient'],...$metadata,
                'consoleName'=>is_string($payload['consoleName']??null)?$payload['consoleName']:'','repairCode'=>is_string($payload['repairCode']??null)?$payload['repairCode']:'','stage'=>is_string($payload['newStage']??null)?$payload['newStage']:'','status'=>$row['status'],'attempts'=>(int)$row['attempts'],'createdAt'=>(int)$row['created_at'],'sentAt'=>$row['sent_at']===null?null:(int)$row['sent_at'],'error'=>$row['error']===''?'':(in_array($row['error'],self::ERRORS,true)?$row['error']:'Une erreur est survenue lors de l’envoi.')];
        }
        if($readStore!==null)$store=$readStore();else{$row=$this->query('SELECT data FROM rp_workshop WHERE workshop_id=?',[$this->workshopKey])->fetch(PDO::FETCH_ASSOC);try{$store=json_decode($row['data']??'{}',true,512,JSON_THROW_ON_ERROR);}catch(Throwable){$store=[];}}
        $shop=notificationRecipient($store['settings']['publicIntake']['email']??null);
        return ['configured'=>(bool)($this->config['configured']??false),'provider'=>'resend','sender'=>$this->config['from']??'','replyTo'=>$this->config['replyTo']??'','issue'=>$this->config['issue']??'','enabled'=>$state['enabled'],'counts'=>$counts,'testRecipient'=>$this->config['testRecipient']??'','testRecipients'=>($this->config['testRecipients']??[])?:(!empty($this->config['testRecipient'])?[$this->config['testRecipient']]:[]),'events'=>notificationEvents(),'preferences'=>$state['preferences'],'shopRecipient'=>$shop,'shopRecipients'=>($this->config['shopRecipients']??[])?:($shop!==''?[$shop]:[]),'shopRecipientMissing'=>$shop==='','recent'=>$recent];
    }
    public function updatePreferences(array $body,callable $guard,?callable $readStore=null): array {
        if(!$body||array_diff(array_keys($body),['enabled','preferences'])||array_key_exists('enabled',$body)&&!is_bool($body['enabled']))throw new NotificationError(400,'Activation des notifications invalide.');
        $preferences=array_key_exists('preferences',$body)?validateNotificationPreferences($body['preferences']):null;
        if(($body['enabled']??null)===true&&!($this->config['configured']??false))throw new NotificationError(503,'Configurez le service d’e-mail et l’expéditeur avant d’activer les notifications.');
        $this->atomic(function()use($body,$guard,$preferences){$this->authorize($guard);$this->preferences(true);$this->authorize($guard);if(array_key_exists('enabled',$body))$this->query('UPDATE rp_notification_settings SET enabled=? WHERE workshop_id=?',[$body['enabled']?1:0,$this->workshopKey]);if($preferences!==null)$this->query('UPDATE rp_notification_preferences SET payload=? WHERE workshop_id=?',[json_encode($preferences,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR),$this->workshopKey]);$this->cancelDisabled();});
        return $this->status(null,$readStore);
    }
    public function retry(array $body,callable $guard): array {
        $id=is_string($body['id']??null)?$body['id']:'';$scoped=preg_replace('/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}:/','',$id);
        $legacy=preg_match('/^repair-status:\d{1,10}:[A-Za-z0-9_-]{1,120}$/D',$scoped);
        $event=preg_match('/^repair-event:\d{1,10}:[A-Za-z0-9_-]{1,120}:([a-z-]+):(client|shop)$/D',$scoped,$match)&&notificationEventLabel($match[1]);
        if(!$legacy&&!$event)throw new NotificationError(400,'Notification invalide.');
        if(!($this->config['configured']??false))throw new NotificationError(503,'Le service d’e-mail doit être configuré.');
        $changed=$this->atomic(function()use($id,$guard){$this->authorize($guard);$state=$this->preferences(true);$row=$this->query("SELECT * FROM rp_repair_notifications WHERE workshop_id=? AND id=? AND status='failed'".$this->lockSuffix(),[$this->workshopKey,$id])->fetch(PDO::FETCH_ASSOC);$this->authorize($guard);$now=($this->clock)();if(!$row||(int)$row['created_at']<=$now-self::RETRY_WINDOW_MS||!$this->enabled($state,$this->payload($row)??[]))return false;return $this->query("UPDATE rp_repair_notifications SET status='pending',attempts=0,next_attempt_at=?,claim_token='',lease_until=0,error='' WHERE workshop_id=? AND id=? AND status='failed'",[$now,$this->workshopKey,$id])->rowCount()>0;});
        if(!$changed)throw new NotificationError(409,'Cet envoi ne peut pas être relancé. Vérifiez son état et l’activation des notifications.');return ['ok'=>true];
    }
    /** Immediate mail outside the dossier queue (password links), through the same transport. */
    public static function transmit(array $request,?callable $transport=null): array {return $transport===null?self::send($request):$transport($request);}
    /** Fixed destination, no redirects and certificate verification always enabled. */
    private static function send(array $request): array {
        if(!function_exists('curl_init'))throw new RuntimeException('Le transport d’e-mail est indisponible.');
        $handle=curl_init('https://api.resend.com/emails');$headers=[];foreach($request['headers'] as $name=>$value)$headers[]=$name.': '.$value;
        curl_setopt_array($handle,[CURLOPT_POST=>true,CURLOPT_POSTFIELDS=>json_encode($request['body'],JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES|JSON_THROW_ON_ERROR),CURLOPT_HTTPHEADER=>$headers,CURLOPT_RETURNTRANSFER=>true,CURLOPT_FOLLOWLOCATION=>false,CURLOPT_TIMEOUT_MS=>10000,CURLOPT_CONNECTTIMEOUT_MS=>5000,CURLOPT_SSL_VERIFYPEER=>true,CURLOPT_SSL_VERIFYHOST=>2,CURLOPT_PROTOCOLS=>CURLPROTO_HTTPS]);
        try{$body=curl_exec($handle);$status=(int)curl_getinfo($handle,CURLINFO_RESPONSE_CODE);if($body===false)throw new RuntimeException('Échec du transport d’e-mail.',curl_errno($handle));try{$data=json_decode($body,true,16,JSON_THROW_ON_ERROR);}catch(Throwable){$data=null;}return ['status'=>$status,'data'=>$data];}finally{curl_close($handle);}
    }
}
