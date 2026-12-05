<?php
declare(strict_types=1);

namespace Reparapid\Ovh\Tests\Storage;

use PDO;
use Reparapid\Ovh\Database;
use Reparapid\Ovh\GuardRejected;
use Reparapid\Ovh\RevisionConflict;
use RuntimeException;
use Throwable;

require_once __DIR__ . '/../../ovh/php/src/Storage.php';

function expect(bool $condition, string $message): void {
    if (!$condition) throw new RuntimeException($message);
}
function rejects(callable $run, string $class): void {
    try { $run(); } catch (Throwable $error) {
        if ($error instanceof $class) return;
        throw $error;
    }
    throw new RuntimeException('Expected ' . $class);
}

// Only an empty, explicitly named LOCAL test schema may receive these fixtures.
// This suite never clears an existing schema or connects to an arbitrary host.
$dsn = getenv('OVH_MYSQL_TEST_DSN') ?: '';
if ($dsn === '') {
    fwrite(STDERR, "UNAVAILABLE: OVH_MYSQL_TEST_DSN must name a fresh local reparapid_test_* schema.\n");
    exit(77);
}
if (!preg_match('/\Amysql:host=(127\.0\.0\.1|localhost);(?:port=\d+;)?dbname=(reparapid_test_[a-z0-9_]+)(?:;charset=utf8mb4)?\z/', $dsn)) {
    throw new RuntimeException('Only a dedicated local test schema is allowed');
}
$pdo = new PDO($dsn, getenv('OVH_MYSQL_TEST_USER') ?: 'root', getenv('OVH_MYSQL_TEST_PASSWORD') ?: '', [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
$tables = (int) $pdo->query('SELECT COUNT(*) FROM information_schema.tables WHERE table_schema=DATABASE()')->fetchColumn();
if ($tables !== 0) throw new RuntimeException('Refusing to modify a non-empty schema; use a new disposable schema');
foreach (explode(';', file_get_contents(__DIR__ . '/../../ovh/php/schema.sql')) as $statement) {
    if (trim($statement) !== '') $pdo->exec($statement);
}
$db = new Database($pdo);
$other = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
$initial = ['revision' => 0, 'clients' => [], 'settings' => ['name' => 'Fictitious workshop']];
foreach (['root', $other] as $wid) {
    $db->query('INSERT INTO rp_workshop(workshop_id,revision,data) VALUES(?,0,?)', [$wid, json_encode($initial, JSON_THROW_ON_ERROR)]);
}
$tests = [
    'workshop identifiers are strict, normalized and never SQL identifiers' => function (): void {
        expect(Database::workshopId('root') === 'root', 'Root key');
        expect(Database::workshopId('AAAAAAAA-AAAA-4AAA-8AAA-AAAAAAAAAAAA') === 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'UUID normalization');
        foreach (['', '../root', "root' OR 1=1", 'tenant_other', "root\0", 'ROOT'] as $value) {
            rejects(fn () => Database::workshopId($value), \InvalidArgumentException::class);
        }
    },
    'optimistic store publication preserves an independent tenant and rejects stale writes' => function () use ($db, $other): void {
        $next = $db->mutateWorkshop('root', 0, function (array $store): array { $store['settings']['name'] = 'Changed fictitious workshop'; return $store; });
        expect($next['revision'] === 1, 'Revision increment');
        expect($db->readWorkshop('root') === $next, 'Persisted snapshot');
        expect($db->readWorkshop($other)['revision'] === 0, 'Other tenant changed');
        rejects(fn () => $db->saveWorkshop('root', 0, $next), RevisionConflict::class);
        expect($db->readWorkshop('root') === $next, 'Stale write changed state');
        expect($db->readWorkshop('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb') === null, 'Read initialized an absent tenant');
    },
    'a rejected authorization guard rolls back store and SQL effects in one transaction' => function () use ($db): void {
        $before = $db->readWorkshop('root'); $checks = 0;
        rejects(function () use ($db, $before, &$checks): void {
            $db->mutateWorkshop('root', $before['revision'], function (array $store, Database $database): array {
                $database->query('INSERT INTO rp_notification_settings(workshop_id,enabled) VALUES(?,?)', ['root', 0]);
                $store['settings']['name'] = 'Must roll back'; return $store;
            }, function () use (&$checks): bool { return ++$checks < 2; });
        }, GuardRejected::class);
        expect($checks === 2, 'Authorization was not rechecked before publication');
        expect($db->readWorkshop('root') === $before, 'Rejected store publication persisted');
        expect((int) $db->query('SELECT COUNT(*) FROM rp_notification_settings WHERE workshop_id=?', ['root'])->fetchColumn() === 0, 'SQL side effect escaped rollback');
    },
    'exceptions and nested transaction savepoints preserve the outer transaction' => function () use ($db): void {
        $db->transaction(function (Database $database): void {
            $database->query('INSERT INTO rp_notification_settings(workshop_id,enabled) VALUES(?,?)', ['root', 0]);
            rejects(function () use ($database): void {
                $database->transaction(function (Database $nested): void {
                    $nested->query('UPDATE rp_notification_settings SET enabled=1 WHERE workshop_id=?', ['root']);
                    throw new RuntimeException('Synthetic failure');
                });
            }, RuntimeException::class);
            expect((int) $database->query('SELECT enabled FROM rp_notification_settings WHERE workshop_id=?', ['root'])->fetchColumn() === 0, 'Nested failure escaped savepoint');
        });
        expect((int) $db->query('SELECT enabled FROM rp_notification_settings WHERE workshop_id=?', ['root'])->fetchColumn() === 0, 'Outer transaction did not commit');
    },
    'idempotent mutations keep revision while explicit saves advance it' => function () use ($db): void {
        $before = $db->readWorkshop('root');
        $same = $db->mutateWorkshop('root', $before['revision'], fn (array $store): array => $store);
        expect($same === $before, 'Idempotent revision changed');
        $saved = $db->saveWorkshop('root', $before['revision'], $before);
        expect($saved['revision'] === $before['revision'] + 1, 'Explicit save did not advance revision');
    },
    'size limits reject a large store without truncation or partial commit' => function () use ($db): void {
        $original = $db->readWorkshop('root');
        $large = $original; $large['sized'] = str_repeat('a', 17 * 1024 * 1024);
        $saved = $db->saveWorkshop('root', $original['revision'], $large);
        expect(strlen($db->readWorkshop('root')['sized']) === 17 * 1024 * 1024, 'Valid large snapshot was truncated');
        $db->saveWorkshop('root', $saved['revision'], $original);
        $before = $db->readWorkshop('root');
        rejects(fn () => $db->mutateWorkshop('root', $before['revision'], function (array $store): array { $store['oversized'] = str_repeat('x', 20 * 1024 * 1024); return $store; }), \Reparapid\Ovh\StorageError::class);
        expect($db->readWorkshop('root') === $before, 'Oversized publication changed state');
    },
    'persistent rate limits isolate tenants, reset at expiration and retain key privacy' => function () use ($db, $other): void {
        $key = 'synthetic-limit'; $at = 1_800_000_000_000;
        expect($db->limit('root', $key, 1, 1500, $at) === 0, 'First hit rejected');
        expect($db->limit('root', $key, 1, 1500, $at + 1) === 2, 'Second hit not limited');
        expect($db->limit($other, $key, 1, 1500, $at + 1) === 0, 'Other tenant limit shared');
        expect($db->limit('root', $key, 1, 1500, $at + 1500) === 0, 'Expired limit did not reset');
        $row = $db->query('SELECT key_hash FROM rp_limits WHERE workshop_id=?', ['root'])->fetch();
        expect($row['key_hash'] === hash('sha256', $key), 'Limit key not digested');
        $db->clearLimit('root', $key);
        expect($db->limit('root', $key, 1, 1500, $at + 1501) === 0, 'Limit not cleared');
    },
    'foreign keys prevent crossing client sessions and token identities across workshops' => function () use ($db, $other): void {
        foreach (['root', $other] as $wid) {
            $db->query('INSERT INTO rp_client_accounts(workshop_id,client_id,email,password_hash,enabled,created_at,updated_at) VALUES(?,?,?,?,1,1,1)', [$wid, 'same-client', 'synthetic@example.invalid', 'synthetic-not-a-password']);
        }
        $db->query('INSERT INTO rp_client_accounts(workshop_id,client_id,email,password_hash,enabled,created_at,updated_at) VALUES(?,?,?,?,1,1,1)', [$other, 'other-only', 'other@example.invalid', 'synthetic-not-a-password']);
        $sql = 'INSERT INTO rp_client_sessions(token_hash,workshop_id,client_id,csrf,expires_at,seen_at) VALUES(?,?,?,?,?,?)';
        $hash = str_repeat('a', 64); $csrf = str_repeat('b', 43);
        $db->query($sql, [$hash, 'root', 'same-client', $csrf, 1000, 1]);
        rejects(fn () => $db->query($sql, [$hash, $other, 'same-client', $csrf, 1000, 1]), \PDOException::class);
        rejects(fn () => $db->query($sql, [str_repeat('c', 64), 'root', 'other-only', $csrf, 1000, 1]), \PDOException::class);
        expect((int) $db->query('SELECT COUNT(*) FROM rp_client_sessions')->fetchColumn() === 1, 'Invalid session escaped constraints');
    },
    'overlapping connections cannot publish from the same workshop revision' => function () use ($db, $dsn): void {
        $pdo2 = new PDO($dsn, getenv('OVH_MYSQL_TEST_USER') ?: 'root', getenv('OVH_MYSQL_TEST_PASSWORD') ?: '', [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
        $second = new Database($pdo2);
        $second->query('SET SESSION innodb_lock_wait_timeout=1');
        $before = $db->readWorkshop('root');
        $db->transaction(function () use ($db, $second, $before): void {
            $db->mutateWorkshop('root', $before['revision'], function (array $store): array { $store['settings']['name'] = 'First concurrent writer'; return $store; });
            try {
                $second->saveWorkshop('root', $before['revision'], $before);
                throw new RuntimeException('Concurrent writer bypassed row lock');
            } catch (\PDOException $error) {
                expect(($error->errorInfo[1] ?? null) === 1205, 'Unexpected concurrent failure');
            }
        });
        rejects(fn () => $second->saveWorkshop('root', $before['revision'], $before), RevisionConflict::class);
        $after = $db->readWorkshop('root');
        expect($after['revision'] === $before['revision'] + 1 && $after['settings']['name'] === 'First concurrent writer', 'Lost concurrent update');
    },
    'two global hash leases bound concurrent work across connections and workshops' => function () use ($db, $dsn, $other): void {
        $second = new Database(new PDO($dsn, getenv('OVH_MYSQL_TEST_USER') ?: 'root', getenv('OVH_MYSQL_TEST_PASSWORD') ?: ''));
        $at = 1_800_000_100_000;
        $value = $db->withHashLease('root', function () use ($db, $second, $other, $at): string {
            return $second->withHashLease('root', function () use ($db, $other, $at): string {
                try { $db->withHashLease('root', fn () => null, $at); throw new RuntimeException('Third hash acquired a lease'); }
                catch (\Reparapid\Ovh\StorageError $error) { expect($error->status === 429, 'Wrong hash capacity refusal'); }
                try { $db->withHashLease($other, fn () => null, $at); throw new RuntimeException('Another workshop bypassed the global hash cap'); }
                catch (\Reparapid\Ovh\StorageError $error) { expect($error->status === 429, 'Wrong cross-workshop hash capacity refusal'); }
                return 'bounded';
            }, $at);
        }, $at);
        expect($value === 'bounded', 'Hash callback result lost');
        expect($db->withHashLease($other, fn () => 'released', $at) === 'released', 'Other workshop cannot acquire a released slot');
        expect((int) $db->query('SELECT COUNT(*) FROM rp_hash_leases')->fetchColumn() === 0, 'Leases not released');
        rejects(fn () => $db->withHashLease('root', fn () => throw new RuntimeException('Synthetic hash failure'), $at), RuntimeException::class);
        expect($db->withHashLease('root', fn () => 'released', $at) === 'released', 'Failure leaked a hash lease');
    },
    'expired hash leases are recoverable and a release cannot remove a new owner' => function () use ($db): void {
        $at = 1_800_000_200_000;
        foreach ([1, 2] as $slot) $db->query('INSERT INTO rp_hash_leases(workshop_id,slot,token_hash,expires_at) VALUES(?,?,?,?)', ['root', $slot, str_repeat('d', 64), $at]);
        $replacement = str_repeat('e', 64);
        $db->withHashLease('root', function () use ($db, $replacement, $at): void {
            // A lease reclaimed after expiry must survive the old worker's finally block.
            $db->query('UPDATE rp_hash_leases SET token_hash=?,expires_at=? WHERE workshop_id=? AND slot=1', [$replacement, $at + 120000, 'root']);
        }, $at);
        $row = $db->query('SELECT token_hash FROM rp_hash_leases WHERE workshop_id=? AND slot=1', ['root'])->fetch();
        expect($row['token_hash'] === $replacement, 'Old release removed a new lease owner');
    },
];
$failed = 0;
foreach ($tests as $name => $run) {
    try { $run(); echo "ok - $name\n"; }
    catch (Throwable $error) { $failed++; fwrite(STDERR, "not ok - $name: {$error->getMessage()}\n"); }
}
echo count($tests) . ' storage integration tests; ' . $failed . " failures\n";
exit($failed ? 1 : 0);
