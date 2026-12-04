<?php
declare(strict_types=1);
require __DIR__.'/../../ovh/php/src/Configuration.php';
$input=json_decode(stream_get_contents(STDIN),true,512,JSON_THROW_ON_ERROR);
try {
    if(($input['action']??'')==='load'){
        Reparapid\Ovh\loadConfiguration($input['file']);$out=['ok'=>true];
    } else {
        $plan=Reparapid\Ovh\mysqlConnectionPlan($input['database'],$input['publicPath']);
        $attr=static fn(string $name)=>constant(defined('Pdo\\Mysql::'.$name)?'Pdo\\Mysql::'.$name:'PDO::MYSQL_'.$name);
        $out=['ok'=>true,'dsn'=>$plan['dsn'],'tls'=>$plan['tls'],'persistent'=>$plan['options'][PDO::ATTR_PERSISTENT]??null,
            'emulated'=>$plan['options'][PDO::ATTR_EMULATE_PREPARES]??null,
            'multiStatements'=>$plan['options'][$attr('ATTR_MULTI_STATEMENTS')]??null,
            'ca'=>$plan['options'][$attr('ATTR_SSL_CA')]??null,
            'cipher'=>$plan['options'][$attr('ATTR_SSL_CIPHER')]??null,
            'verify'=>$plan['options'][$attr('ATTR_SSL_VERIFY_SERVER_CERT')]??null];
    }
    echo json_encode($out,JSON_THROW_ON_ERROR);
} catch(Throwable $error) {echo json_encode(['ok'=>false,'error'=>$error::class],JSON_THROW_ON_ERROR);}
