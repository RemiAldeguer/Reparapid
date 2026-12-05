<?php
declare(strict_types=1);
namespace Reparapid\Ovh\Tests\Migration;

use PDO;
use Reparapid\Ovh\Database;
use Reparapid\Ovh\Migration;
use Reparapid\Ovh\Security;
use RuntimeException;
use Throwable;

require_once __DIR__ . '/../../ovh/php/src/Storage.php';
require_once __DIR__ . '/../../ovh/php/src/Security.php';
require_once __DIR__ . '/../../ovh/php/src/Domain.php';
require_once __DIR__ . '/../../ovh/php/src/Migration.php';

function expect(bool $value,string $message): void {if(!$value)throw new RuntimeException($message);}
function install(PDO $pdo): void {
    if((int)$pdo->query('SELECT COUNT(*) FROM information_schema.tables WHERE table_schema=DATABASE()')->fetchColumn()!==0)throw new RuntimeException('Only a fresh empty fixture schema is allowed');
    foreach(explode(';',file_get_contents(__DIR__.'/../../ovh/php/schema.sql')) as $sql)if(trim($sql)!=='')$pdo->exec($sql);
}
$dsn=getenv('OVH_MYSQL_TEST_DSN')?:'';
if(!preg_match('/\Amysql:host=(127\.0\.0\.1|localhost);(?:port=\d+;)?dbname=(reparapid_test_[a-z0-9_]+)(?:;charset=utf8mb4)?\z/',$dsn,$match))throw new RuntimeException('Dedicated local test schema required');
if(!isset($argv[1]))throw new RuntimeException('Supply a synthetic exported fixture JSON');
$snapshot=(array)json_decode(file_get_contents($argv[1]),false,flags:JSON_THROW_ON_ERROR);
$user=getenv('OVH_MYSQL_TEST_USER')?:'root';$password=getenv('OVH_MYSQL_TEST_PASSWORD')?:'';
$pdo=new PDO($dsn,$user,$password,[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION]);install($pdo);$db=new Database($pdo);
$tests=[
    'full snapshot preserves tenant stores, accounts, preferences and notification history without sessions' => function()use($db,$snapshot):void{
        $summary=Migration::import($db,$snapshot);
        expect($summary['workshops']===2&&$summary['clientAccounts']===2&&$summary['notifications']===6&&$summary['registrations']===2,'Import totals');
        expect($db->readWorkshop('root')['revision']===7,'Root revision');
        expect($db->readWorkshop('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa')['revision']===11,'Tenant revision');
        $account=$db->query('SELECT password_hash FROM rp_client_accounts WHERE workshop_id=?',['root'])->fetch();
        expect($account['password_hash']===$snapshot['workshops'][0]->clientAccounts[0]->password_hash,'Password hash rewritten');
        expect(Security::verifyPassword('Fixture fictive — Réparation 🎮 2026',$account['password_hash']),'Password lost during import');
        foreach(['rp_sessions','rp_client_sessions','rp_saas_session_index','rp_limits','rp_hash_leases']as$table)expect((int)$db->query('SELECT COUNT(*) FROM '.$table)->fetchColumn()===0,'Transient state copied');
        foreach($db->query('SELECT status,attempts,claim_token,lease_until FROM rp_repair_notifications ORDER BY workshop_id,id')->fetchAll()as$row)expect($row['claim_token']===''&&(int)$row['lease_until']===0,'Claim copied');
        expect($db->query('SELECT payload FROM rp_notification_preferences WHERE workshop_id=?',['root'])->fetchColumn()===$snapshot['workshops'][0]->notificationPreferences->payload,'Preferences changed');
        $history=$db->query('SELECT status,attempts,provider_id,sent_at FROM rp_repair_notifications WHERE workshop_id=? ORDER BY id',['root'])->fetchAll();
        expect(array_column($history,'status')===['pending','sent','failed'],'Statuses replayed');
        expect((int)$history[1]['attempts']===1&&$history[1]['provider_id']==='fictional-provider-id'&&(int)$history[1]['sent_at']===3,'Sent event metadata lost');
        $registrations=$db->query('SELECT status,password_hash,reviewed_at,review_note FROM rp_registration_requests ORDER BY id')->fetchAll();
        expect(array_column($registrations,'status')===['pending','rejected']&&$registrations[0]['password_hash']!==null&&$registrations[1]['password_hash']===null,'Registration history changed');
        expect((int)$registrations[1]['reviewed_at']===2&&$registrations[1]['review_note']==='Demande fictive rejetée','Review metadata lost');
    },
    'repeated import refuses an existing target without changing it' => function()use($db,$snapshot):void{
        $before=$db->readWorkshop('root');$refused=false;
        try{Migration::import($db,$snapshot);}catch(\Reparapid\Ovh\StorageError$error){$refused=$error->status===409;}
        expect($refused,'Repeated import accepted');expect($db->readWorkshop('root')===$before,'Existing target changed');
        expect((int)$db->query('SELECT COUNT(*) FROM rp_repair_notifications')->fetchColumn()===6,'History duplicated');
    },
    'a failure in the later tenant rolls back every previously inserted workshop and account' => function()use($pdo,$dsn,$match,$user,$password,$snapshot):void{
        $name=$match[2].'_rollback';$pdo->exec('CREATE DATABASE `'.$name.'`');
        $second=new PDO(str_replace('dbname='.$match[2],'dbname='.$name,$dsn),$user,$password,[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION]);install($second);$database=new Database($second);
        $broken=(array)json_decode(json_encode($snapshot,JSON_THROW_ON_ERROR),false,flags:JSON_THROW_ON_ERROR);
        $broken['workshops'][1]->clientAccounts[0]->password_hash='unsupported-hash';
        $refused=false;try{Migration::import($database,$broken);}catch(Throwable){$refused=true;}
        expect($refused,'Invalid later tenant accepted');
        foreach(['rp_workshop','rp_admin','rp_client_accounts','rp_repair_notifications','rp_notification_settings']as$table)expect((int)$database->query('SELECT COUNT(*) FROM '.$table)->fetchColumn()===0,'Partial import remained');
    },
];
$failed=0;foreach($tests as$name=>$run){try{$run();echo"ok - $name\n";}catch(Throwable$error){$failed++;fwrite(STDERR,"not ok - $name: {$error->getMessage()}\n");}}
echo count($tests).' migration tests; '.$failed." failures\n";exit($failed?1:0);
