import {test} from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {request as httpRequest} from 'node:http';
import {mkdtemp, mkdir, readFile, writeFile, symlink, rm, lstat, realpath} from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {byteRange, publicAsset} from '../server/public-assets.mjs';
import {verifyPublicAssets} from '../scripts/verify-public-assets.mjs';
import {createApplication} from '../server/application.mjs';
import worker from '../cloudflare/worker.mjs';
import {build} from 'vite';
import {loadGuideRenderer, loadLegacyRenderer, loadServiceRenderer} from '../scripts/generate-repair-guides.mjs';

const publicFiles = [
  ['index.html', 'text/html; charset=utf-8'],
  ['llms.txt', 'text/plain; charset=utf-8'],
  ['reparapid-logo-original.webp', 'image/webp'],
  ['maxxi-games-logo-original.png', 'image/png'],
  ['maxxi-games-devanture.jpg', 'image/jpeg'],
  ['maxxi-games-atelier.jpg', 'image/jpeg'],
  ['maxxi-games-devanture-large.jpg', 'image/jpeg'],
  ['maxxi-video-ps5-hdmi.jpg', 'image/jpeg'],
  ['maxxi-video-dualsense-hall.jpg', 'image/jpeg'],
  ['maxxi-video-switch-150.jpg', 'image/jpeg'],
  ['maxxi-video-ps5-nettoyage.jpg', 'image/jpeg'],
  ['favicon-reparapid.png', 'image/png'],
  ['favicon.png', 'image/png'],
  ['favicon.ico', 'image/png'],
  ['apple-touch-icon.png', 'image/png'],
  ['logo-clinique-retro.svg', 'image/svg+xml'],
  ['reparapid-comment-ca-marche.mp4', 'video/mp4'],
  ['console-hs.webp', 'image/webp'],
  ['console-seconde-vie.webp', 'image/webp'],
  ['don-1-vider.webp', 'image/webp'],
  ['don-2-deposer.webp', 'image/webp'],
  ['don-3-suite.webp', 'image/webp'],
  ['console-seconde-vie.mp4', 'video/mp4'],
  ['reparapid-comment-ca-marche.webp', 'image/webp'],
  ['reparapid-comment-ca-marche.vtt', 'text/vtt; charset=utf-8'],
  // Vraies photos des consoles, en deux tailles.
  ...[
    'ps5', 'ps5-digital', 'ps5-slim', 'ps5-pro', 'ps4', 'ps4-slim', 'ps4-pro', 'ps3', 'ps2', 'ps1', 'psp', 'vita', 'switch', 'switch-2', 'switch-oled',
    'switch-lite', 'switch-lite-jaune', 'switch-lite-corail', 'switch-lite-bleu', 'xbox-series', 'xbox-series-x', 'xbox-series-s', 'xbox-one',
    'xbox-one-s', 'xbox-one-x', 'xbox-360', 'xbox-360-s', 'wii-u', 'wii', 'gamecube', 'n64', 'snes', 'nes', '2ds', '2ds-xl', '3ds', '3ds-xl', 'ds',
    'ds-original', 'dsi', 'gameboy', 'gameboy-pocket', 'gameboy-color', 'advance', 'advance-sp', 'megadrive', 'dreamcast', 'gamegear', 'saturn',
    'steam-deck', 'other',
  ].flatMap(name => [[`console-${name}.webp`, 'image/webp'], [`console-${name}-320.webp`, 'image/webp']]),
  ['fonts/oxanium.ttf', 'font/ttf'],
  ['fonts/oxanium-OFL.txt', 'text/plain; charset=utf-8'],
  ['assets/index-Abcd1234.js', 'text/javascript; charset=utf-8'],
  ['assets/index-Abcd1234.css', 'text/css; charset=utf-8'],
];
const privateFiles = [
  '.env', '.env.production', 'clients.json', 'workshop.sqlite', 'workshop.db',
  'export.sql', 'backup.html', 'index.html.bak', 'internal.js', 'internal.css',
  'assets/index-Abcd1234.js.map', 'assets/clients.json', 'fonts/notes.txt', 'unlisted-photo.jpg',
  'llms-full.txt', 'llms.txt.bak', 'private/llms.txt',
];
const aliases = [
  '/%69ndex.html', '/%2findex.html', '/%252findex.html', '/index.html%00',
  '/fonts%2foxanium.ttf', '/fonts%5coxanium.ttf', '/%2e/index.html',
  '/%252e/index.html', '/assets/../index.html', '/./index.html',
  '/assets/./index-Abcd1234.js', '/fonts\\oxanium.ttf', '//index.html',
  '/%6clms.txt', '/llms.txt/', '//llms.txt',
];
const malformed = ['/%', '/%GG', '/%FF', '/%E0%A4', '/fonts/%C0%AFoxanium.ttf'];

async function directory(t) {
  const root = await mkdtemp(path.join(os.tmpdir(), 'reparapid-public-assets-'));
  t.after(() => rm(root, {recursive: true, force: true}));
  return root;
}

async function populate(root, files = publicFiles.map(([filename]) => filename)) {
  for (const filename of files) {
    await mkdir(path.dirname(path.join(root, filename)), {recursive: true});
    await writeFile(path.join(root, filename), `SYNTHETIC_ASSET:${filename}`);
  }
}

test('public allowlist accepts the actual interface files, hashed bundles and root document', () => {
  for (const [filename, contentType] of publicFiles) {
    for (const target of ['/' + filename, `https://assets.example/${filename}?v=1`]) {
      assert.deepEqual(publicAsset(target), {pathname: '/' + filename, filename, contentType});
    }
  }
  assert.deepEqual(publicAsset('/?v=1'), publicAsset('/index.html'));
  assert.ok(publicAsset('/assets/lazy-chunk-_-aB1234.js'), 'Vite URL-safe hashes are supported');
});

test('stable favicon is a square 192px PNG and every public document declares that exact asset', async () => {
  const icon = await readFile(new URL('../public/favicon.png', import.meta.url));
  assert.deepEqual(icon.subarray(0, 8), Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  assert.equal(icon.readUInt32BE(16), 192);
  assert.equal(icon.readUInt32BE(20), 192);
  const [guides, legacy, services] = await Promise.all([loadGuideRenderer(), loadLegacyRenderer(), loadServiceRenderer()]);
  const documents = [
    await readFile(new URL('../index.html', import.meta.url), 'utf8'),
    guides.renderGuideDocument({slug: 'ps5-bruit-ventilateur-nettoyage', stylesheets: []}),
    guides.renderGuideDocument({stylesheets: []}),
    legacy.renderLegacyDocument({pathname: '/a-propos/', stylesheets: []}),
    services.renderServiceDocument({pathname: '/consoles/sony/ps5/', stylesheets: []}),
  ];
  for (const html of documents) {
    const icons = html.match(/<link\b[^>]*rel="(?:shortcut )?icon"[^>]*>/g) ?? [];
    assert.equal(icons.length, 1);
    assert.match(icons[0], /href="\/favicon\.png"/);
    assert.match(icons[0], /type="image\/png"/);
    assert.match(icons[0], /sizes="192x192"/);
    assert.doesNotMatch(icons[0], /wordpress|wp-content|wp-includes/i);
    assert.match(html, /<link rel="apple-touch-icon" sizes="192x192" href="\/apple-touch-icon\.png"\/>/);
  }
});

test('public allowlist refuses private files, extra browser assets and ambiguous path aliases', () => {
  for (const target of [...privateFiles.map(filename => '/' + filename), ...aliases,
    '/assets/app.js', '/assets/app-short.js', '/assets/index-Abcd1234.js/extra',
    '/assets/sub/index-Abcd1234.js', '/favicon.svg', '/other.svg', '/index.html/',
    '/INDEX.HTML', '/fonts/oxanium.ttf/', '/assets/index-Abcd1234.css.bak']) {
    assert.equal(publicAsset(target), null, target);
    assert.equal(publicAsset('https://assets.example' + target), null, target);
  }
});

test('malformed path decoding stays distinguishable from an ordinary missing file', () => {
  for (const target of malformed) assert.throws(() => publicAsset(target), URIError, target);
});

test('build guard accepts only regular files used by the interface', async t => {
  const root = await directory(t);
  await populate(root);
  assert.deepEqual((await verifyPublicAssets(root)).sort(), publicFiles.map(([filename]) => filename).sort());
});

test('source guard accepts fixed brand assets and refuses copied HTML or bundle lookalikes', async t => {
  const root = await directory(t);
  const fixedFiles = publicFiles.map(([filename]) => filename).filter(filename => !['index.html', 'llms.txt'].includes(filename) && !filename.startsWith('assets/'));
  await populate(root, fixedFiles);
  assert.deepEqual((await verifyPublicAssets(root, {source: true})).sort(), fixedFiles.sort());
  await populate(root, ['index.html']);
  await assert.rejects(verifyPublicAssets(root, {source: true}), /non autorisé/);
  await rm(path.join(root, 'index.html'));
  await populate(root, ['llms.txt']);
  await assert.rejects(verifyPublicAssets(root, {source: true}), /non autorisé/);
  await rm(path.join(root, 'llms.txt'));
  await populate(root, ['assets/backup-Abcd1234.js']);
  await assert.rejects(verifyPublicAssets(root, {source: true}), /non autorisé/);
});

test('source guard stops private symlinks before Vite dereferences them into regular public bundles', async t => {
  const root = await directory(t), source = path.join(root, 'public');
  await mkdir(path.join(source, 'assets'), {recursive: true});
  await writeFile(path.join(root, 'index.html'), '<!doctype html><title>Synthetic only</title>');
  await writeFile(path.join(root, 'private.json'), 'SYNTHETIC_PRIVATE_CONTENT');
  await symlink(path.join(root, 'private.json'), path.join(source, 'assets', 'backup-Abcd1234.js'));
  // Reproduce the actual copy boundary on a disposable fixture. A post-build
  // check alone loses provenance, so the source check must run before Vite.
  await build({root: await realpath(root), configFile: false, logLevel: 'silent'});
  assert.equal((await lstat(path.join(root, 'dist', 'assets', 'backup-Abcd1234.js'))).isSymbolicLink(), false);
  assert.ok((await verifyPublicAssets(path.join(root, 'dist'))).includes('assets/backup-Abcd1234.js'));
  await assert.rejects(verifyPublicAssets(source, {source: true}), /non autorisé/);
  await rm(path.join(source, 'assets'), {recursive: true});
  await symlink(path.join(root, 'private.json'), path.join(source, 'favicon-reparapid.png'));
  await assert.rejects(verifyPublicAssets(source, {source: true}), /Lien symbolique/);
});

test('build guard refuses accidental exports, databases, environment files, source maps and HTML backups', async t => {
  for (const filename of [...privateFiles, 'index.html?backup', 'index.html#backup']) {
    await t.test(filename, async child => {
      const root = await directory(child);
      await populate(root, ['index.html', filename]);
      await assert.rejects(verifyPublicAssets(root), /non autorisé/);
    });
  }
});

test('build guard refuses unknown and nested folders, even when empty', async t => {
  for (const folder of ['.backups', 'data', 'assets/nested']) {
    const root = await directory(t);
    await populate(root, ['index.html']);
    await mkdir(path.join(root, folder), {recursive: true});
    await assert.rejects(verifyPublicAssets(root), /Dossier public non autorisé/);
  }
});

test('build guard refuses file, directory and root symlinks without following their contents', async t => {
  const outside = await directory(t);
  await populate(outside, ['index.html']);
  const fileRoot = await directory(t);
  await symlink(path.join(outside, 'index.html'), path.join(fileRoot, 'index.html'));
  await assert.rejects(verifyPublicAssets(fileRoot), /Lien symbolique interdit/);
  const directoryRoot = await directory(t);
  await populate(directoryRoot, ['index.html']);
  await symlink(outside, path.join(directoryRoot, 'fonts'));
  await assert.rejects(verifyPublicAssets(directoryRoot), /Lien symbolique interdit/);
  const rootParent = await directory(t), rootLink = path.join(rootParent, 'dist');
  await symlink(outside, rootLink);
  await assert.rejects(verifyPublicAssets(rootLink), /sans lien symbolique/);
});

test('build guard refuses missing HTML or a directory posing as an allowed file', async t => {
  const empty = await directory(t);
  await assert.rejects(verifyPublicAssets(empty), /contenir index.html/);
  const root = await directory(t);
  await mkdir(path.join(root, 'index.html'));
  await assert.rejects(verifyPublicAssets(root), /Dossier public non autorisé/);
});

async function staticFixture(t, platform) {
  if (platform === 'worker') {
    const calls = [], assets = new Map([...publicFiles.map(([filename]) => ['/' + filename, `SYNTHETIC_ASSET:${filename}`]),
      ...privateFiles.map(filename => ['/' + filename, 'SYNTHETIC_PRIVATE_CONTENT'])]);
    const env = {ASSETS: {fetch: async request => {
      calls.push(request.url);
      const pathname = new URL(request.url).pathname, target = pathname === '/' ? '/index.html' : pathname;
      return new Response(assets.get(target), {headers: {'Content-Type': publicFiles.find(([filename]) => '/' + filename === target)?.[1] ?? 'text/plain'}});
    }}};
    return {calls, request: (route, method = 'GET') => worker.fetch(new Request('https://assets.example' + route, {method}), env)};
  }
  const root = await directory(t);
  await populate(root, [...publicFiles.map(([filename]) => filename), ...privateFiles]);
  const app = createApplication({databasePath: ':memory:', origin: 'http://127.0.0.1', distPath: root, notificationPollingMs: 0});
  app.server.listen(0, '127.0.0.1'); await once(app.server, 'listening');
  t.after(() => new Promise(resolve => {app.server.closeAllConnections(); app.server.close(resolve);}));
  // Native HTTP preserves raw targets that fetch/URL would otherwise normalize.
  const request = (route, method = 'GET') => new Promise((resolve, reject) => {
    const req = httpRequest({hostname: '127.0.0.1', port: app.server.address().port, path: route, method}, res => {
      const chunks = [];
      res.on('data', chunk => chunks.push(chunk));
      res.on('end', () => resolve(new Response(method === 'HEAD' ? null : Buffer.concat(chunks), {status: res.statusCode, headers: res.headers})));
    });
    req.on('error', reject); req.end();
  });
  return {root, request, port: app.server.address().port};
}

for (const platform of ['node', 'worker']) {
  test(`${platform}: declared photos, logos, font, license, document and bundles stay available in GET and HEAD`, async t => {
    const f = await staticFixture(t, platform);
    for (const [filename, contentType] of [...publicFiles, ['', 'text/html; charset=utf-8']]) {
      for (const method of ['GET', 'HEAD']) {
        const response = await f.request('/' + filename, method);
        assert.equal(response.status, 200, filename);
        assert.equal(response.headers.get('Content-Type'), contentType, filename);
        assert.equal(response.headers.get('X-Content-Type-Options'), 'nosniff');
        assert.equal(await response.text(), method === 'HEAD' ? '' : `SYNTHETIC_ASSET:${filename || 'index.html'}`);
      }
    }
  });

  test(`${platform}: private files and encoded aliases are denied before public asset access`, async t => {
    const f = await staticFixture(t, platform);
    // WHATWG Request normalizes literal dot/backslash segments before Worker
    // receives them. Node still sees the original target and must reject it.
    const targets = [...privateFiles.map(filename => '/' + filename), ...aliases.filter(target => platform === 'node' || !target.includes('\\') && !target.includes('/./') && !target.includes('/../') && !target.includes('%2e/'))];
    for (const route of targets) for (const method of ['GET', 'HEAD']) {
      const response = await f.request(route, method);
      assert.equal(response.status, 404, `${method} ${route}`);
      assert.equal(response.headers.get('Cache-Control'), 'no-store');
      assert.ok(!(await response.text()).includes('SYNTHETIC_PRIVATE_CONTENT'));
    }
    if (f.calls) assert.equal(f.calls.length, 0, 'unlisted paths must never reach the ASSETS provider');
    for (const route of malformed) assert.equal((await f.request(route)).status, 400, route);
    if (f.calls) assert.equal(f.calls.length, 0);
    assert.equal((await f.request('/index.html', 'POST')).status, 405);
    if (f.calls) assert.equal(f.calls.length, 0);
  });
}

test('byte ranges follow RFC 9110 for a single range and ignore what they cannot honour', () => {
  assert.equal(byteRange(undefined, 100), null);
  assert.deepEqual(byteRange('bytes=0-1', 100), [0, 1]);
  assert.deepEqual(byteRange('bytes=10-', 100), [10, 99]);
  assert.deepEqual(byteRange('bytes=90-500', 100), [90, 99]);
  assert.deepEqual(byteRange('bytes=-30', 100), [70, 99]);
  assert.deepEqual(byteRange('bytes=-500', 100), [0, 99]);
  assert.equal(byteRange('bytes=100-', 100), false);
  assert.equal(byteRange('bytes=-0', 100), false);
  for (const ignored of ['bytes=5-2', 'bytes=0-1,5-6', 'items=0-1', 'bytes=-', 'bytes=a-b', 'bytes=1234567890123456-']) assert.equal(byteRange(ignored, 100), null, ignored);
});

test('node: the homepage video answers partial requests so that Safari can play it', async t => {
  const f = await staticFixture(t, 'node'), filename = 'reparapid-comment-ca-marche.mp4', body = `SYNTHETIC_ASSET:${filename}`;
  const ask = (range, method = 'GET') => new Promise((resolve, reject) => {
    const req = httpRequest({hostname: '127.0.0.1', port: f.port, path: '/' + filename, method, headers: range ? {Range: range} : {}}, res => {
      const chunks = []; res.on('data', chunk => chunks.push(chunk)); res.on('end', () => resolve({status: res.statusCode, headers: res.headers, text: Buffer.concat(chunks).toString()}));
    });
    req.on('error', reject); req.end();
  });
  const full = await ask(null);
  assert.equal(full.status, 200); assert.equal(full.headers['accept-ranges'], 'bytes'); assert.equal(full.text, body);
  const first = await ask('bytes=0-1');
  assert.equal(first.status, 206); assert.equal(first.text, 'SY'); assert.equal(first.headers['content-range'], `bytes 0-1/${body.length}`);
  assert.equal(first.headers['content-type'], 'video/mp4'); assert.equal(first.headers['content-length'], '2'); assert.equal(first.headers['x-content-type-options'], 'nosniff');
  const tail = await ask('bytes=-4');
  assert.equal(tail.status, 206); assert.equal(tail.text, body.slice(-4));
  const head = await ask('bytes=2-5', 'HEAD');
  assert.equal(head.status, 206); assert.equal(head.text, ''); assert.equal(head.headers['content-length'], '4');
  const beyond = await ask(`bytes=${body.length}-`);
  assert.equal(beyond.status, 416); assert.equal(beyond.headers['content-range'], `bytes */${body.length}`); assert.equal(beyond.text, '');
  assert.equal((await ask('bytes=0-1,4-5')).status, 200, 'multiple ranges fall back to the complete file');
  const picture = await new Promise((resolve, reject) => { const req = httpRequest({hostname: '127.0.0.1', port: f.port, path: '/reparapid-comment-ca-marche.webp', headers: {Range: 'bytes=0-1'}}, res => { res.resume(); res.on('end', () => resolve(res)); }); req.on('error', reject); req.end(); });
  assert.equal(picture.statusCode, 200, 'only the video negotiates ranges'); assert.equal(picture.headers['accept-ranges'], undefined);
});

test('Node realpath containment refuses an allowed filename symlinked outside dist', async t => {
  const f = await staticFixture(t, 'node'), outside = await directory(t);
  await populate(outside, ['private.txt']);
  const filename = path.join(f.root, 'assets', 'index-Abcd1234.js');
  await rm(filename); await symlink(path.join(outside, 'private.txt'), filename);
  for (const method of ['GET', 'HEAD']) {
    const response = await f.request('/assets/index-Abcd1234.js', method);
    assert.equal(response.status, 404);
    assert.ok(!(await response.text()).includes('SYNTHETIC_ASSET:private.txt'));
  }
});

test('Node refuses allowed file and directory symlinks even when their targets stay inside dist', async t => {
  const f = await staticFixture(t, 'node');
  const bundle = path.join(f.root, 'assets', 'index-Abcd1234.js');
  await rm(bundle); await symlink(path.join(f.root, 'clients.json'), bundle);
  for (const method of ['GET', 'HEAD']) {
    const response = await f.request('/assets/index-Abcd1234.js', method);
    assert.equal(response.status, 404);
    assert.ok(!(await response.text()).includes('SYNTHETIC_ASSET:clients.json'));
  }
  await mkdir(path.join(f.root, 'private-fonts'));
  await writeFile(path.join(f.root, 'private-fonts', 'oxanium.ttf'), 'SYNTHETIC_PRIVATE_CONTENT');
  await rm(path.join(f.root, 'fonts'), {recursive: true});
  await symlink(path.join(f.root, 'private-fonts'), path.join(f.root, 'fonts'));
  for (const method of ['GET', 'HEAD']) {
    const response = await f.request('/fonts/oxanium.ttf', method);
    assert.equal(response.status, 404);
    assert.ok(!(await response.text()).includes('SYNTHETIC_PRIVATE_CONTENT'));
  }
});
