<?php
declare(strict_types=1);
namespace Reparapid\Ovh;

final class ConfigurationError extends \RuntimeException {}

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
    if(!is_array($database)||!is_string($database['dsn']??null)||!str_starts_with($database['dsn'],'mysql:')||preg_match('/[\x00-\x1f\x7f]/',$database['dsn'])||!preg_match('/(?:^|;)charset=utf8mb4(?:;|$)/',$database['dsn'])||!is_string($database['user']??null)||!is_string($database['password']??null))throw new ConfigurationError('La connexion MySQL doit être configurée explicitement en utf8mb4.');
    if($database['user']===''||$production&&$database['password']==='')throw new ConfigurationError('Les identifiants MySQL restent à configurer.');
    $env=$config['notificationEnv']??[];if(!is_array($env))throw new ConfigurationError('Configuration d’e-mail invalide.');
    foreach($env as $key=>$value)if(!is_string($key)||!is_string($value)||str_contains($key,"\0"))throw new ConfigurationError('Configuration d’e-mail invalide.');
    $env['APP_ORIGIN']=$origin;
    return [...$config,'origin'=>$origin,'production'=>$production,'publicPath'=>$publicPath,'assetManifest'=>$manifest,'notificationEnv'=>$env,'database'=>$database];
}
