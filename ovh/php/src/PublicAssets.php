<?php
declare(strict_types=1);
namespace Reparapid\Ovh;

/** Only verified release files are public. Apache sends every request here. */
final class PublicAssets {
    private const TYPES=['text/html; charset=utf-8','text/javascript; charset=utf-8','text/css; charset=utf-8',
        'text/plain; charset=utf-8','application/xml; charset=utf-8','image/png','image/jpeg','image/webp','image/svg+xml','image/gif','image/avif','font/ttf','video/mp4','text/vtt; charset=utf-8'];
    private const NOT_FOUND='/404.html';
    /** Adresse inconnue : un navigateur reçoit la page 404 du site, les autres clients l’erreur JSON. */
    public static function response(Request $request,string $publicPath,string|array $manifest,bool $secure=true): Response {
        try{
            $response=self::asset($request,$publicPath,$manifest,$secure);
            return $request->path===self::NOT_FOUND&&$response->status===200?new Response(404,$response->body,$response->headers):$response;
        }catch(HttpError $error){
            if($error->status!==404||!str_contains($request->headers['accept']??'','text/html'))throw $error;
            try{$page=self::asset(new Request('GET',self::NOT_FOUND,[],'',$request->ip),$publicPath,$manifest,$secure);}catch(\Throwable){throw $error;}
            return new Response(404,$page->body,$page->headers);
        }
    }
    private static function asset(Request $request,string $publicPath,string|array $manifest,bool $secure): Response {
        if(!in_array($request->method,['GET','HEAD'],true))throw new HttpError(405,'Méthode non autorisée.');
        $path=$request->path;$decoded=rawurldecode($path);
        if(preg_match('//u',$decoded)!==1)throw new HttpError(400,'Chemin invalide.');
        if($decoded!==$path)throw new HttpError(404,'Fichier introuvable.');
        if(is_string($manifest)){
            if(!is_file($manifest)||filesize($manifest)>2*1024*1024)throw new HttpError(503,'Le manifeste public est indisponible.');
            try{$manifest=json_decode(file_get_contents($manifest),true,64,JSON_THROW_ON_ERROR);}catch(\Throwable){throw new HttpError(503,'Le manifeste public est invalide.');}
        }
        if(!is_array($manifest))throw new HttpError(503,'Le manifeste public est invalide.');
        $redirect=$manifest['redirects'][$path]??null;
        if(is_string($redirect)){
            if(!str_starts_with($redirect,'/')||str_starts_with($redirect,'//')||preg_match('/[\x00-\x20\x7f\\\\]/',$redirect))throw new HttpError(503,'La redirection publique est invalide.');
            return new Response(308,'',Response::security($secure)+['Location'=>$redirect]);
        }
        $entry=$manifest['assets'][$path]??null;
        if(!is_array($entry))throw new HttpError(404,'Fichier introuvable.');
        $filename=$entry['filename']??null;$type=$entry['contentType']??null;$expected=$entry['sha256']??null;
        if(!is_string($filename)||!is_string($type)||!in_array($type,self::TYPES,true)||!is_string($expected)||!preg_match('/^[0-9a-f]{64}$/D',$expected)
            ||!preg_match('/^[A-Za-z0-9][A-Za-z0-9_\/.\-]*$/D',$filename)||preg_match('/\.(?:php\d*|phtml|phar|inc|map|sql|sqlite|db|env|json)(?:\.|$)/i',$filename))throw new HttpError(404,'Fichier introuvable.');
        $parts=explode('/',$filename);if(in_array('..',$parts,true)||in_array('.',$parts,true)||in_array('',$parts,true)||array_filter($parts,static fn($part)=>str_starts_with($part,'.')))throw new HttpError(404,'Fichier introuvable.');
        $root=realpath($publicPath);if($root===false||!is_dir($root)||is_link($publicPath))throw new HttpError(503,'L’interface est indisponible.');
        $candidate=$root;foreach($parts as $part){$candidate.='/'.$part;if(is_link($candidate))throw new HttpError(404,'Fichier introuvable.');}
        $resolved=realpath($candidate);
        if($resolved===false||$resolved!==$candidate||!str_starts_with($resolved,$root.'/')||!is_file($resolved))throw new HttpError(404,'Fichier introuvable.');
        $size=filesize($resolved);if($size===false||$size>128*1024*1024||isset($entry['size'])&&$entry['size']!==$size)throw new HttpError(503,'Le fichier public n’est pas vérifié.');
        $body=file_get_contents($resolved);if($body===false||!hash_equals($expected,hash('sha256',$body)))throw new HttpError(503,'Le fichier public n’est pas vérifié.');
        $headers=Response::security($secure,$type==='text/html; charset=utf-8')+['Content-Type'=>$type];
        if($type!=='video/mp4')return new Response(200,$body,self::cacheable($path,$type)+$headers);
        // Safari ne lit une vidéo qu’avec des réponses partielles (RFC 9110, une seule plage).
        $headers['Accept-Ranges']='bytes';
        $range=self::byteRange($request->headers['range']??null,strlen($body));
        if($range===null)return new Response(200,$body,$headers);
        if($range===false)return new Response(416,'',$headers+['Content-Range'=>'bytes */'.strlen($body)]);
        [$start,$end]=$range;
        return new Response(206,substr($body,$start,$end-$start+1),$headers+['Content-Range'=>"bytes $start-$end/".strlen($body)]);
    }
    /**
     * Les scripts et styles portent l’empreinte de leur contenu dans leur nom : le navigateur peut les garder.
     * Images et polices : un jour, car leur nom ne change pas. Pages, textes et vidéo restent en no-store.
     */
    private static function cacheable(string $path,string $type): array {
        if(preg_match('~\A/assets/[A-Za-z0-9_-]+-[A-Za-z0-9_-]{8}\.(?:js|css)\z~D',$path)===1)$control='public, max-age=31536000, immutable';
        elseif(str_starts_with($type,'image/')||$type==='font/ttf')$control='public, max-age=86400';
        else return [];
        return ['Cache-Control'=>$control,'Pragma'=>'public','Expires'=>gmdate('D, d M Y H:i:s',time()+($control==='public, max-age=86400'?86400:31536000)).' GMT','Vary'=>'Accept-Encoding'];
    }
    /** null : en-tête absent ou ignoré (réponse complète) ; false : plage hors du fichier (416). */
    public static function byteRange(mixed $header,int $size): array|false|null {
        if(!is_string($header)||preg_match('/\Abytes=(\d{0,15})-(\d{0,15})\z/D',trim($header),$m)!==1||$m[1]===''&&$m[2]==='')return null;
        if($m[1]===''){$length=(int)$m[2];return $length===0||$size===0?false:[max(0,$size-$length),$size-1];}
        $start=(int)$m[1];if($m[2]!==''&&(int)$m[2]<$start)return null;
        if($start>=$size)return false;
        return [$start,$m[2]===''?$size-1:min((int)$m[2],$size-1)];
    }
}
