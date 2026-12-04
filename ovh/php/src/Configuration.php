<?php
declare(strict_types=1);
namespace Reparapid\Ovh;

final class ConfigurationError extends \RuntimeException {}

/** Parse the actual transport before handing credentials to PDO. No driver-option overrides. */
function mysqlConnectionPlan(array $database,string $publicPath): array {
    if(array_diff(array_keys($database),['dsn','user','password','tlsCaFile','tlsMode'])
        ||!is_string($database['dsn']??null)||!is_string($database['user']??null)||!is_string($database['password']??null))throw new ConfigurationError('Configuration MySQL invalide.');
    $dsn=$database['dsn'];$fields=[];
    if(!str_starts_with($dsn,'mysql:')||strlen($dsn)>2048||preg_match('/[\x00-\x20\x7f]/',$dsn))throw new ConfigurationError('DSN MySQL invalide.');
    foreach(explode(';',substr($dsn,6))as$part){
        if(!preg_match('/\A(host|port|dbname|charset|unix_socket)=([^;=]+)\z/',$part,$match)||isset($fields[$match[1]]))throw new ConfigurationError('DSN MySQL ambigu ou non autorisé.');
        $fields[$match[1]]=$match[2];
    }
    if(($fields['charset']??null)!=='utf8mb4'||!preg_match('/\A[A-Za-z0-9_]{1,64}\z/',$fields['dbname']??''))throw new ConfigurationError('La base MySQL et utf8mb4 doivent être explicites.');
    if(isset($fields['unix_socket'])){
        $socket=$fields['unix_socket'];$real=realpath($socket);
        if(isset($fields['host'])||isset($fields['port'])||!str_starts_with($socket,'/')||$real!==$socket||is_link($socket)||filetype($socket)!=='socket')throw new ConfigurationError('Socket MySQL local invalide.');
        $local=true;$transport='unix_socket='.$socket;
    }else{
        $host=$fields['host']??'';
        $dns=preg_match('/\A(?=.{1,253}\z)(?:[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)*[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?\z/',$host)===1;
        if($host===''||strtolower($host)==='localhost'||(!filter_var($host,FILTER_VALIDATE_IP)&&!$dns))throw new ConfigurationError('Hôte MySQL explicite invalide.');
        $port=$fields['port']??'3306';
        if(!preg_match('/\A[1-9][0-9]{0,4}\z/',$port)||(int)$port>65535)throw new ConfigurationError('Port MySQL invalide.');
        $local=in_array($host,['127.0.0.1','::1'],true);$transport='host='.$host.';port='.$port;
    }
    $mode=array_key_exists('tlsMode',$database)?$database['tlsMode']:'verify-full';
    if(!is_string($mode)||!in_array($mode,['verify-full','encrypted'],true))throw new ConfigurationError('Mode TLS MySQL invalide.');
    $ca=array_key_exists('tlsCaFile',$database)?$database['tlsCaFile']:'';
    if(!is_string($ca)||($mode==='verify-full'&&!$local&&$ca===''))throw new ConfigurationError('Une autorité de certification MySQL vérifiée est requise hors boucle locale.');
    $tls=$mode==='encrypted'||$ca!=='';
    $options=[\PDO::ATTR_ERRMODE=>\PDO::ERRMODE_EXCEPTION,\PDO::ATTR_EMULATE_PREPARES=>false,
        \PDO::ATTR_DEFAULT_FETCH_MODE=>\PDO::FETCH_ASSOC,\PDO::ATTR_PERSISTENT=>false,
        mysqlDriverAttribute('ATTR_MULTI_STATEMENTS')=>false];
    if($tls&&(!extension_loaded('mysqlnd')||!function_exists('openssl_x509_read')))throw new ConfigurationError('mysqlnd et OpenSSL sont requis pour MySQL TLS.');
    if($ca!==''){
        $public=realpath($publicPath);$real=realpath($ca);
        if($public===false||!is_dir($public)||!str_starts_with($ca,'/')||$real!==$ca||is_link($ca)||!is_file($ca)||!is_readable($ca)
            ||str_starts_with($ca,$public.'/')||(fileperms($ca)&0022)!==0||filesize($ca)<1||filesize($ca)>2*1024*1024)throw new ConfigurationError('Le certificat CA MySQL doit être un fichier local protégé hors du dossier public.');
        $pem=file_get_contents($ca);
        if($pem===false||str_contains($pem,'PRIVATE KEY')||!preg_match_all('/-----BEGIN CERTIFICATE-----[\s\S]+?-----END CERTIFICATE-----/',$pem,$certificates))throw new ConfigurationError('Le fichier CA MySQL doit contenir des certificats PEM.');
        foreach($certificates[0]as$certificate)if(@openssl_x509_read($certificate)===false)throw new ConfigurationError('Certificat CA MySQL invalide.');
        $options[mysqlDriverAttribute('ATTR_SSL_CA')]=$ca;
    }
    if($tls)$options[mysqlDriverAttribute('ATTR_SSL_VERIFY_SERVER_CERT')]=$mode==='verify-full';
    // A nonempty SSL cipher option makes mysqlnd request TLS even without a CA.
    if($mode==='encrypted')$options[mysqlDriverAttribute('ATTR_SSL_CIPHER')]='DEFAULT';
    return ['dsn'=>'mysql:'.$transport.';dbname='.$fields['dbname'].';charset=utf8mb4','options'=>$options,'tls'=>$tls];
}

function mysqlDriverAttribute(string $name): int {
    foreach(['Pdo\\Mysql::'.$name,'PDO::MYSQL_'.$name]as$constant)if(defined($constant))return constant($constant);
    throw new ConfigurationError('Le pilote PDO MySQL requis est indisponible.');
}

/** Shared by HTTP, CRON and snapshot imports; TLS is checked before any application SQL. */
function connectDatabase(array $config): \PDO {
    $database=$config['database']??null;
    if(!is_array($database)||!is_string($config['publicPath']??null))throw new ConfigurationError('Configuration MySQL invalide.');
    $plan=mysqlConnectionPlan($database,$config['publicPath']);
    $pdo=new \PDO($plan['dsn'],$database['user'],$database['password'],$plan['options']);
    if($plan['tls']){
        $statement=$pdo->query("SHOW SESSION STATUS LIKE 'Ssl_cipher'");
        $row=$statement->fetch(\PDO::FETCH_NUM);$statement->closeCursor();
        if(!is_array($row)||!is_string($row[1]??null)||trim($row[1])==='')throw new ConfigurationError('La connexion MySQL chiffrée n’a pas été établie.');
    }
    return $pdo;
}

function loadConfiguration(string $configPath): array {
    if(PHP_VERSION_ID<80400||PHP_INT_SIZE!==8)throw new ConfigurationError('PHP 8.4 ou supérieur, en 64 bits, est requis.');
    foreach(['pdo_mysql','sodium','curl','mbstring','intl'] as $extension)if(!extension_loaded($extension))throw new ConfigurationError('Une extension PHP requise est indisponible.');
    $real=realpath($configPath);
    if($real===false||!is_file($real)||is_link($configPath)||filesize($real)>128*1024||(fileperms($real)&0007)!==0||(fileperms($real)&0022)!==0)throw new ConfigurationError('Le fichier de configuration doit être privé et protégé en écriture.');
    // The configuration path is deployment-controlled, never taken from HTTP.
    // When PHP exposes DOCUMENT_ROOT, refuse a public config before executing it.
    $documentRoot=isset($_SERVER['DOCUMENT_ROOT'])&&$_SERVER['DOCUMENT_ROOT']!==''?realpath($_SERVER['DOCUMENT_ROOT']):false;
    if($documentRoot!==false&&str_starts_with($real,$documentRoot.'/'))throw new ConfigurationError('La configuration doit être hors du dossier public.');
    $config=(static function(string $filename){return require $filename;})($real);
    if(!is_array($config))throw new ConfigurationError('Configuration invalide.');
    $production=$config['production']??true;if(!is_bool($production))throw new ConfigurationError('Mode de publication invalide.');
    $origin=$config['origin']??null;
    if(!is_string($origin)||preg_match('/[\x00-\x20\x7f]/',$origin))throw new ConfigurationError('Origine de publication invalide.');
    $url=parse_url($origin);
    if(!$url||!isset($url['scheme'],$url['host'])||isset($url['user'])||isset($url['pass'])||isset($url['query'])||isset($url['fragment'])||isset($url['path'])||!in_array($url['scheme'],['https','http'],true))throw new ConfigurationError('L’origine doit être une adresse sans chemin.');
    $local=in_array(strtolower($url['host']),['localhost','127.0.0.1','[::1]'],true);
    if($url['scheme']!=='https'&&($production||!$local))throw new ConfigurationError('HTTPS est requis hors développement local.');
    $publicPath=isset($config['publicPath'])&&is_string($config['publicPath'])?realpath($config['publicPath']):false;
    if($publicPath===false||!is_dir($publicPath)||is_link($config['publicPath'])||str_starts_with($real,$publicPath.'/'))throw new ConfigurationError('Le dossier public et la configuration doivent être séparés.');
    $manifest=isset($config['assetManifest'])&&is_string($config['assetManifest'])?realpath($config['assetManifest']):false;
    if($manifest===false||!is_file($manifest)||str_starts_with($manifest,$publicPath.'/')||filesize($manifest)>2*1024*1024)throw new ConfigurationError('Le manifeste public doit être protégé hors du dossier public.');
    $database=$config['database']??null;
    if(!is_array($database))throw new ConfigurationError('Configuration MySQL invalide.');
    $plan=mysqlConnectionPlan($database,$publicPath);$database['dsn']=$plan['dsn'];
    if($database['user']===''||$production&&$database['password']==='')throw new ConfigurationError('Les identifiants MySQL restent à configurer.');
    $env=$config['notificationEnv']??[];if(!is_array($env))throw new ConfigurationError('Configuration d’e-mail invalide.');
    foreach($env as $key=>$value)if(!is_string($key)||!is_string($value)||str_contains($key,"\0"))throw new ConfigurationError('Configuration d’e-mail invalide.');
    $env['APP_ORIGIN']=$origin;
    return [...$config,'origin'=>$origin,'production'=>$production,'publicPath'=>$publicPath,'assetManifest'=>$manifest,'notificationEnv'=>$env,'database'=>$database];
}
