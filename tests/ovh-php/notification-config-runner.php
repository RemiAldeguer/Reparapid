<?php
declare(strict_types=1);
require __DIR__.'/../../ovh/php/src/Configuration.php';
$input=json_decode(stream_get_contents(STDIN),true,512,JSON_THROW_ON_ERROR);
try{$config=Reparapid\Ovh\loadConfiguration($input['file']);echo json_encode(['ok'=>true,'origin'=>$config['origin'],'production'=>$config['production'],'publicPath'=>$config['publicPath'],'assetManifest'=>$config['assetManifest'],'notificationKeys'=>array_keys($config['notificationEnv'])],JSON_THROW_ON_ERROR);}catch(Throwable){echo json_encode(['ok'=>false],JSON_THROW_ON_ERROR);}
