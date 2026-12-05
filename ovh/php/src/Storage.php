<?php
declare(strict_types=1);

namespace Reparapid\Ovh;

use InvalidArgumentException;
use JsonException;
use PDO;
use PDOStatement;
use RuntimeException;
use Throwable;

class StorageError extends RuntimeException {
    public function __construct(public readonly int $status, string $message) { parent::__construct($message); }
}
final class RevisionConflict extends StorageError {
    public function __construct() { parent::__construct(409, 'L’atelier a changé. Rechargez les données.'); }
}
final class StoreNotFound extends StorageError {
    public function __construct() { parent::__construct(404, 'Atelier introuvable.'); }
}
final class GuardRejected extends StorageError {
    public function __construct() { parent::__construct(403, 'Autorisation expirée. Rechargez la page.'); }
}

/** Persistence only: callers must validate domain rules before publishing a Store. */
final class Database {
    public const MAX_STORE_BYTES = 20 * 1024 * 1024;
    private int $savepoint = 0;

    public function __construct(private readonly PDO $connection) {
        if ($connection->getAttribute(PDO::ATTR_DRIVER_NAME) !== 'mysql' || PHP_INT_SIZE !== 8) {
            throw new InvalidArgumentException('PDO MySQL et PHP 64 bits sont requis.');
        }
        $connection->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
        $connection->setAttribute(PDO::ATTR_EMULATE_PREPARES, false);
        $connection->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
        $connection->exec('SET NAMES utf8mb4 COLLATE utf8mb4_bin');
        // No schema creation, production initialization or import on connection.
    }

    public function pdo(): PDO { return $this->connection; }

    /** Static server SQL only. Callers must bind values and explicitly scope by workshop_id. */
    public function query(string $sql, array $params = []): PDOStatement {
        $statement = $this->connection->prepare($sql);
        foreach ($params as $key => $value) {
            $type = match (true) {
                is_int($value) => PDO::PARAM_INT,
                is_bool($value) => PDO::PARAM_BOOL,
                $value === null => PDO::PARAM_NULL,
                is_string($value) => PDO::PARAM_STR,
                default => throw new InvalidArgumentException('Paramètre SQL invalide.'),
            };
            $statement->bindValue(is_int($key) ? $key + 1 : $key, $value, $type);
        }
        $statement->execute();
        return $statement;
    }

    public function transaction(callable $run): mixed {
        $nested = $this->connection->inTransaction();
        $savepoint = 'rp_tx_' . ++$this->savepoint;
        if ($nested) $this->connection->exec('SAVEPOINT ' . $savepoint);
        else $this->connection->beginTransaction();
        try {
            $result = $run($this);
            if ($nested) $this->connection->exec('RELEASE SAVEPOINT ' . $savepoint);
            else $this->connection->commit();
            return $result;
        } catch (Throwable $error) {
            if ($this->connection->inTransaction()) {
                if ($nested) {
                    $this->connection->exec('ROLLBACK TO SAVEPOINT ' . $savepoint);
                    $this->connection->exec('RELEASE SAVEPOINT ' . $savepoint);
                } else $this->connection->rollBack();
            }
            throw $error;
        }
    }

    public static function workshopId(mixed $value): string {
        if ($value === 'root') return 'root';
        if (!is_string($value) || preg_match('/\A[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\z/i', $value) !== 1) {
            throw new InvalidArgumentException('Identifiant d’atelier invalide.');
        }
        return strtolower($value);
    }

    public function readWorkshop(string $workshopId = 'root'): ?array {
        $row = $this->query('SELECT revision,data FROM rp_workshop WHERE workshop_id=?', [self::workshopId($workshopId)])->fetch();
        return $row === false ? null : $this->decodeWorkshop($row);
    }

    /**
     * Mutation receives (current Store, Database), and returns its validated Store.
     * An identical Store is an idempotent no-op. Otherwise revision advances once.
     * SQL side effects (accounts/outbox) in the callback share this transaction.
     * The optional guard receives (Database, Store) twice. Authorization guards
     * must lock the relevant account/session rows FOR UPDATE until this commit.
     */
    public function mutateWorkshop(string $workshopId, int $expectedRevision, callable $mutation, ?callable $guard = null): array {
        $wid = self::workshopId($workshopId);
        if ($expectedRevision < 0 || $expectedRevision >= 999_999_999) throw new RevisionConflict();
        return $this->transaction(function () use ($wid, $expectedRevision, $mutation, $guard): array {
            $row = $this->query('SELECT revision,data FROM rp_workshop WHERE workshop_id=? FOR UPDATE', [$wid])->fetch();
            if ($row === false) throw new StoreNotFound();
            $current = $this->decodeWorkshop($row);
            if ($current['revision'] !== $expectedRevision) throw new RevisionConflict();
            $this->guard($guard, $current);
            $next = $mutation($current, $this);
            if (!is_array($next)) throw new StorageError(400, 'Données d’atelier invalides.');
            $this->guard($guard, $next);
            if ($next === $current) return $current;
            $next['revision'] = $expectedRevision + 1;
            try { $json = json_encode($next, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRESERVE_ZERO_FRACTION); }
            catch (JsonException) { throw new StorageError(400, 'Données d’atelier invalides.'); }
            if (strlen($json) > self::MAX_STORE_BYTES) throw new StorageError(413, 'L’atelier dépasse 20 Mio.');
            $changed = $this->query('UPDATE rp_workshop SET revision=?,data=? WHERE workshop_id=? AND revision=?', [$next['revision'], $json, $wid, $expectedRevision])->rowCount();
            if ($changed !== 1) throw new RevisionConflict();
            return $next;
        });
    }

    /** Explicit PUT/store publication advances revision even when content is unchanged. */
    public function saveWorkshop(string $workshopId, int $expectedRevision, array $store, ?callable $guard = null): array {
        return $this->mutateWorkshop($workshopId, $expectedRevision, static function () use ($store, $expectedRevision): array {
            $store['revision'] = $expectedRevision + 1;
            return $store;
        }, $guard);
    }

    /** Persistent, per-workshop fixed window. Returns zero or Retry-After seconds. */
    public function limit(string $workshopId, string $key, int $max, int $windowMs, int $nowMs): int {
        $wid = self::workshopId($workshopId);
        if ($key === '' || strlen($key) > 1024 || $max < 1 || $max > 1_000_000_000 || $windowMs < 1 || $windowMs > 86_400_000 || $nowMs < 0 || $nowMs > 9_007_199_254_740_991 - $windowMs) {
            throw new InvalidArgumentException('Limitation de tentatives invalide.');
        }
        $hash = hash('sha256', $key);
        return $this->transaction(function () use ($wid, $hash, $max, $windowMs, $nowMs): int {
            $this->query('INSERT INTO rp_limits(workshop_id,key_hash,hits,expires_at) VALUES(?,?,1,?) ON DUPLICATE KEY UPDATE hits=IF(expires_at<=?,1,LEAST(hits+1,2147483647)),expires_at=IF(expires_at<=?,?,expires_at)', [$wid, $hash, $nowMs + $windowMs, $nowMs, $nowMs, $nowMs + $windowMs]);
            $row = $this->query('SELECT hits,expires_at FROM rp_limits WHERE workshop_id=? AND key_hash=?', [$wid, $hash])->fetch();
            $this->query('DELETE FROM rp_limits WHERE workshop_id=? AND expires_at<=? LIMIT 100', [$wid, $nowMs]);
            return (int) $row['hits'] > $max ? max(1, (int) ceil(((int) $row['expires_at'] - $nowMs) / 1000)) : 0;
        });
    }

    public function clearLimit(string $workshopId, string $key): void {
        $this->query('DELETE FROM rp_limits WHERE workshop_id=? AND key_hash=?', [self::workshopId($workshopId), hash('sha256', $key)]);
    }

    /** Two GLOBAL, crash-recoverable slots, matching the Node parent hash limiter. */
    public function withHashLease(string $workshopId, callable $work, int $nowMs): mixed {
        $wid = self::workshopId($workshopId);
        $bucket = 'root';
        if ($nowMs < 0 || $nowMs > 9_007_199_254_680_991) throw new InvalidArgumentException('Date de hachage invalide.');
        if ($this->connection->inTransaction()) throw new \LogicException('Le hachage doit précéder la transaction métier.');
        $owner = hash('sha256', random_bytes(32));
        $slot = $this->transaction(function () use ($wid, $bucket, $owner, $nowMs): int {
            if ($this->query('SELECT workshop_id FROM rp_workshop WHERE workshop_id=? FOR UPDATE', [$bucket])->fetch() === false) throw new StoreNotFound();
            if ($wid !== $bucket && $this->query('SELECT workshop_id FROM rp_workshop WHERE workshop_id=?', [$wid])->fetch() === false) throw new StoreNotFound();
            $busy = [];
            foreach ($this->query('SELECT slot,expires_at FROM rp_hash_leases WHERE workshop_id=? FOR UPDATE', [$bucket])->fetchAll() as $row) {
                if ((int) $row['expires_at'] > $nowMs) $busy[(int) $row['slot']] = true;
            }
            $slot = !isset($busy[1]) ? 1 : (!isset($busy[2]) ? 2 : 0);
            if ($slot === 0) throw new StorageError(429, 'Le service est occupé. Réessayez dans un instant.');
            $this->query('INSERT INTO rp_hash_leases(workshop_id,slot,token_hash,expires_at) VALUES(?,?,?,?) ON DUPLICATE KEY UPDATE token_hash=?,expires_at=?', [$bucket, $slot, $owner, $nowMs + 60000, $owner, $nowMs + 60000]);
            return $slot;
        });
        try { return $work(); }
        finally { $this->query('DELETE FROM rp_hash_leases WHERE workshop_id=? AND slot=? AND token_hash=?', [$bucket, $slot, $owner]); }
    }

    private function guard(?callable $guard, array $store): void {
        if ($guard !== null && $guard($this, $store) === false) throw new GuardRejected();
    }

    private function decodeWorkshop(array $row): array {
        try { $store = json_decode($row['data'], true, flags: JSON_THROW_ON_ERROR | JSON_BIGINT_AS_STRING); }
        catch (JsonException) { throw new StorageError(500, 'Données d’atelier incohérentes.'); }
        if (!is_array($store) || !isset($store['revision']) || !is_int($store['revision']) || $store['revision'] < 0 || $store['revision'] >= 1_000_000_000 || (string) $store['revision'] !== (string) $row['revision']) {
            throw new StorageError(500, 'Données d’atelier incohérentes.');
        }
        return $store;
    }
}
