<?php
declare(strict_types=1);
if(PHP_SAPI!=='cli')exit(1);
require_once __DIR__.'/../../ovh/php/src/Http.php';
require_once __DIR__.'/../../ovh/php/src/Marketing.php';
$config=json_decode(file_get_contents('php://stdin'),true,16,JSON_THROW_ON_ERROR);
echo json_encode(\Reparapid\Ovh\Marketing::published($config),JSON_THROW_ON_ERROR|JSON_UNESCAPED_SLASHES);
