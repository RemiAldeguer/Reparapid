<?php
declare(strict_types=1);
namespace Reparapid\Ovh;

/**
 * Forgotten client passwords, same contract as server/password-reset.mjs.
 * Nothing is stored: the signature covers the current password hash, so a link
 * dies with its first use. The key is the mail secret, absent from the database.
 */
final class PasswordReset {
    public const LIFETIME_MS=3600000;
    public static function invalid(): HttpError {return new HttpError(400,'Ce lien n’est plus valable. Demandez-en un nouveau.');}
    private static function signature(#[\SensitiveParameter] string $secret,array $account,string $expires): string {
        return hash_hmac('sha256',implode("\n",['reparapid-password-reset-v1',$account['client_id'],$expires,$account['email'],$account['password_hash']]),$secret);
    }
    public static function create(#[\SensitiveParameter] string $secret,array $account,int $now): string {
        $expires=(string)($now+self::LIFETIME_MS);return $expires.'.'.$account['client_id'].'.'.self::signature($secret,$account,$expires);
    }
    /** Identifies the account to load; proves nothing before matches(). */
    public static function read(#[\SensitiveParameter] mixed $value,int $now): array {
        if(!is_string($value)||preg_match('/\A([0-9]{13})\.([A-Za-z0-9_-]{1,120})\.([0-9a-f]{64})\z/',$value,$m)!==1||(int)$m[1]<=$now||(int)$m[1]>$now+self::LIFETIME_MS)throw self::invalid();
        return ['expires'=>$m[1],'clientId'=>$m[2],'mac'=>$m[3]];
    }
    public static function matches(#[\SensitiveParameter] string $secret,array $link,?array $account): bool {
        return $account!==null&&(int)$account['enabled']===1&&$account['client_id']===$link['clientId']&&Security::equal($link['mac'],self::signature($secret,$account,$link['expires']));
    }
    public static function message(string $origin,#[\SensitiveParameter] string $token): array {
        $url=$origin.'/#/espace-client?reinitialiser='.$token;
        $lines=[
            'Bonjour,',
            'Vous avez demandé à choisir un nouveau mot de passe pour votre espace client RépaRapid.',
            'Ce lien fonctionne une seule fois, pendant 1 heure.',
            'Vous n’êtes pas à l’origine de cette demande ? Ignorez cet e-mail : votre mot de passe ne change pas.',
        ];
        $p=static fn(string $text):string=>'<p style="margin:0 0 16px;font-size:15px;line-height:24px;color:#2b2a2e">'.$text.'</p>';
        return [
            'subject'=>'Choisissez un nouveau mot de passe · RépaRapid',
            'text'=>implode("\n\n",[$lines[0],$lines[1],$url,$lines[2],$lines[3],"L’atelier RépaRapid · Maxxi Games\n01 58 46 82 51 · contact@reparapid.fr"]),
            'html'=>'<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;padding:24px 12px;background:#f5f4f1;font-family:Arial,Helvetica,sans-serif"><table role="presentation" align="center" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:10px"><tr><td style="padding:32px"><p style="margin:0 0 20px;font-size:13px;font-weight:bold;letter-spacing:1px;color:#a32720">RÉPARAPID · MAXXI GAMES</p>'.$p($lines[0]).$p($lines[1]).'<p style="margin:0 0 20px"><a href="'.$url.'" style="display:inline-block;padding:14px 22px;background:#a32720;color:#ffffff;font-size:15px;font-weight:bold;text-decoration:none;border-radius:8px">Choisir un nouveau mot de passe</a></p>'.$p($lines[2]).$p($lines[3]).'<p style="margin:0;font-size:12px;line-height:19px;color:#65646a">01 58 46 82 51 · contact@reparapid.fr</p></td></tr></table></body></html>',
        ];
    }
    public static function send(array $config,array $account,int $now,?callable $transport=null): void {
        $body=['from'=>$config['from'],'to'=>$config['testRecipients']?:[$account['email']],...self::message($config['portalOrigin'],self::create($config['apiKey'],$account,$now))];
        if($config['replyTo'])$body['reply_to']=$config['replyTo'];
        $status=(int)(NotificationService::transmit(['url'=>'https://api.resend.com/emails','headers'=>['Content-Type'=>'application/json','Authorization'=>'Bearer '.$config['apiKey']],'body'=>$body],$transport)['status']??0);
        if($status<200||$status>=300)throw new \RuntimeException('Password reset mail refused');
    }
}
