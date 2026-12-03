<?php
declare(strict_types=1);
namespace Reparapid\Ovh;

require_once __DIR__.'/src/Configuration.php';
if(PHP_VERSION_ID<80400||PHP_INT_SIZE!==8)throw new ConfigurationError('PHP 8.4 ou supérieur, en 64 bits, est requis.');
require_once __DIR__.'/src/Http.php';
require_once __DIR__.'/src/Security.php';
require_once __DIR__.'/src/Storage.php';
require_once __DIR__.'/src/Domain.php';
require_once __DIR__.'/src/Intakes.php';
require_once __DIR__.'/src/Proposals.php';
require_once __DIR__.'/src/Deliveries.php';
require_once __DIR__.'/src/Notifications.php';
require_once __DIR__.'/src/PublicAssets.php';

function applicationFromConfiguration(array $config): Application {
    require_once __DIR__.'/src/Application.php';
    $mysqlMultipleStatements=defined('Pdo\\Mysql::ATTR_MULTI_STATEMENTS')?constant('Pdo\\Mysql::ATTR_MULTI_STATEMENTS'):constant('PDO::MYSQL_ATTR_MULTI_STATEMENTS');
    $pdo=new \PDO($config['database']['dsn'],$config['database']['user'],$config['database']['password'],[
        \PDO::ATTR_ERRMODE=>\PDO::ERRMODE_EXCEPTION,\PDO::ATTR_EMULATE_PREPARES=>false,
        \PDO::ATTR_DEFAULT_FETCH_MODE=>\PDO::FETCH_ASSOC,$mysqlMultipleStatements=>false,
    ]);
    return new Application(new Database($pdo),$config);
}
function loadApplication(string $configPath): Application {return applicationFromConfiguration(loadConfiguration($configPath));}
