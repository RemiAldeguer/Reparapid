<?php
declare(strict_types=1);
namespace Reparapid\Ovh;

final class HttpError extends \RuntimeException
{
    public function __construct(public readonly int $status,string $message,public readonly array $headers=[]) { parent::__construct($message,$status); }
}

final class Request
{
    public readonly array $headers;
    public readonly string $path;
    public readonly array $query;
    public function __construct(public readonly string $method,public readonly string $target,array $headers,private readonly string $body,public readonly string $ip)
    {
        $normalized=[];
        foreach($headers as $name=>$value) {
            if(!is_string($name)||!is_string($value)||preg_match('/[\r\n]/',$name.$value))throw new HttpError(400,'En-tête invalide.');
            $key=strtolower($name);
            if(array_key_exists($key,$normalized))throw new HttpError(400,'En-tête dupliqué.');
            $normalized[$key]=$value;
        }
        $this->headers=$normalized;
        if(!str_starts_with($target,'/')||str_starts_with($target,'//')||preg_match('/[\x00-\x20\x7f]|%(?![\da-f]{2})/i',$target))throw new HttpError(400,'Chemin invalide.');
        $parts=parse_url($target);
        if($parts===false||isset($parts['host'])||isset($parts['scheme']))throw new HttpError(400,'Chemin invalide.');
        $this->path=$parts['path']??'/';
        parse_str($parts['query']??'',$query);$this->query=$query;
    }
    public function mutation():bool { return !in_array($this->method,['GET','HEAD','OPTIONS'],true); }
    public function assertOrigin(string $origin):void
    {
        if(($this->headers['sec-fetch-site']??'')==='cross-site')throw new HttpError(403,'Requête intersite refusée.');
        if($this->mutation()&&($this->headers['origin']??null)!==$origin)throw new HttpError(403,'Origine non autorisée.');
    }
    public function json(int $maxBytes):array
    {
        if(strlen($this->body)>$maxBytes)throw new HttpError(413,'Requête trop volumineuse.');
        try{$value=json_decode($this->body,false,128,JSON_THROW_ON_ERROR);}catch(\JsonException){throw new HttpError(400,'Document JSON invalide.');}
        if(!$value instanceof \stdClass)throw new HttpError(400,'Objet JSON requis.');
        return get_object_vars($value);
    }
    public function cookie(string $name):?string
    {
        $values=[];
        foreach(explode(';',$this->headers['cookie']??'') as $part) {
            $pair=explode('=',trim($part),2);
            if($pair[0]===$name)$values[]=$pair[1]??'';
        }
        return count($values)===1&&preg_match('/\A[A-Za-z0-9_-]{43}\z/',$values[0])?$values[0]:null;
    }
    public static function exact(array $body,array $fields,string $label='La demande'):void
    {
        if(array_diff(array_keys($body),$fields))throw new HttpError(400,$label.' invalide.');
    }
    public static function id(string $raw,string $label='Identifiant'):string
    {
        if(preg_match('/%(?![\da-f]{2})/i',$raw))throw new HttpError(404,$label.' introuvable.');
        $id=rawurldecode($raw);
        if(!preg_match('/\A[A-Za-z0-9_-]{1,120}\z/',$id))throw new HttpError(404,$label.' introuvable.');
        return $id;
    }
}

final class Response
{
    public function __construct(public readonly int $status,public readonly string $body,public array $headers=[]) {}
    public static function security(bool $secure=true,bool $publicHtml=false):array
    {
        $csp=["default-src 'self'","script-src 'self'".($publicHtml?' https://www.googletagmanager.com https://www.clarity.ms https://scripts.clarity.ms':''),"script-src-attr 'none'","style-src 'self' 'unsafe-inline'","style-src-elem 'self'","style-src-attr 'unsafe-inline'","img-src 'self' data: blob:".($publicHtml?' https://www.google-analytics.com https://region1.google-analytics.com https://*.clarity.ms':''),"connect-src 'self'".($publicHtml?' https://www.google-analytics.com https://region1.google-analytics.com https://*.clarity.ms':''),"font-src 'self'","object-src 'none'","base-uri 'none'","frame-ancestors 'none'","frame-src 'none'","media-src ".($publicHtml?"'self'":"'none'"),"worker-src 'none'","form-action 'self'"];
        $headers=['Cache-Control'=>'no-store','Pragma'=>'no-cache','Expires'=>'0','X-Content-Type-Options'=>'nosniff','X-Frame-Options'=>'DENY','Referrer-Policy'=>'no-referrer','Permissions-Policy'=>'camera=(), microphone=(), geolocation=()','Content-Security-Policy'=>implode('; ',$csp),'Vary'=>'Cookie, Origin'];
        if($secure)$headers['Strict-Transport-Security']='max-age=31536000';
        return $headers;
    }
    public static function json(int $status,mixed $value,bool $secure=true):self
    {
        return new self($status,json_encode($value,JSON_THROW_ON_ERROR|JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES),self::security($secure)+['Content-Type'=>'application/json; charset=utf-8']);
    }
    public function emit(bool $head=false):void
    {
        http_response_code($this->status);
        foreach($this->headers as $name=>$value)header($name.': '.$value);
        // The web server owns framing after compression or other output transforms.
        if(!$head)echo $this->body;
    }
}
