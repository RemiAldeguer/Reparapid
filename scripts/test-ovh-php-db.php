<?php
declare(strict_types=1);

// Test-only controller. Ownership is kept in this process, never reconstructed
// from an existing database or a caller-provided list during cleanup.
if(PHP_SAPI!=='cli')exit(1);
function answer(array $value):void {echo json_encode($value,JSON_THROW_ON_ERROR|JSON_UNESCAPED_UNICODE)."\n";flush();}
function validName(mixed $name):bool {return is_string($name)&&strlen($name)<=64&&preg_match('/\Areparapid_test_[a-z0-9_]+_[a-f0-9]{12}(?:_rollback)?\z/',$name)===1;}
try{
    if(PHP_VERSION_ID<80400||PHP_INT_SIZE!==8)throw new RuntimeException('PHP 8.4 ou supérieur, 64 bits, est requis ; aucun test n’a été exécuté.');
    foreach(['pdo_mysql','sodium','curl','mbstring','intl']as$extension)if(!extension_loaded($extension))throw new RuntimeException('Extension PHP requise absente : '.$extension.'. Aucun test n’a été exécuté.');
    $dsn=getenv('OVH_MYSQL_TEST_ADMIN_DSN')?:'';
    if(!preg_match('/\Amysql:host=127\.0\.0\.1;port=([0-9]{1,5});charset=utf8mb4\z/',$dsn,$match)||(int)$match[1]<1||(int)$match[1]>65535)throw new RuntimeException('Seul un serveur MySQL de test sur 127.0.0.1 sans schéma est autorisé.');
    $pdo=new PDO($dsn,getenv('OVH_MYSQL_TEST_USER')?:'root',getenv('OVH_MYSQL_TEST_PASSWORD')?:'',[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_TIMEOUT=>5,PDO::ATTR_EMULATE_PREPARES=>false]);
    $owned=[];
    $exists=function(string $name)use($pdo):bool{$query=$pdo->prepare('SELECT COUNT(*) FROM information_schema.schemata WHERE schema_name=?');$query->execute([$name]);return (int)$query->fetchColumn()!==0;};
    $drop=function(string $name)use($pdo,&$owned):void{
        if(!array_key_exists($name,$owned))throw new RuntimeException('Nettoyage refusé : schéma non créé par ce contrôleur.');
        foreach([...$owned[$name],$name]as$schema)$pdo->exec('DROP DATABASE IF EXISTS `'.$schema.'`');
        unset($owned[$name]);
    };
    answer(['ready'=>true,'php'=>PHP_VERSION,'mysql'=>$pdo->getAttribute(PDO::ATTR_SERVER_VERSION)]);
    try{
        while(($line=fgets(STDIN,4097))!==false){
            $id=null;
            try{
                if(strlen($line)>4096||!str_ends_with($line,"\n"))throw new RuntimeException('Commande de contrôle trop grande.');
                $request=json_decode($line,true,flags:JSON_THROW_ON_ERROR);$id=$request['id']??null;$action=$request['action']??'';$name=$request['name']??null;
                if($action==='close'){foreach(array_keys($owned)as$schema)$drop($schema);answer(['id'=>$id,'ok'=>true]);break;}
                if(!validName($name))throw new RuntimeException('Nom de base fictive invalide.');
                if($action==='create'){
                    $children=$request['children']??[];
                    if(!is_array($children)||count($children)>1||($children!==[]&&$children!==[$name.'_rollback']))throw new RuntimeException('Réservation de sous-base invalide.');
                    foreach([...$children,$name]as$schema)if(!validName($schema)||$exists($schema))throw new RuntimeException('Collision de nom : base existante préservée, recette refusée.');
                    // Deliberately no IF NOT EXISTS: a collision never grants ownership.
                    $pdo->exec('CREATE DATABASE `'.$name.'` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci');$owned[$name]=$children;
                }elseif($action==='drop'){$drop($name);
                }elseif($action==='schema'){
                    if(!array_key_exists($name,$owned))throw new RuntimeException('Installation refusée : base non créée par ce contrôleur.');
                    $query=$pdo->prepare('SELECT COUNT(*) FROM information_schema.tables WHERE table_schema=?');$query->execute([$name]);
                    if((int)$query->fetchColumn()!==0)throw new RuntimeException('Installation refusée : base non vide.');
                    $pdo->exec('USE `'.$name.'`');
                    foreach(explode(';',file_get_contents(__DIR__.'/../ovh/php/schema.sql'))as$sql)if(trim($sql)!=='')$pdo->exec($sql);
                }else throw new RuntimeException('Opération de contrôle inconnue.');
                answer(['id'=>$id,'ok'=>true]);
            }catch(Throwable $error){answer(['id'=>$id,'ok'=>false,'error'=>$error instanceof PDOException?'Échec MySQL de test (SQLSTATE '.$error->getCode().').':$error->getMessage()]);}
        }
    }finally{foreach(array_keys($owned)as$schema)$drop($schema);}
}catch(Throwable $error){answer(['fatal'=>true,'error'=>$error instanceof PDOException?'Connexion MySQL de test refusée (SQLSTATE '.$error->getCode().').':$error->getMessage()]);exit(1);}
