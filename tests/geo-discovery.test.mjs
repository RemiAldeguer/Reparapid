import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, readFile, writeFile, rm, symlink} from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {guideCatalog, guideCollections, guideManifest} from '../src/repair-guides-manifest.mjs';
import {repairByMailPage, repairServiceDocuments} from '../src/repair-services-manifest.mjs';
import {legacyPages} from '../src/legacy-site-manifest.mjs';
import {generateGeoDiscovery} from '../scripts/generate-geo-discovery.mjs';

async function directory(t) {
  const root = await mkdtemp(path.join(os.tmpdir(), 'reparapid-geo-discovery-'));
  t.after(() => rm(root, {recursive: true, force: true}));
  return root;
}

test('discovery lists canonical public services and every guide without copying local or private data', async t => {
  const root = await directory(t), origin = 'https://reparapid.example.invalid';
  const privateContent = 'SYNTHETIC_CLIENT_NOTE_DO_NOT_PUBLISH';
  await writeFile(path.join(root, 'clients.json'), privateContent);
  const result = await generateGeoDiscovery(root, {origin});
  const text = await readFile(path.join(root, 'llms.txt'), 'utf8');
  const links = [...text.matchAll(/\]\(([^)]+)\)/g)].map(match => new URL(match[1]));
  const canonicalPaths = new Set(['/', ...legacyPages.map(page => page.pathname), ...repairServiceDocuments.map(page => page.pathname), guideCatalog.pathname,
    ...guideCollections.map(page => page.pathname), ...guideManifest.map(page => page.pathname)]);
  assert.equal(result.filename, 'llms.txt');
  assert.equal(result.links, links.length);
  assert.equal(new Set(links.map(url => url.href)).size, links.length);
  assert.ok(text.startsWith('# Réparapid\n'));
  assert.match(text, /Maxxi Games/);
  assert.match(text, /envoi postal depuis toute la France/i);
  assert.ok(text.length < 35000, 'the index links to articles instead of duplicating their contents');
  assert.ok(!text.includes(privateContent));
  assert.ok(!/workers\.dev|csrfToken|passwordHash/.test(text));
  for (const url of links) {
    assert.equal(url.origin, origin);
    assert.ok(canonicalPaths.has(url.pathname), url.pathname);
    assert.ok(!/^\/(?:api|espace-client|connexion)(?:\/|$)/.test(url.pathname));
    assert.equal(url.search + url.hash + url.username + url.password, '');
  }
  for (const page of [guideCatalog, ...guideCollections, ...guideManifest]) {
    assert.ok(links.some(url => url.pathname === page.pathname), page.pathname);
  }
  for (const pathname of ['/', repairByMailPage.pathname, '/a-propos/', '/consoles/', '/accueil/smartphones/']) {
    const position = links.findIndex(url => url.pathname === pathname);
    assert.ok(position >= 0, pathname);
    assert.ok(position < links.findIndex(url => url.pathname === guideManifest[0].pathname), pathname);
  }
  assert.equal(await readFile(path.join(root, 'clients.json'), 'utf8'), privateContent);
  await generateGeoDiscovery(root, {origin});
  assert.equal(await readFile(path.join(root, 'llms.txt'), 'utf8'), text, 'generation is deterministic');
});

test('discovery refuses noncanonical origins and the former Workers hostname before creating output', async t => {
  for (const origin of ['http://reparapid.fr', 'https://user:pass@reparapid.fr', 'https://reparapid.fr/private/',
    'https://reparapid.fr?key=fixture', 'https://reparapid.fr/#/connexion', 'https://reparapid.aldeguer-remi.workers.dev']) {
    const root = await directory(t);
    await assert.rejects(generateGeoDiscovery(root, {origin}));
    await assert.rejects(readFile(path.join(root, 'llms.txt')), {code: 'ENOENT'});
  }
});

test('discovery does not follow a symlinked root or overwrite a symlinked output', async t => {
  const root = await directory(t), outside = await directory(t);
  const privateFile = path.join(outside, 'private.txt');
  await writeFile(privateFile, 'SYNTHETIC_PRIVATE_UNCHANGED');
  await symlink(privateFile, path.join(root, 'llms.txt'));
  await assert.rejects(generateGeoDiscovery(root, {origin: 'https://reparapid.example.invalid'}), /symbolique/i);
  assert.equal(await readFile(privateFile, 'utf8'), 'SYNTHETIC_PRIVATE_UNCHANGED');
  const rootLink = path.join(outside, 'build');
  await symlink(root, rootLink);
  await assert.rejects(generateGeoDiscovery(rootLink, {origin: 'https://reparapid.example.invalid'}), /symbolique/i);
});
