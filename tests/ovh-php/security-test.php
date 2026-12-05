<?php
declare(strict_types=1);

namespace Reparapid\Ovh\Tests\Security;

use Reparapid\Ovh\Security;
use RuntimeException;
use Throwable;

require_once __DIR__ . '/../../ovh/php/src/Security.php';

function expect(bool $condition, string $message): void {
    if (!$condition) throw new RuntimeException($message);
}
function rejects(callable $action): void {
    try { $action(); } catch (\InvalidArgumentException) { return; }
    throw new RuntimeException('Invalid input was accepted');
}

$tests = [
    'opaque session tokens are unique, URL-safe and exactly 32 random bytes' => function (): void {
        $tokens = [];
        for ($i = 0; $i < 128; $i++) {
            $token = Security::token();
            expect(preg_match('/\A[A-Za-z0-9_-]{43}\z/', $token) === 1, 'Token format');
            expect(strlen(base64_decode(strtr($token, '-_', '+/'), true)) === 32, 'Token entropy bytes');
            $tokens[$token] = true;
        }
        expect(count($tokens) === 128, 'Duplicate token');
    },
    'hashes and string equality preserve exact bytes' => function (): void {
        expect(Security::digest('abc') === 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad', 'SHA256');
        expect(Security::equal('é', 'é'), 'Unicode equality');
        expect(!Security::equal('abc', 'abC') && !Security::equal('abc', 'ab'), 'Exact equality');
        expect(!Security::equal(null, '') && !Security::equal([], ''), 'Non-string equality');
    },
    'email normalization follows Unicode trim and lowercase without admitting malformed inputs' => function (): void {
        expect(Security::email("\u{FEFF} RÉMI@EXAMPLE.INVALID \u{00A0}") === 'rémi@example.invalid', 'Unicode normalization');
        foreach ([null, [], 12, 'a', 'a@@b.invalid', 'a b@example.invalid', str_repeat('a', 250) . '@b.invalid'] as $value) {
            expect(Security::email($value) === '', 'Invalid email');
        }
    },
    'password limits count code points rather than UTF8 bytes' => function (): void {
        Security::checkPassword(str_repeat('🎮', 15));
        Security::checkPassword(str_repeat('🎮', 128));
        foreach ([null, [], str_repeat('é', 14), str_repeat('🎮', 129), "\xC3\x28"] as $value) {
            rejects(fn () => Security::checkPassword($value));
        }
    },
    'existing Worker and Node scrypt fixtures authenticate without any password reset' => function (): void {
        $vectors = json_decode(file_get_contents(__DIR__ . '/security-vectors.json'), true, flags: JSON_THROW_ON_ERROR);
        foreach ($vectors as $vector) {
            expect(Security::verifyPassword($vector['password'], $vector['encoded']), 'Legacy profile rejected: ' . $vector['profile']);
            expect(!Security::verifyPassword($vector['password'] . 'x', $vector['encoded']), 'Wrong password accepted');
        }
    },
    'malformed and attacker-controlled cost parameters fail closed' => function (): void {
        $salt = str_repeat('0', 32); $hash = str_repeat('0', 128);
        foreach ([null, [], '', 'scrypt$1073741824$8$3$' . $salt . '$' . $hash,
            'scrypt$32768$8$99999$' . $salt . '$' . $hash,
            'scrypt$32768$8$3$' . str_repeat('A', 32) . '$' . $hash,
            'scrypt$32768$8$3$' . $salt . '$' . $hash . "\n",
            'scrypt$32768$8$3$' . $salt . '$' . substr($hash, 1)] as $encoded) {
            expect(!Security::verifyPassword('Fictitious password 2026', $encoded), 'Malformed hash accepted');
        }
        expect(!Security::verifyPassword([], 'irrelevant'), 'Non-string password');
        expect(!Security::verifyPassword(str_repeat('é', 129), 'irrelevant'), 'Unbounded password');
        expect(!Security::verifyPassword('Fictitious password 2026'), 'Unknown account authenticated');
    },
    'new PHP passwords retain the approved Worker scrypt format with fresh salts' => function (): void {
        $password = 'Compte fictif uniquement 🎮 2026';
        $first = Security::hashPassword($password); $second = Security::hashPassword($password);
        expect(preg_match('/\Ascrypt\$32768\$8\$3\$[0-9a-f]{32}\$[0-9a-f]{128}\z/', $first) === 1, 'New hash format');
        expect($first !== $second, 'Salt reused');
        expect(Security::verifyPassword($password, $first) && !Security::verifyPassword($password . 'x', $first), 'New hash verification');
        rejects(fn () => Security::hashPassword('short'));
    },
];
$failed = 0;
foreach ($tests as $name => $run) {
    try { $run(); echo "ok - $name\n"; }
    catch (Throwable $error) { $failed++; fwrite(STDERR, "not ok - $name: {$error->getMessage()}\n"); }
}
echo count($tests) . ' security tests; ' . $failed . " failures\n";
exit($failed ? 1 : 0);
