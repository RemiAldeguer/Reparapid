<?php
declare(strict_types=1);
use Reparapid\Ovh\{Request,Response,HttpError,PublicAssets};
use function Reparapid\Ovh\{loadConfiguration,applicationFromConfiguration};

ini_set('display_errors','0');
ini_set('display_startup_errors','0');
ini_set('zlib.output_compression','0');
error_reporting(E_ALL);
$request=null;$app=null;
try {
    require dirname(__DIR__).'/app/bootstrap.php';
    $file=getenv('REPARAPID_CONFIG')?:dirname(__DIR__).'/private/config.php';
    $config=loadConfiguration($file);
    $headers=function_exists('getallheaders')?getallheaders():[];
    // Some SAPIs expose Host only through the standard CGI server variable.
    $hasHost=false;
    foreach(array_keys($headers)as$name)if(is_string($name)&&strtolower($name)==='host'){$hasHost=true;break;}
    if(!$hasHost&&is_string($_SERVER['HTTP_HOST']??null))$headers['Host']=$_SERVER['HTTP_HOST'];
    // Validate the HTTP envelope before opening the input stream or the database.
    $method=$_SERVER['REQUEST_METHOD']??'GET';$target=$_SERVER['REQUEST_URI']??'/';$ip=$_SERVER['REMOTE_ADDR']??'unknown';
    $request=new Request($method,$target,$headers,'',$ip);
    $secure=parse_url($config['origin'],PHP_URL_SCHEME)==='https';
    $originParts=parse_url($config['origin']);$canonicalHost=strtolower($originParts['host'].(isset($originParts['port'])?':'.$originParts['port']:''));
    $host=strtolower($request->headers['host']??'');
    if($host!==$canonicalHost){
        if($host==='www.'.$canonicalHost&&in_array($request->method,['GET','HEAD'],true)&&!str_starts_with($request->path,'/api/')){
            (new Response(308,'',Response::security($secure)+['Location'=>$config['origin'].$request->target]))->emit($request->method==='HEAD');return;
        }
        throw new HttpError(400,'Nom de domaine non autorisé.');
    }
    if($secure&&(!isset($_SERVER['HTTPS'])||$_SERVER['HTTPS']===''||strtolower((string)$_SERVER['HTTPS'])==='off')){
        (new Response(308,'',Response::security(true)+['Location'=>$config['origin'].$request->target]))->emit($request->method==='HEAD');return;
    }
    if(!str_starts_with($request->path,'/api/'))$response=PublicAssets::response($request,$config['publicPath'],$config['assetManifest'],$secure);
    else {
        $request->assertOrigin($config['origin']);
        if($request->mutation()){
            // Logout does not parse a JSON body in the canonical Node contract.
            if(!in_array($request->path,['/api/auth/logout','/api/client/auth/logout'],true)){
                if(trim(explode(';',$request->headers['content-type']??'')[0])!=='application/json'||!in_array($request->headers['content-encoding']??'identity',['','identity'],true))throw new HttpError(415,'Le format JSON non compressé est requis.');
            }
            $maxBytes=match(true){
                $method==='PUT'&&$request->path==='/api/store'=>20*1024*1024,
                $method==='PUT'&&$request->path==='/api/admin/notifications'=>16*1024,
                $method==='POST'&&(in_array($request->path,['/api/public/repair-intake/register','/api/client/repair-intake'],true)||preg_match('~^/api/admin/repairs/[^/]+/proposal$~',$request->path)===1)=>48*1024,
                $method==='POST'&&preg_match('~^/api/(?:client|admin)/repairs/[^/]+/delivery$~',$request->path)===1=>8192,
                $method==='POST'&&($request->path==='/api/client/portal'||preg_match('~^/api/client/repairs/[^/]+/(?:proposal|parts/[^/]+/available)$~',$request->path)===1)=>1024,
                default=>4096,
            };
            $declared=$request->headers['content-length']??($_SERVER['CONTENT_LENGTH']??null);
            if($declared!==null){
                if(!is_string($declared)||preg_match('/\A[0-9]+\z/',trim($declared," \t"))!==1)throw new HttpError(400,'Taille de requête invalide.');
                $digits=ltrim(trim($declared," \t"),'0');$digits=$digits===''?'0':$digits;$maximum=(string)$maxBytes;
                if(strlen($digits)>strlen($maximum)||(strlen($digits)===strlen($maximum)&&strcmp($digits,$maximum)>0))throw new HttpError(413,'Requête trop volumineuse.');
            }
            $body=file_get_contents('php://input',false,null,0,$maxBytes+1);
            if($body===false)throw new HttpError(400,'Corps de requête indisponible.');
            if(strlen($body)>$maxBytes)throw new HttpError(413,'Requête trop volumineuse.');
            $request=new Request($method,$target,$headers,$body,$ip);
        }
        $app=applicationFromConfiguration($config);$response=$app->handle($request);
    }
    $response->emit($request->method==='HEAD');
    if($app!==null){
        try{
            if(function_exists('fastcgi_finish_request'))fastcgi_finish_request();
            else {while(ob_get_level()>0)ob_end_flush();flush();}
            $app->flushNotifications(5);
        }catch(Throwable $mailError){error_log('Réparapid : notifications différées interrompues ('.get_class($mailError).').');}
    }
} catch(Throwable $error) {
    $status=$error instanceof HttpError?$error->status:500;
    $message=$error instanceof HttpError?$error->getMessage():'Le service est momentanément indisponible.';
    if($status>=500)error_log('Réparapid : requête interrompue ('.get_class($error).').');
    if(class_exists(Response::class))Response::json($status,['error'=>$message])->emit(($request?->method??($_SERVER['REQUEST_METHOD']??''))==='HEAD');
    else {http_response_code(503);header('Content-Type: application/json; charset=utf-8');header('Cache-Control: no-store');header('X-Content-Type-Options: nosniff');if(($_SERVER['REQUEST_METHOD']??'')!=='HEAD')echo '{"error":"Le service est momentanément indisponible."}';}
}
