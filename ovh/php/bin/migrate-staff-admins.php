<?php
declare(strict_types=1);
use Reparapid\Ovh\StaffSchema;
use function Reparapid\Ovh\{loadConfiguration,connectDatabase};
if(PHP_SAPI!=='cli'){http_response_code(404);exit;}
ini_set('display_errors','0');ini_set('display_startup_errors','0');ini_set('log_errors','0');
require_once __DIR__.'/../src/Configuration.php';require_once __DIR__.'/../src/StaffSchema.php';
try {
    if(!in_array(count($argv),[3,4],true)||$argv[1]!=='--config'||count($argv)===4&&$argv[3]!=='--apply')throw new RuntimeException();
    $config=loadConfiguration($argv[2]);$result=StaffSchema::run(connectDatabase($config),($argv[3]??'')==='--apply');echo json_encode($result,JSON_THROW_ON_ERROR)."\n";
}catch(Throwable){fwrite(STDERR,"Vérification ou extension du schéma refusée. Aucun détail sensible affiché.\n");exit(1);}
