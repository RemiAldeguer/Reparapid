<?php
declare(strict_types=1);

use function Reparapid\Ovh\connectDatabase;

require_once __DIR__.'/../../../ovh/php/src/Configuration.php';

$root=getenv('OVH_TLS_TEST_ROOT');
if(!is_string($root)||!is_dir($root)||!is_dir($root.'/public'))throw new RuntimeException('Le contrôleur TLS local est requis.');
$ports=[];
foreach(['VALID','WRONG_HOST','CLEARTEXT','PREAUTH'] as $name){
    $value=getenv('OVH_TLS_TEST_'.$name.'_PORT');
    if(!is_string($value)||!ctype_digit($value)||(int)$value<1||(int)$value>65535)throw new RuntimeException('Port de test local invalide.');
    $ports[$name]=(int)$value;
}
$configuration=static fn(int $port,string $ca):array=>[
    'publicPath'=>$root.'/public',
    'database'=>['dsn'=>'mysql:host=127.0.0.1;port='.$port.';dbname=mysql;charset=utf8mb4','user'=>'root','password'=>'','tlsCaFile'=>$root.'/'.$ca.'.pem'],
];
$pdo=connectDatabase($configuration($ports['VALID'],'ca'));
$cipher=$pdo->query("SHOW SESSION STATUS LIKE 'Ssl_cipher'")->fetch(PDO::FETCH_ASSOC);
if(!is_array($cipher)||!is_string($cipher['Value']??null)||$cipher['Value']==='')throw new RuntimeException('La connexion acceptée doit être chiffrée.');
echo "ok - CA de test approuvée, nom SAN correspondant et chiffrement réel\n";
$pdo=null;

$assertPlainServer=static function(int $port)use($configuration):void{
    $plain=$configuration($port,'ca');unset($plain['database']['tlsCaFile']);
    $pdo=connectDatabase($plain);
    $row=$pdo->query("SHOW SESSION STATUS LIKE 'Ssl_cipher'")->fetch(PDO::FETCH_ASSOC);
    if(!is_array($row)||($row['Value']??null)!=='')throw new RuntimeException('Le serveur fictif sans TLS doit rester joignable sans chiffrement.');
};
foreach([['mauvaise CA',$ports['VALID'],'wrong-ca'],['mauvais nom',$ports['WRONG_HOST'],'ca'],['serveur sans TLS',$ports['CLEARTEXT'],'ca']] as [$label,$port,$ca]){
    if($port===$ports['CLEARTEXT'])$assertPlainServer($port);
    $rejected=false;
    try{
        $unexpected=connectDatabase($configuration($port,$ca));
        throw new RuntimeException('Connexion acceptée pour '.$label.'.');
    }
    catch(PDOException $error){
        $description=strtolower($error->getMessage());
        $rejected=str_contains($description,'ssl')||str_contains($description,'certificate')||str_contains($description,'tls');
        // mysqlnd closes before authentication when CLIENT_SSL is unavailable;
        // that protocol refusal is surfaced as 2006 rather than a TLS-specific error.
        if($port===$ports['CLEARTEXT']&&(int)($error->errorInfo[1]??0)===2006)$rejected=true;
        if(!$rejected)throw new RuntimeException('Refus sans rapport avec TLS pour '.$label.' : '.$description);
    }
    catch(Reparapid\Ovh\ConfigurationError){$rejected=true;}
    if(!$rejected)throw new RuntimeException('Connexion non refusée pour '.$label.'.');
    if($port===$ports['CLEARTEXT'])$assertPlainServer($port);
    echo 'ok - '.$label." refusé sans désactivation de TLS\n";
}

$encryptedConfiguration=static function(int $port)use($configuration):array{
    $config=$configuration($port,'ca');unset($config['database']['tlsCaFile']);
    $config['database']['tlsMode']='encrypted';
    return $config;
};
foreach([['chaîne autosignée non approuvée',$ports['VALID']],['nom de certificat différent',$ports['WRONG_HOST']]] as [$label,$port]){
    $pdo=connectDatabase($encryptedConfiguration($port));
    $cipher=$pdo->query("SHOW SESSION STATUS LIKE 'Ssl_cipher'")->fetch(PDO::FETCH_ASSOC);
    if(!is_array($cipher)||!is_string($cipher['Value']??null)||$cipher['Value']==='')throw new RuntimeException('Le mode encrypted doit réellement chiffrer la connexion.');
    $pdo=null;
    echo 'ok - mode encrypted, '.$label.", chiffrement réel conservé\n";
}
foreach([['serveur MySQL réel sans TLS',$ports['CLEARTEXT']],['protocole sans CLIENT_SSL avant authentification',$ports['PREAUTH']]] as [$label,$port]){
    if($port===$ports['CLEARTEXT'])$assertPlainServer($port);
    $rejected=false;
    try{
        connectDatabase($encryptedConfiguration($port));
        throw new RuntimeException('Le mode encrypted a accepté un serveur sans TLS.');
    }catch(PDOException $error){
        $description=strtolower($error->getMessage());
        $rejected=str_contains($description,'ssl')||str_contains($description,'certificate')||str_contains($description,'tls')||(int)($error->errorInfo[1]??0)===2006;
        if(!$rejected)throw new RuntimeException('Refus sans rapport avec TLS pour '.$label.' : '.$description);
    }catch(Reparapid\Ovh\ConfigurationError){$rejected=true;}
    if(!$rejected)throw new RuntimeException('Le mode encrypted doit refuser tout transport non chiffré.');
    if($port===$ports['CLEARTEXT'])$assertPlainServer($port);
    echo 'ok - mode encrypted, '.$label." refusé\n";
}
