<?php
declare(strict_types=1);

namespace Reparapid\Ovh;

use InvalidArgumentException;
use RuntimeException;

/** Native cryptography compatible with the existing Worker and Node accounts. */
final class Security {
    private const PREFIX = 'scrypt$32768$8$3$';
    private const HASH_PATTERN = '/\Ascrypt\$(32768\$8\$3|131072\$8\$1)\$([0-9a-f]{32})\$([0-9a-f]{128})\z/';
    private const PROFILES = [
        // libsodium pickparams maps these bounded budgets to N/r/p exactly.
        '32768$8$3' => [3_145_728, 33_554_432],
        '131072$8$1' => [4_194_304, 134_217_728],
    ];

    public static function token(): string {
        return rtrim(strtr(base64_encode(random_bytes(32)), '+/', '-_'), '=');
    }

    public static function digest(string $value): string {
        return hash('sha256', $value);
    }

    public static function equal(mixed $left, mixed $right): bool {
        return is_string($left) && is_string($right) && hash_equals($left, $right);
    }

    public static function email(mixed $value): string {
        if (!is_string($value) || preg_match('//u', $value) !== 1) return '';
        if (!function_exists('mb_strtolower')) throw new RuntimeException('Extension mbstring requise.');
        // Match ECMAScript String.trim rather than PHP's narrower ASCII trim.
        $space = '[\x{0009}-\x{000D}\x{0020}\x{00A0}\x{1680}\x{2000}-\x{200A}\x{2028}\x{2029}\x{202F}\x{205F}\x{3000}\x{FEFF}]';
        $result = mb_strtolower(preg_replace('/\A' . $space . '+|' . $space . '+\z/u', '', $value), 'UTF-8');
        $utf16Length = strlen(mb_convert_encoding($result, 'UTF-16LE', 'UTF-8')) / 2;
        return $utf16Length <= 254 && preg_match('/\A[^\s@]+@[^\s@]+\.[^\s@]+\z/u', $result) === 1 ? $result : '';
    }

    /** Client accounts; the shop's own accounts keep the default of 15. */
    public const CLIENT_PASSWORD_MIN = 12;

    public static function checkPassword(#[\SensitiveParameter] mixed $value, int $minimum = 15): void {
        $length = self::passwordLength($value);
        if ($length < $minimum || $length > 128) {
            throw new InvalidArgumentException($minimum === 15 ? 'Choisissez une phrase de passe de 15 à 128 caractères.' : 'Choisissez un mot de passe de ' . $minimum . ' à 128 caractères.');
        }
    }

    public static function hashPassword(#[\SensitiveParameter] mixed $value, int $minimum = 15): string {
        self::checkPassword($value, $minimum);
        // Existing implementations pass this 32-byte ASCII string to scrypt.
        // Decoding it as 16 binary bytes would invalidate migrated passwords.
        $salt = bin2hex(random_bytes(16));
        $derived = self::derive($value, $salt, self::PROFILES['32768$8$3']);
        $encoded = self::PREFIX . $salt . '$' . bin2hex($derived);
        sodium_memzero($derived);
        return $encoded;
    }

    public static function verifyPassword(#[\SensitiveParameter] mixed $value, #[\SensitiveParameter] mixed $encoded = null): bool {
        if (self::passwordLength($value) < 1) return false;
        $unknown = $encoded === null;
        if ($unknown) $encoded = self::PREFIX . str_repeat('0', 32) . '$' . str_repeat('0', 128);
        if (!is_string($encoded) || preg_match(self::HASH_PATTERN, $encoded, $parts) !== 1) return false;
        $derived = self::derive($value, $parts[2], self::PROFILES[$parts[1]]);
        $valid = hash_equals($parts[3], bin2hex($derived));
        sodium_memzero($derived);
        return !$unknown && $valid;
    }

    public static function isSupportedHash(mixed $value): bool {
        return is_string($value) && preg_match(self::HASH_PATTERN, $value) === 1;
    }

    private static function passwordLength(mixed $value): int {
        if (!is_string($value) || strlen($value) > 512 || preg_match('//u', $value) !== 1) return -1;
        $length = preg_match_all('/./us', $value);
        return $length !== false && $length <= 128 ? $length : -1;
    }

    private static function derive(#[\SensitiveParameter] string $value, string $salt, array $profile): string {
        if (PHP_INT_SIZE !== 8 || !function_exists('sodium_crypto_pwhash_scryptsalsa208sha256') || SODIUM_CRYPTO_PWHASH_SCRYPTSALSA208SHA256_SALTBYTES !== 32) {
            throw new RuntimeException('PHP 64 bits et Sodium scrypt sont requis.');
        }
        return sodium_crypto_pwhash_scryptsalsa208sha256(64, $value, $salt, $profile[0], $profile[1]);
    }
}
