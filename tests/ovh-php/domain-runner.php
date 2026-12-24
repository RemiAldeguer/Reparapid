<?php
declare(strict_types=1);
require_once __DIR__.'/../../ovh/php/src/Domain.php';
require_once __DIR__.'/../../ovh/php/src/Intakes.php';
require_once __DIR__.'/../../ovh/php/src/Proposals.php';
require_once __DIR__.'/../../ovh/php/src/Deliveries.php';
use Reparapid\Ovh\Domain;
use Reparapid\Ovh\Intakes;
use Reparapid\Ovh\Proposals;
use Reparapid\Ovh\Deliveries;
try {
 $in=json_decode(stream_get_contents(STDIN),false,512,JSON_THROW_ON_ERROR);
 $value=match($in->op){
  'store'=>Domain::validateStore($in->value),
  'intake'=>Intakes::validateInput($in->value),
  'bank'=>Domain::validateBankTransferSettings($in->value),
  'delivery'=>Deliveries::validateInput($in->value),
  'proposal'=>Proposals::validate($in->value),
  'portal'=>Intakes::clientPortal(Domain::validateStore($in->store),$in->clientId),
  'proposal-client-request'=>Proposals::clientRequest($in->value,$in->requireLegal??true),
  'proposal-admin-request'=>Proposals::adminRequest($in->value),
  'delivery-admin-request'=>Deliveries::adminRequest($in->value),
  'edit'=>domainEdit($in),
  'scenario'=>domainScenario($in),
  'intake-create'=>domainIntake($in),
  default=>throw new RuntimeException('Unknown parity operation')
 };
 echo json_encode(['ok'=>true,'value'=>$value],JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR);
} catch(Throwable $e){echo json_encode(['ok'=>false,'error'=>$e->getMessage()],JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR);}

function domainEdit(object $in): bool {Domain::assertEditPreserved(Domain::validateStore($in->before),Domain::validateStore($in->after),$in->mode);return true;}
function domainScenario(object $in): array {
 $s=Domain::validateStore($in->store);$rid=$s['repairs'][0]['id'];$cid=$s['consoles'][0]['clientId'];$results=[];
 foreach($in->actions as $action){$before=json_encode($s);try {
  $ri=Domain::index($s['repairs'],$rid);$pid=$action->stale??false?'stale-id':($s['repairs'][$ri]['proposal']['id']??'missing');
  $value=match($action->op){
   'publish'=>Proposals::publish($s,$rid,$action->input),
   'move'=>domainMove($s,$rid,$action->stage),
   'client'=>Proposals::applyClient($s,$action->foreign??false?'foreign-client':$cid,$rid,['proposalId'=>$pid,'action'=>$action->action,...(isset($action->legal)?['legal'=>$action->legal]:[])],true,'client@example.invalid'),
   'admin'=>Proposals::applyAdmin($s,$rid,['action'=>$action->action,'proposalId'=>$pid,'tracking'=>$action->tracking??'']),
   'delivery'=>Deliveries::applyClient($s,$cid,$rid,$action->input),
   'part-available'=>Domain::markClientPartAvailable($s,$action->foreign??false?'foreign-client':$cid,$rid,$action->partId),
   'complete-delivery'=>Deliveries::applyAdmin($s,$rid,['deliveryId'=>$s['repairs'][$ri]['delivery']['id']??'missing','tracking'=>$action->tracking??'']),
   'close-in-shop'=>Deliveries::applyAdmin($s,$rid,['revision'=>0,'action'=>'close-in-shop']),
   default=>throw new RuntimeException('Unknown scenario operation')
  };
  Domain::validateStore($s);$results[]=['ok'=>true,'changed'=>is_bool($value)?$value:json_encode($s)!==$before];
 } catch(Throwable $e){$results[]=['ok'=>false,'unchanged'=>json_encode($s)===$before];}}
 return ['results'=>$results,'store'=>$s,'portal'=>Intakes::clientPortal($s,$cid)];
}
function domainMove(array &$s,string $rid,string $stage): void {Domain::moveRepair($s,$rid,$stage);}

function domainIntake(object $in): array {
 $s=Domain::validateStore($in->store);$clientId=$s['clients'][0]['id'];$created=Intakes::createPublicRepair($s,$clientId,$in->intake);$again=Intakes::createPublicRepair($s,$clientId,$in->intake);$same=$created['repair']['id']===$again['repair']['id']&&$created['console']['id']===$again['console']['id'];
 if($in->secondClient??false)Intakes::createPublicRepair($s,$s['clients'][1]['id'],$in->intake);
 return ['created'=>$created,'same'=>$same,'store'=>Domain::validateStore($s)];
}
