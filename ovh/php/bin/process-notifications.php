<?php
declare(strict_types=1);
if(PHP_SAPI!=='cli'){http_response_code(404);exit;}
require dirname(__DIR__).'/bootstrap.php';
try {
    if(count($argv)>2)throw new RuntimeException('Usage : php process-notifications.php [configuration-privée]');
    $configPath=$argv[1]??(getenv('REPARAPID_CONFIG')?:dirname(__DIR__,2).'/private/config.php');
    $app=Reparapid\Ovh\loadApplication($configPath);
    $counts=$app->processNotifications(5);
    echo json_encode(['ok'=>true,'counts'=>$counts],JSON_THROW_ON_ERROR|JSON_UNESCAPED_UNICODE)."\n";
}catch(Throwable $error){fwrite(STDERR,'Traitement des notifications interrompu ('.get_class($error).").\n");exit(1);}
