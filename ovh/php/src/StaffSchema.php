<?php
declare(strict_types=1);
namespace Reparapid\Ovh;

/** Explicit CLI expansion only. Never instantiated by an HTTP request. */
final class StaffSchema {
    private const LEGACY=['rp_workshop'=>'workshop_id','rp_admin'=>'workshop_id','rp_sessions'=>'token_hash','rp_client_accounts'=>'workshop_id,client_id','rp_client_sessions'=>'token_hash','rp_limits'=>'workshop_id,key_hash','rp_hash_leases'=>'workshop_id,slot','rp_notification_settings'=>'workshop_id','rp_notification_preferences'=>'workshop_id','rp_repair_notifications'=>'workshop_id,id','rp_saas_workshops'=>'id','rp_saas_session_index'=>'token_hash','rp_registration_requests'=>'id'];
    private const STAFF=['rp_staff_admins','rp_staff_sessions'];
    private static function require(bool $ok):void {if(!$ok)throw new \RuntimeException('Le schéma des administrateurs doit être vérifié avant publication.');}
    private static function tables(\PDO $pdo):array {return $pdo->query('SELECT TABLE_NAME,ENGINE,TABLE_COLLATION FROM information_schema.tables WHERE table_schema=DATABASE()')->fetchAll(\PDO::FETCH_ASSOC);}
    private static function statement(\PDO $pdo,string $sql,string $table):array {$s=$pdo->prepare($sql);$s->execute([$table]);return $s->fetchAll(\PDO::FETCH_ASSOC);}
    private static function verify(\PDO $pdo,string $table):void {
        $ascii='ascii_bin';$utf8='utf8mb4_bin';
        $expected=$table==='rp_staff_admins'?
            [['id','char(36)',$ascii,null],['workshop_id','varchar(36)',$ascii,null],['name','varchar(320)',$utf8,null],['email','varchar(254)',$utf8,null],['password_hash','varchar(255)',$ascii,null],['enabled','tinyint unsigned',null,'1'],['created_at','bigint unsigned',null,null],['updated_at','bigint unsigned',null,null]]:
            [['token_hash','char(64)',$ascii,null],['workshop_id','varchar(36)',$ascii,null],['staff_id','char(36)',$ascii,null],['csrf','varchar(43)',$ascii,null],['expires_at','bigint unsigned',null,null],['seen_at','bigint unsigned',null,null]];
        $actual=self::statement($pdo,'SELECT COLUMN_NAME,COLUMN_TYPE,COLLATION_NAME,COLUMN_DEFAULT,IS_NULLABLE,EXTRA FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name=? ORDER BY ORDINAL_POSITION',$table);
        self::require(count($actual)===count($expected));
        foreach($expected as $i=>$entry){$row=$actual[$i];self::require([$row['COLUMN_NAME'],$row['COLUMN_TYPE'],$row['COLLATION_NAME'],$row['COLUMN_DEFAULT']] === $entry&&$row['IS_NULLABLE']==='NO'&&$row['EXTRA']==='');}
        $indexes=[];foreach(self::statement($pdo,'SELECT INDEX_NAME,COLUMN_NAME,NON_UNIQUE FROM information_schema.statistics WHERE table_schema=DATABASE() AND table_name=? ORDER BY INDEX_NAME,SEQ_IN_INDEX',$table) as $row){$key=$row['INDEX_NAME'];$indexes[$key]??=['unique'=>(int)$row['NON_UNIQUE']===0,'columns'=>[]];$indexes[$key]['columns'][]=$row['COLUMN_NAME'];}
        $canonical=static function(array $indexes):array {$out=[];foreach($indexes as $index)$out[]=($index['unique']?'U:':'N:').implode(',',$index['columns']);sort($out);return $out;};
        $wanted=$table==='rp_staff_admins'?['U:id','U:email','U:workshop_id,id']:['U:token_hash','N:workshop_id,staff_id,seen_at','N:expires_at'];sort($wanted);self::require($canonical($indexes)===$wanted);
        $foreign=self::statement($pdo,'SELECT k.COLUMN_NAME,k.REFERENCED_TABLE_NAME,k.REFERENCED_COLUMN_NAME,k.REFERENCED_TABLE_SCHEMA,r.DELETE_RULE,r.UPDATE_RULE FROM information_schema.key_column_usage k JOIN information_schema.referential_constraints r ON r.CONSTRAINT_SCHEMA=k.CONSTRAINT_SCHEMA AND r.CONSTRAINT_NAME=k.CONSTRAINT_NAME AND r.TABLE_NAME=k.TABLE_NAME WHERE k.TABLE_SCHEMA=DATABASE() AND k.TABLE_NAME=? AND k.REFERENCED_TABLE_NAME IS NOT NULL ORDER BY k.ORDINAL_POSITION',$table);
        $wanted=$table==='rp_staff_admins'?[['workshop_id','rp_workshop','workshop_id']]:[['workshop_id','rp_staff_admins','workshop_id'],['staff_id','rp_staff_admins','id']];self::require(count($foreign)===count($wanted));$database=$pdo->query('SELECT DATABASE()')->fetchColumn();
        foreach($foreign as $i=>$row)self::require([$row['COLUMN_NAME'],$row['REFERENCED_TABLE_NAME'],$row['REFERENCED_COLUMN_NAME']]===$wanted[$i]&&$row['REFERENCED_TABLE_SCHEMA']===$database&&($table==='rp_staff_admins'?in_array($row['DELETE_RULE'],['RESTRICT','NO ACTION'],true):$row['DELETE_RULE']==='CASCADE')&&in_array($row['UPDATE_RULE'],['RESTRICT','NO ACTION'],true));
        $checks=self::statement($pdo,"SELECT c.CHECK_CLAUSE FROM information_schema.check_constraints c JOIN information_schema.table_constraints t ON t.CONSTRAINT_SCHEMA=c.CONSTRAINT_SCHEMA AND t.CONSTRAINT_NAME=c.CONSTRAINT_NAME WHERE t.TABLE_SCHEMA=DATABASE() AND t.TABLE_NAME=? AND t.CONSTRAINT_TYPE='CHECK'",$table);
        self::require(count($checks)===($table==='rp_staff_admins'?1:0));if($checks)self::require(preg_replace('/[`\\s()]/','',strtolower($checks[0]['CHECK_CLAUSE']))==='enabledin0,1');
    }
    private static function fingerprint(\PDO $pdo):array {
        $out=[];foreach(self::LEGACY as $table=>$order){$digest=hash_init('sha256');$count=0;$s=$pdo->query('SELECT * FROM '.$table.' ORDER BY '.$order);while($row=$s->fetch(\PDO::FETCH_ASSOC)){hash_update($digest,json_encode($row,JSON_THROW_ON_ERROR|JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES)."\n");$count++;}$out[$table]=[$count,hash_final($digest)];}return $out;
    }
    private static function inspect(\PDO $pdo):array {
        $tables=self::tables($pdo);$found=[];$allowed=[...array_keys(self::LEGACY),...self::STAFF];
        foreach($tables as $row){self::require(in_array($row['TABLE_NAME'],$allowed,true)&&$row['ENGINE']==='InnoDB'&&$row['TABLE_COLLATION']==='utf8mb4_bin');$found[]=$row['TABLE_NAME'];}
        foreach(array_keys(self::LEGACY) as $table)self::require(in_array($table,$found,true));
        $present=[];foreach(self::STAFF as $table)if(in_array($table,$found,true)){self::verify($pdo,$table);$present[]=$table;}
        self::require(!in_array('rp_staff_sessions',$present,true)||in_array('rp_staff_admins',$present,true));return $present;
    }
    /** DDL statements commit independently. Partial expansion is safely resumable. */
    public static function run(\PDO $pdo,bool $apply=false):array {
        self::require($pdo->getAttribute(\PDO::ATTR_DRIVER_NAME)==='mysql'&&!$pdo->inTransaction());$pdo->setAttribute(\PDO::ATTR_ERRMODE,\PDO::ERRMODE_EXCEPTION);
        $present=self::inspect($pdo);$created=0;$locked=false;$lock='rp-staff-v1-'.substr(hash('sha256',(string)$pdo->query('SELECT DATABASE()')->fetchColumn()),0,32);
        try {
            if($apply){
                $q=$pdo->prepare('SELECT GET_LOCK(?,0)');$q->execute([$lock]);self::require((int)$q->fetchColumn()===1);$locked=true;$present=self::inspect($pdo);$before=self::fingerprint($pdo);
                $statements=[];foreach(explode(';',file_get_contents(dirname(__DIR__).'/schema.sql')) as $sql)if(preg_match('/\ACREATE TABLE IF NOT EXISTS (rp_staff_admins|rp_staff_sessions)\s*\(/i',trim($sql),$match))$statements[$match[1]]=trim($sql);
                self::require(array_keys($statements)===self::STAFF);
                foreach($statements as $table=>$sql)if(!in_array($table,$present,true)){$pdo->exec($sql);$created++;self::verify($pdo,$table);}
                $present=self::inspect($pdo);self::require(self::fingerprint($pdo)===$before);
            }
            $staff=in_array('rp_staff_admins',$present,true)?(int)$pdo->query('SELECT COUNT(*) FROM rp_staff_admins')->fetchColumn():0;
            return ['ok'=>true,'ready'=>count($present)===2,'missingTables'=>2-count($present),'createdTables'=>$created,'legacyPreserved'=>true,'staffAccounts'=>$staff];
        }finally{if($locked){$q=$pdo->prepare('SELECT RELEASE_LOCK(?)');$q->execute([$lock]);}}
    }
}
