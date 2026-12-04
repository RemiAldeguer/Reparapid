<?php
declare(strict_types=1);
namespace Reparapid\Ovh\Tests\StaffMigration;
use Reparapid\Ovh\{StaffSchema,Security};
require_once __DIR__.'/../../ovh/php/src/StaffSchema.php';
require_once __DIR__.'/../../ovh/php/src/Security.php';
function expect(bool $ok,string $label):void {if(!$ok)throw new \RuntimeException($label);}
$dsn=getenv('OVH_MYSQL_TEST_DSN')?:'';if(!preg_match('/\Amysql:host=127\.0\.0\.1;port=\d+;dbname=reparapid_test_[a-z0-9_]+;charset=utf8mb4\z/',$dsn))throw new \RuntimeException('Fresh local fixture schema required');
$pdo=new \PDO($dsn,getenv('OVH_MYSQL_TEST_USER')?:'root',getenv('OVH_MYSQL_TEST_PASSWORD')?:'',[\PDO::ATTR_ERRMODE=>\PDO::ERRMODE_EXCEPTION]);expect((int)$pdo->query('SELECT COUNT(*) FROM information_schema.tables WHERE table_schema=DATABASE()')->fetchColumn()===0,'Refusing existing fixture');
foreach(explode(';',file_get_contents(__DIR__.'/../../ovh/php/schema.sql')) as $sql)if(trim($sql)!==''&&!preg_match('/CREATE TABLE IF NOT EXISTS rp_staff_(?:admins|sessions)\s/i',$sql))$pdo->exec($sql);
$pdo->exec("INSERT INTO rp_workshop VALUES('root',7,'{\"revision\":7}')");$hash=Security::hashPassword('Un mot de passe principal récemment changé 2026');$s=$pdo->prepare("INSERT INTO rp_admin VALUES('root',1,? ,?,'admin')");$s->execute(['owner@example.invalid',$hash]);$pdo->exec("INSERT INTO rp_sessions VALUES(REPEAT('a',64),'root',1,REPEAT('b',43),9999999999999,1)");
$check=StaffSchema::run($pdo,false);expect($check['missingTables']===2&&!$check['ready'],'Preflight wrote schema');
$apply=StaffSchema::run($pdo,true);expect($apply['createdTables']===2&&$apply['legacyPreserved']&&$apply['staffAccounts']===0,'Additive expansion');
expect($pdo->query("SELECT password_hash FROM rp_admin WHERE workshop_id='root'")->fetchColumn()===$hash,'Recent principal password changed');expect((int)$pdo->query('SELECT COUNT(*) FROM rp_sessions')->fetchColumn()===1,'Principal session changed');expect((int)$pdo->query("SELECT revision FROM rp_workshop WHERE workshop_id='root'")->fetchColumn()===7,'Store changed');
$again=StaffSchema::run($pdo,true);expect($again['createdTables']===0&&$again['ready'],'Repeat changed schema');
$pdo->exec('ALTER TABLE rp_staff_admins ADD COLUMN unexpected INT NULL');$refused=false;try{StaffSchema::run($pdo,true);}catch(\Throwable){$refused=true;}expect($refused,'Drifted schema accepted');expect($pdo->query("SELECT password_hash FROM rp_admin WHERE workshop_id='root'")->fetchColumn()===$hash,'Refusal changed principal');
echo "Staff additive migration preflight, preservation, idempotence and drift rejection passed\n";
