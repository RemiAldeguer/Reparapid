<?php
declare(strict_types=1);
namespace Reparapid\Ovh;

// Capture the emitter's PHP headers without replacing its response/body logic.
function header(string $value,bool $replace=true,int $status=0):void {
    [$name,$content]=explode(':',$value,2);
    $GLOBALS['emissionHeaders'][strtolower($name)]=trim($content);
}
require_once __DIR__.'/../../ovh/php/src/Http.php';
function emissionExpect(bool $ok,string $label):void {if(!$ok)throw new \RuntimeException($label);}

$response=Response::json(200,['message'=>str_repeat('Réparation de console fictive. ',200)]);
foreach([false,true] as $head){
    $GLOBALS['emissionHeaders']=[];
    // Model an output transform performed after PHP, as on shared hosting.
    ob_start();ob_start(static fn(string $bytes):string=>$bytes===''?'':gzencode($bytes));
    $response->emit($head);ob_end_flush();$wire=ob_get_clean();
    emissionExpect(http_response_code()===200,'Emitter changed the status');
    foreach($response->headers as $name=>$value)emissionExpect(($GLOBALS['emissionHeaders'][strtolower($name)]??null)===$value,'Emitter lost a security/content header');
    emissionExpect(!isset($GLOBALS['emissionHeaders']['content-length']),'PHP pinned the uncompressed length before an output transform');
    if($head)emissionExpect($wire==='','HEAD emitted bytes');
    else {
        emissionExpect(strlen($wire)<strlen($response->body),'Fixture was not compressed');
        emissionExpect(gzdecode($wire)===$response->body,'Compressed GET bytes lost data');
    }
}
echo "HTTP emitter preserves status/security/HEAD and delegates transformed length to the web server\n";
