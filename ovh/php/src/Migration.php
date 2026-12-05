<?php
declare(strict_types=1);
namespace Reparapid\Ovh;

use InvalidArgumentException;

require_once __DIR__.'/Storage.php';
require_once __DIR__.'/Security.php';
require_once __DIR__.'/Domain.php';

/** Offline import only. Never called by the public application or an e-mail worker. */
final class Migration {
    private const TABLES=['rp_workshop','rp_admin','rp_client_accounts','rp_sessions','rp_client_sessions','rp_saas_session_index','rp_limits','rp_hash_leases','rp_notification_settings','rp_notification_preferences','rp_repair_notifications','rp_saas_workshops','rp_registration_requests','rp_staff_admins','rp_staff_sessions'];

    public static function import(Database $db,array $snapshot): array {
        self::record($snapshot,['format','version','exportedAt','workshops','registrationRequests','saasWorkshops']);
        if(($snapshot['format']??null)!=='reparapid-ovh-snapshot'||!in_array($snapshot['version']??null,[1,2],true))self::fail();
        self::integer($snapshot['exportedAt']??null);
        $workshops=self::list($snapshot['workshops']??null);if(!$workshops)self::fail();
        return $db->transaction(function()use($db,$snapshot,$workshops):array{
            // Dedicated target only. Reject foreign tables, wrong engines and any existing data.
            $tables=$db->query('SELECT TABLE_NAME,ENGINE FROM information_schema.tables WHERE table_schema=DATABASE()')->fetchAll();
            if(count($tables)!==count(self::TABLES))throw new StorageError(409,'Le schéma cible doit être neuf et complet.');
            foreach($tables as$table){
                if(!in_array($table['TABLE_NAME'],self::TABLES,true)||$table['ENGINE']!=='InnoDB')throw new StorageError(409,'Le schéma cible doit être dédié et transactionnel.');
            }
            foreach(self::TABLES as$table)if((int)$db->query('SELECT COUNT(*) FROM '.$table)->fetchColumn()!==0)throw new StorageError(409,'La cible contient déjà des données.');
            $seen=[];$summary=['workshops'=>0,'admins'=>0,'staffAdmins'=>0,'clientAccounts'=>0,'notifications'=>0,'registrations'=>0];$primaryEmails=[];
            $entryFields=['workshopId','store','admin','clientAccounts','notificationSettings','notificationPreferences','notifications'];if($snapshot['version']===2)$entryFields[]='staffAdmins';
            foreach($workshops as $raw){$entry=self::record($raw,$entryFields);if($entry['admin']!==null){$account=self::account(self::record($entry['admin'],['id','email','password_hash','role']));$primaryEmails[$account['email']]=true;}}
            foreach($workshops as$raw){
                $entry=self::record($raw,$entryFields);
                $wid=Database::workshopId($entry['workshopId']??null);if(isset($seen[$wid]))self::fail();$seen[$wid]=true;
                $store=Domain::validateStore($entry['store']??null);
                $json=json_encode($store,JSON_THROW_ON_ERROR|JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES|JSON_PRESERVE_ZERO_FRACTION);
                if(strlen($json)>Database::MAX_STORE_BYTES)throw new StorageError(413,'L’atelier dépasse 20 Mio.');
                self::insert($db,'rp_workshop',['workshop_id'=>$wid,'revision'=>$store['revision'],'data'=>$json]);$summary['workshops']++;
                $admin=null;
                if(($entry['admin']??null)!==null){
                    $admin=self::record($entry['admin'],['id','email','password_hash','role']);
                    if(($admin['id']??null)!==1||($admin['role']??null)!=='admin')self::fail();
                    $admin=self::account($admin);self::insert($db,'rp_admin',['workshop_id'=>$wid,...$admin]);$summary['admins']++;
                }
                $staff=$snapshot['version']===2?self::list($entry['staffAdmins']):[];if(count($staff)>20||$staff&&!$admin)self::fail();
                $clientEmails=[];foreach(self::list($entry['clientAccounts']) as $rawClient){$client=self::record($rawClient,['client_id','email','password_hash','enabled','created_at','updated_at']);if(is_string($client['email']))$clientEmails[$client['email']]=true;}
                foreach($staff as $rawStaff){
                    $member=self::account(self::record($rawStaff,['id','workshop_id','name','email','password_hash','enabled','created_at','updated_at']));
                    if(!is_string($member['id'])||preg_match('/\A[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\z/D',$member['id'])!==1||$member['workshop_id']!==$wid||isset($primaryEmails[$member['email']])||isset($clientEmails[$member['email']]))self::fail();
                    self::text($member['name'],80);if($member['name']===''||Domain::trim($member['name'])!==$member['name']||preg_match('/[\x00-\x1f\x7f-\x{009f}]/u',$member['name']))self::fail();
                    self::integer($member['enabled'],1);self::integer($member['created_at']);self::integer($member['updated_at']);self::insert($db,'rp_staff_admins',$member);$summary['staffAdmins']++;
                }
                foreach(self::list($entry['clientAccounts']??null)as$rawAccount){
                    $account=self::account(self::record($rawAccount,['client_id','email','password_hash','enabled','created_at','updated_at']));
                    $account['client_id']=Domain::id($account['client_id']??null);
                    $account['enabled']=self::integer($account['enabled']??null,1);
                    self::integer($account['created_at']??null);self::integer($account['updated_at']??null);
                    if($account['email']===($admin['email']??null)||$account['enabled']&&!array_filter($store['clients'],fn($client)=>$client['id']===$account['client_id']))self::fail();
                    self::insert($db,'rp_client_accounts',['workshop_id'=>$wid,...$account]);$summary['clientAccounts']++;
                }
                if(($entry['notificationSettings']??null)!==null){
                    $settings=self::record($entry['notificationSettings'],['enabled']);self::integer($settings['enabled']??null,1);
                    self::insert($db,'rp_notification_settings',['workshop_id'=>$wid,...$settings]);
                }
                if(($entry['notificationPreferences']??null)!==null){
                    $preferences=self::record($entry['notificationPreferences'],['payload']);self::text($preferences['payload']??null,65536);
                    json_decode($preferences['payload'],false,flags:JSON_THROW_ON_ERROR);
                    self::insert($db,'rp_notification_preferences',['workshop_id'=>$wid,...$preferences]);
                }
                foreach(self::list($entry['notifications']??null)as$rawNotification){
                    $notification=self::record($rawNotification,['id','client_id','console_id','repair_id','recipient','payload','status','attempts','created_at','next_attempt_at','claim_token','lease_until','sent_at','provider_id','error']);
                    foreach(['id'=>255,'client_id'=>120,'console_id'=>120,'repair_id'=>120,'recipient'=>254,'payload'=>65536,'provider_id'=>256,'error'=>65536]as$key=>$length)self::text($notification[$key]??null,$length);
                    if(!in_array($notification['status']??null,['pending','sent','failed','cancelled'],true))self::fail();
                    foreach(['attempts','created_at','next_attempt_at']as$key)self::integer($notification[$key]??null,$key==='attempts'?2147483647:9007199254740991);
                    if(($notification['sent_at']??null)!==null)self::integer($notification['sent_at']);
                    $notification['claim_token']='';$notification['lease_until']=0;
                    self::insert($db,'rp_repair_notifications',['workshop_id'=>$wid,...$notification]);$summary['notifications']++;
                }
            }
            if(!isset($seen['root']))self::fail();
            $metadata=[];
            foreach(self::list($snapshot['saasWorkshops']??null)as$rawMetadata){
                $row=self::record($rawMetadata,['id','email','name','owner_name','created_at']);
                $id=Database::workshopId($row['id']??null);if($id==='root'||!isset($seen[$id])||isset($metadata[$id]))self::fail();
                if(Security::email($row['email']??null)!==($row['email']??null)||!is_string($row['email']))self::fail();
                foreach(['name','owner_name']as$key)self::text($row[$key]??null,120);self::integer($row['created_at']??null);
                $account=$db->query('SELECT email FROM rp_admin WHERE workshop_id=?',[$id])->fetch();if(!$account||$account['email']!==$row['email'])self::fail();
                $row['id']=$id;self::insert($db,'rp_saas_workshops',$row);$metadata[$id]=true;
            }
            if(count($metadata)!==count($seen)-1)self::fail();
            foreach(self::list($snapshot['registrationRequests']??null)as$rawRegistration){
                $row=self::record($rawRegistration,['id','name','email','workshop_name','message','password_hash','status','created_at','updated_at','reviewed_at','reviewed_by','review_note','review_token']);
                Domain::id($row['id']??null);
                foreach(['name'=>120,'email'=>254,'workshop_name'=>120,'message'=>65536,'reviewed_by'=>254,'review_note'=>65536,'review_token'=>43]as$key=>$length)self::text($row[$key]??null,$length);
                if(Security::email($row['email'])!==$row['email']||!in_array($row['status']??null,['pending','approved','rejected'],true))self::fail();
                self::integer($row['created_at']??null);self::integer($row['updated_at']??null);
                if($row['status']==='pending'){if(($row['reviewed_at']??null)!==null||!Security::isSupportedHash($row['password_hash']??null))self::fail();}
                else{if(($row['password_hash']??null)!==null)self::fail();self::integer($row['reviewed_at']??null);}
                self::insert($db,'rp_registration_requests',$row);$summary['registrations']++;
            }
            return $summary;
        });
    }

    private static function account(array $row):array {
        if(!is_string($row['email']??null)||Security::email($row['email'])!==$row['email']||!Security::isSupportedHash($row['password_hash']??null))self::fail();
        return $row;
    }
    private static function insert(Database $db,string $table,array $values):void {
        // Both table and column names come exclusively from the static maps above.
        $columns=array_keys($values);
        $db->query('INSERT INTO '.$table.'('.implode(',',$columns).') VALUES('.implode(',',array_fill(0,count($columns),'?')).')',array_values($values));
    }
    private static function record(mixed $value,array $fields):array {
        if($value instanceof \stdClass)$value=get_object_vars($value);
        if(!is_array($value)||array_is_list($value)||array_diff(array_keys($value),$fields)||array_diff($fields,array_keys($value)))self::fail();
        return $value;
    }
    private static function list(mixed $value):array {if(!is_array($value)||!array_is_list($value)||count($value)>100000)self::fail();return$value;}
    private static function integer(mixed $value,int $max=9007199254740991):int {if(!is_int($value)||$value<0||$value>$max)self::fail();return$value;}
    private static function text(mixed $value,int $max):string {if(!is_string($value)||preg_match('//u',$value)!==1||Domain::length($value)>$max)self::fail();return$value;}
    private static function fail():never {throw new InvalidArgumentException('Snapshot de migration invalide.');}
}
