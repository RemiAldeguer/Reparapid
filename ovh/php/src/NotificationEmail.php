<?php
declare(strict_types=1);
namespace Reparapid\Ovh;

/** Presentation only: renderRepairNotification has already validated the URL. */
function notificationProgressIndex(array $message): int {
    $event=$message['eventType']??'';$decision=$message['decision']??null;
    if(preg_match('/^(return-|buyback-|withdrawal-|delivery-)/',$event)||in_array($event,['irreparable','abandonnee'],true)||($message['proposalKind']??null)==='unrepairable'||$decision!==null&&$decision!=='repair')return -1;
    $index=array_search($message['newStage']??null,['En attente d’envoi','Réception','Diagnostic','En attente de pièces','Réparation en cours','Tests de validation','Terminée'],true);
    return $index===false?-1:[0,1,2,2,3,3,4][$index];
}
function notificationProgress(int $index): string {
    if($index<0)return '';
    $cells='';foreach(['Envoi','Reçue','Diagnostic','Atelier','Prête'] as $i=>$label){
        $current=$i===$index;$color=$i<=$index?'#a32720':'#b8b6b3';$textColor=$current?'#a32720':($i<$index?'#19191b':'#65646a');$number=str_pad((string)($i+1),2,'0',STR_PAD_LEFT);
        $cells.='<td'.($current?' aria-current="step"':'').' valign="top" width="20%" style="width:20%;padding:10px 2px 0;border-top:3px solid '.$color.';text-align:center;color:'.$textColor.'"><span style="font-size:17px;font-weight:bold">'.$number.'</span><br><span style="font-size:11px;line-height:17px;'.($current?'font-weight:bold;':'').'">'.$label.'</span>'.($current?'<br><span style="font-size:10px">Actuelle</span>':'').'</td>';
    }
    return '<tr><td class="mail-pad" style="padding:0 32px 28px"><p style="margin:0 0 14px;font-size:11px;font-weight:bold;letter-spacing:1.3px;color:#65646a">LE PARCOURS DE VOTRE CONSOLE</p><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="width:100%;table-layout:fixed;border-collapse:collapse"><tr>'.$cells.'</tr></table></td></tr>';
}
/** RépaRapid clients waiting to hand over their device get both options in the mail. */
function notificationHandoffLines(): array {
    return [
        'Deux façons de nous confier votre console :',
        '1. Déposer en boutique : Maxxi Games, 30 bis avenue de Fontainebleau, 94270 Le Kremlin-Bicêtre (métro 7). Tous les jours, de 10 h à 20 h. Donnez votre numéro de dossier au comptoir : ni carton, ni frais d’envoi.',
        '2. Envoyer par colis : un carton rigide, la console bien calée et la partie atelier de la fiche d’envoi. Expédiez en colis suivi avec le transporteur de votre choix (La Poste, Mondial Relay, Chronopost…) ; les frais d’envoi vers l’atelier sont à votre charge.',
        'Une question ? 01 58 46 82 51 · contact@reparapid.fr',
    ];
}
function notificationShowsHandoff(array $message,bool $root): bool {
    return $root&&($message['audience']??null)==='client'&&in_array($message['eventType']??'',['created','attente-envoi','device-reminder'],true)&&($message['newStage']??null)==='En attente d’envoi';
}
function notificationHandoff(array $message,bool $root): string {
    if(!notificationShowsHandoff($message,$root))return '';
    [, $shopLine, $postLine, $help]=notificationHandoffLines();
    $box=static fn(string $label,string $body):string=>'<tr><td style="padding:0 0 10px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="width:100%;table-layout:fixed;border-collapse:separate;border-spacing:0;background:#f5f4f1;border:1px solid #e7e4df;border-radius:8px"><tr><td style="padding:16px 18px;word-break:break-word"><p style="margin:0 0 6px;font-size:15px;font-weight:bold;color:#19191b">'.notificationEsc($label).'</p><p style="margin:0;font-size:13px;line-height:21px;color:#46454a">'.notificationEsc($body).'</p></td></tr></table></td></tr>';
    $shopParts=explode(' : ',substr($shopLine,3),2);$postParts=explode(' : ',substr($postLine,3),2);$shopParts[1]=ucfirst($shopParts[1]);$postParts[1]=ucfirst($postParts[1]);
    return '<tr><td class="mail-pad" style="padding:0 32px 18px"><p style="margin:0 0 12px;font-size:11px;font-weight:bold;letter-spacing:1.3px;color:#a32720">DEUX FAÇONS DE NOUS CONFIER VOTRE CONSOLE</p><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse">'.$box('1 · '.$shopParts[0],$shopParts[1]).$box('2 · '.$postParts[0],$postParts[1]).'</table><p style="margin:4px 0 0;font-size:12px;color:#65646a">'.notificationEsc($help).'</p></td></tr>';
}
function notificationNextAction(array $message): string {
    $shop=($message['audience']??null)==='shop';$event=$message['eventType']??'';$decision=$message['decision']??null;
    return match($event){
        'created'=>($message['newStage']??null)==='En attente d’envoi'
            ?($shop?'Une nouvelle demande est à suivre. Le client prépare son envoi ; confirmez la réception une fois la console arrivée.':(($message['url']['root']??false)?'Déposez votre console en boutique ou envoyez-la par colis : les deux options sont détaillées ci-dessus.':'Téléchargez votre fiche, glissez la partie prévue dans le colis et conservez votre exemplaire.'))
            :($shop?'Ouvrez le dossier pour préparer sa prise en charge.':'Consultez votre dossier pour retrouver les informations de prise en charge.'),
        'attente-envoi'=>$shop?'Confirmez la réception dans le dossier lorsque le colis arrive à l’atelier.':'Imprimez la fiche d’envoi depuis votre espace et préparez votre colis.',
        'reception'=>$shop?'La console est réceptionnée. Vous pouvez préparer son diagnostic.':'Votre console est entre les mains de l’atelier. Le prochain point sera le diagnostic.',
        'diagnostic'=>$shop?'Précisez le diagnostic, l’intervention proposée et son prix dans le dossier.':'Aucune action pour le moment. Vous serez informé lorsqu’une proposition sera disponible.',
        'proposal-published'=>$shop?'La proposition a été publiée. Retrouvez le choix du client dans ce dossier.':(($message['proposalKind']??null)==='unrepairable'?'Ouvrez votre dossier pour choisir le retour ou examiner une éventuelle offre de rachat pour pièces.':'Consultez le diagnostic et le prix, puis acceptez la réparation ou demandez le retour depuis votre dossier.'),
        'proposal-decided'=>$decision==='repair'?($shop?'L’accord client est enregistré. Vérifiez les conditions du dossier avant de commencer l’intervention.':'Votre accord est enregistré. L’atelier organise la suite de l’intervention.'):($decision==='buyback'?($shop?'L’offre de rachat est acceptée. Organisez sa finalisation avec le client.':'Le magasin vous accompagne pour finaliser le rachat convenu.'):($shop?'Le client demande le retour. Consultez les frais et le paiement avant de préparer l’expédition.':'Retrouvez le montant et les instructions de virement des frais de retour dans votre dossier.')),
        'attente-pieces'=>$shop?'Suivez la disponibilité des pièces avant de reprendre l’intervention.':'L’atelier reprendra l’intervention lorsque les pièces nécessaires seront disponibles.',
        'reparation'=>$shop?'Consignez l’intervention et préparez les contrôles de fonctionnement.':'L’atelier s’occupe de votre console. Retrouvez les prochaines nouvelles dans votre espace.',
        'tests'=>$shop?'Terminez les contrôles avant de déclarer la console prête à récupérer.':'Derniers contrôles en cours. L’atelier vous informera quand votre console sera prête.',
        'terminee'=>$shop?'Le client peut choisir sa récupération dans son espace. Retrouvez son choix dans ce dossier.':'Ouvrez votre dossier pour choisir le retrait au magasin ou l’envoi inclus de votre console.',
        'delivery-chosen'=>($message['deliveryMethod']??null)==='pickup'?($shop?'Le client viendra au magasin. Confirmez la remise dans le dossier lorsque vous lui rendez la console.':'Contactez l’atelier pour convenir de votre passage au magasin.'):($shop?'Préparez le colis à l’adresse confirmée dans le dossier, puis renseignez son suivi lors de l’expédition.':'Le magasin prépare votre envoi inclus. Retrouvez la confirmation d’expédition dans votre dossier.'),
        'delivery-completed'=>$shop?'La remise ou l’expédition est confirmée. Le justificatif de suivi reste dans le dossier.':(($message['deliveryMethod']??null)==='pickup'?'Votre console vous a été remise. Conservez la référence de votre dossier pour tout échange avec l’atelier.':'Consultez le suivi communiqué par le magasin pour retrouver votre colis.'),
        'return-transfer-declared'=>$shop?'Vérifiez le virement sur le compte du magasin avant de confirmer sa réception.':'Votre déclaration est enregistrée. Le magasin doit encore confirmer la réception du virement.',
        'return-payment-confirmed'=>$shop?'Le règlement est confirmé. Préparez le colis de retour.':'Le virement est confirmé. Le magasin peut préparer le retour de votre console.',
        'return-dispatched'=>$shop?'Retrouvez les informations d’expédition dans le dossier.':'Consultez les informations d’expédition et le suivi, s’il est renseigné, dans votre dossier.',
        'buyback-completed'=>$shop?'Le rachat convenu est finalisé. Son suivi reste accessible dans le dossier.':'Le rachat convenu est finalisé. Conservez les informations de votre dossier.',
        'device-reminder'=>$shop?'Le client a reçu un rappel. Confirmez la réception dans le dossier dès que l’appareil arrive.':(($message['url']['root']??false)?'Déposez votre appareil en boutique ou envoyez-le par colis : les deux options sont détaillées ci-dessus. Vous avez changé d’avis ? Répondez simplement à cet e-mail.':'Imprimez la fiche d’envoi depuis votre espace et préparez votre colis.'),
        'withdrawal-requested'=>$shop?'Consultez la déclaration enregistrée et contactez le client pour organiser les suites.':'Votre déclaration est enregistrée. Retrouvez votre accusé de réception et contactez le magasin pour la suite.',
        default=>$shop?'Consultez le dossier pour organiser la suite avec le client.':'Consultez votre dossier pour connaître les options proposées par l’atelier.',
    };
}
function notificationEmail(array $message): string {
    $escaped=[];foreach(['subject','greeting','eventLabel','description','workshopName','consoleName','consoleCode','repairCode','clientName','tracking'] as $field)$escaped[$field]=notificationEsc($message[$field]??'');
    extract($escaped,EXTR_SKIP);
    $root=$message['url']['root'];$shop=$message['audience']==='shop';$href=notificationEsc($message['url']['href']);$origin=notificationEsc($message['url']['origin']);
    $index=notificationProgressIndex($message);$step=$index<0?'INFO':str_pad((string)($index+1),2,'0',STR_PAD_LEFT);
    $action=$shop?'Consulter le dossier':'Consulter mon espace client';$next=notificationEsc(notificationNextAction($message));
    $logo=$root?'<td width="58" style="width:58px;padding-right:16px"><img src="'.$origin.'/favicon-reparapid.png" width="56" height="56" alt="Logo RépaRapid" style="display:block;width:56px;height:56px;background:#ffffff;border:1px solid #ffffff;border-radius:8px"></td>':'';
    $brand=$root?'Répa<span style="color:#ed756e">Rapid</span>':$workshopName;
    $tagline=$root?'L’ATELIER DE MAXXI GAMES':'LE SUIVI DE VOTRE RÉPARATION';$audienceLabel=$shop?'CÔTÉ ATELIER':'VOTRE CONSOLE, ENTRE DE BONNES MAINS';
    $stepSize=$index<0?'18':'42';$stepLabel=$index<0?'La suite de votre dossier':'Étape '.($index+1).' sur 5 · Suivi de réparation';
    $clientLine=$shop?'<br>Client : <strong style="color:#19191b">'.$clientName.'</strong>':'';$progress=notificationHandoff($message,(bool)$root).notificationProgress($index);
    $nextLabel=$shop?'La prochaine action à l’atelier':'Et maintenant ?';
    $trackingBlock=$tracking!==''?'<p style="margin:0 0 20px;padding:12px 14px;background:#f5f4f1;border:1px solid #e7e4df;border-radius:6px;font-size:13px;word-break:break-all">'.$tracking.'</p>':'';
    $accessNote=isset($message['accessNote'])?'<p style="margin:12px 0 0;font-size:12px;color:#65646a">'.notificationEsc($message['accessNote']).'</p>':'';
    $footerTitle=$root?'Une seconde vie pour votre console.':'L’équipe de '.$workshopName;$footerBrand=$root?'RépaRapid · Maxxi Games<br>':'';
    $footerNote=$shop?'Notification à destination du magasin. Informations réservées au suivi du dossier.':'Conservez la référence de votre dossier pour vos échanges avec l’atelier.';
    return <<<HTML
<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>{$subject}</title>
<style>body,table,td,a{-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%}table,td{mso-table-lspace:0pt;mso-table-rspace:0pt}img{border:0;outline:none;text-decoration:none}a:focus-visible{outline:3px solid #a32720;outline-offset:4px}@media only screen and (max-width:480px){.mail-pad{padding-left:20px!important;padding-right:20px!important}.mail-title{font-size:27px!important;line-height:33px!important}.mail-frame{padding:12px 8px!important}.mail-action{display:block!important;text-align:center!important}.mail-step{font-size:30px!important;width:52px!important}.mail-brand{font-size:24px!important}}</style></head>
<body style="margin:0;padding:0;width:100%;background:#f3f1ee;color:#19191b;font-family:Arial,Helvetica,sans-serif;line-height:1.6">
<div style="display:none;font-size:1px;color:#f3f1ee;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;mso-hide:all">{$eventLabel} · {$consoleName} · {$repairCode}. {$description}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;background:#f3f1ee"><tr><td class="mail-frame" align="center" style="padding:28px 12px">
<!--[if mso]><table role="presentation" width="640" align="center"><tr><td><![endif]-->
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="width:100%;max-width:640px;margin:0 auto;border-collapse:separate;border-spacing:0;background:#ffffff;border:1px solid #e2dfda;border-radius:12px;overflow:hidden">
<tr><td class="mail-pad" style="padding:26px 32px;background:#19191b;border-radius:11px 11px 0 0;border-bottom:5px solid #a32720">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse"><tr>{$logo}<td style="vertical-align:middle;word-break:break-word"><strong class="mail-brand" style="font-size:28px;line-height:32px;letter-spacing:-1px;color:#ffffff">{$brand}</strong><br><span style="font-size:11px;letter-spacing:1.1px;color:#d1cecc">{$tagline}</span></td></tr></table>
</td></tr>
<tr><td class="mail-pad" style="padding:28px 32px 16px"><p style="margin:0 0 20px;font-size:11px;letter-spacing:1.3px;font-weight:bold;color:#a32720">{$audienceLabel}</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse"><tr><td valign="top" class="mail-step" width="66" style="width:66px;font-size:{$stepSize}px;line-height:1.15;font-weight:bold;color:#a32720;padding:5px 16px 0 0">{$step}</td><td valign="top"><h1 class="mail-title" style="margin:0;font-size:32px;line-height:38px;letter-spacing:-.8px;color:#19191b;font-weight:800;word-break:break-word">{$eventLabel}</h1><p style="margin:8px 0 0;font-size:12px;color:#65646a">{$stepLabel}</p></td></tr></table>
</td></tr>
<tr><td class="mail-pad" style="padding:4px 32px 24px"><p style="margin:0 0 10px;font-size:15px">{$greeting}</p><p style="margin:0;font-size:16px;line-height:26px;color:#46454a">{$description}</p></td></tr>
<tr><td class="mail-pad" style="padding:0 32px 26px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="width:100%;table-layout:fixed;border-collapse:separate;border-spacing:0;background:#f5f4f1;border:1px solid #e7e4df;border-left:4px solid #a32720;border-radius:8px"><tr><td style="padding:18px 20px;word-break:break-word">
<p style="margin:0 0 5px;font-size:10px;font-weight:bold;letter-spacing:1.4px;color:#65646a">DOSSIER {$repairCode}</p><p style="margin:0;font-size:20px;line-height:26px;font-weight:bold;color:#19191b">{$consoleName}</p><p style="margin:5px 0 0;font-size:12px;color:#65646a">Console {$consoleCode}{$clientLine}</p>
</td></tr></table></td></tr>
{$progress}
<tr><td class="mail-pad" style="padding:0 32px 30px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;border-top:1px solid #e7e4df"><tr><td style="padding:22px 0 0"><p style="margin:0 0 8px;font-size:14px;font-weight:bold;color:#19191b">{$nextLabel}</p><p style="margin:0 0 20px;font-size:14px;line-height:23px;color:#46454a">{$next}</p>
{$trackingBlock}
<table role="presentation" cellpadding="0" cellspacing="0" style="border-collapse:separate;border-spacing:0"><tr><td align="center" bgcolor="#a32720" style="background:#a32720;border-radius:6px;mso-padding-alt:14px 22px"><a class="mail-action" href="{$href}" style="display:inline-block;padding:14px 22px;border:1px solid #a32720;border-radius:6px;background:#a32720;color:#ffffff;font-size:14px;line-height:22px;font-weight:bold;text-decoration:none;mso-padding-alt:0">{$action}</a></td></tr></table>
<p style="margin:18px 0 0;font-size:11px;line-height:18px;color:#65646a;word-break:break-all">Le bouton ne s’ouvre pas ? Retrouvez le dossier ici :<br><a href="{$href}" style="color:#a32720;text-decoration:underline;word-break:break-all">{$href}</a></p>
{$accessNote}
</td></tr></table></td></tr>
<tr><td class="mail-pad" style="padding:22px 32px;background:#19191b;border-radius:0 0 11px 11px"><p style="margin:0;font-size:14px;font-weight:bold;color:#ffffff">{$footerTitle}</p><p style="margin:5px 0 0;font-size:11px;line-height:19px;color:#d1cecc">{$footerBrand}Un message lié à votre dossier de réparation.<br>Besoin d’aide ? Retrouvez le contact de l’atelier dans votre espace.</p></td></tr>
</table><!--[if mso]></td></tr></table><![endif]-->
<p style="max-width:600px;margin:16px auto 0;font-size:10px;line-height:17px;color:#65646a;text-align:center">{$footerNote}</p>
</td></tr></table></body></html>
HTML;
}
