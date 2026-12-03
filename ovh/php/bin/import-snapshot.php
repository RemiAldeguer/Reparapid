<?php
declare(strict_types=1);

use Reparapid\Ovh\Database;
use Reparapid\Ovh\Migration;
use function Reparapid\Ovh\loadConfiguration;

if(PHP_SAPI!=='cli'){http_response_code(404);exit;}
require_once __DIR__.'/../src/Configuration.php';
require_once __DIR__.'/../src/Migration.php';

try{
    if(count($argv)!==5||$argv[1]!=='--input'||$argv[3]!=='--config')throw new RuntimeException('Arguments invalides.');
    $input=realpath($argv[2]);
    if($input===false||!is_file($input)||is_link($argv[2])||filesize($input)>64*1024*1024||(fileperms($input)&0077)!==0)throw new RuntimeException('Le snapshot doit être privé et inférieur à 64 Mio.');
    $config=loadConfiguration($argv[4]);
    if(str_starts_with($input,$config['publicPath'].'/'))throw new RuntimeException('Le snapshot ne doit pas être publié.');
    $snapshot=json_decode(file_get_contents($input),false,flags:JSON_THROW_ON_ERROR);
    if(!$snapshot instanceof stdClass)throw new RuntimeException('Snapshot invalide.');
    $dbConfig=$config['database'];
    $pdo=new PDO($dbConfig['dsn'],$dbConfig['user'],$dbConfig['password'],[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_PERSISTENT=>false,Pdo\Mysql::ATTR_MULTI_STATEMENTS=>false]);
    Migration::import(new Database($pdo),get_object_vars($snapshot));
    fwrite(STDOUT,"Import privé terminé. Aucun e-mail envoyé.\n");
}catch(Throwable){fwrite(STDERR,"Import refusé : vérifier le snapshot privé, la configuration et la cible vide.\n");exit(1);}
