<?php
declare(strict_types=1);
require __DIR__.'/../../ovh/php/src/Http.php';
require __DIR__.'/../../ovh/php/src/PublicAssets.php';
use Reparapid\Ovh\{Request,PublicAssets,HttpError};
$input=json_decode(stream_get_contents(STDIN),true,512,JSON_THROW_ON_ERROR);
try{$response=PublicAssets::response(new Request($input['method']??'GET',$input['target'],$input['headers']??[],'','127.0.0.1'),$input['root'],$input['manifest']);echo json_encode(['status'=>$response->status,'headers'=>$response->headers,'body'=>base64_encode($response->body)],JSON_THROW_ON_ERROR);}catch(HttpError $error){echo json_encode(['status'=>$error->status,'error'=>$error->getMessage()],JSON_THROW_ON_ERROR);}
