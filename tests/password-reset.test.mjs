import {test} from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {createApplication} from '../server/application.mjs';
import {createResetToken, matchesResetToken, readResetToken, PASSWORD_RESET_MS} from '../server/password-reset.mjs';
import {checkPassword as nodeCheck, equal} from '../server/security.mjs';
import {checkPassword as workerCheck} from '../cloudflare/security.mjs';
import {faultSuggestions} from '../tests/.compiled/repair-intake-domain.cjs';

const secret = 're_synthetic_test_key', email = 'oubli@example.invalid';
const intake = (extra = {}) => ({requestId: crypto.randomUUID(), modelId: 'ps5', customModel: '', selectedFaults: [faultSuggestions('ps5')[0]], description: '', serial: '', accessories: '', ...extra});
const registration = (extra = {}) => ({customer: {name: 'Client fictif', email, phone: '0600000000', address: ''}, password: 'douze-lettre', intake: intake({handoff: 'shop'}), ...extra});

async function fixture(t, {configured = true} = {}) {
  const mails = [], clock = {at: Date.now()}, origin = 'http://127.0.0.1:3042';
  const app = createApplication({databasePath: ':memory:', origin, notificationPollingMs: 0, now: () => clock.at,
    notificationEnv: configured ? {RESEND_API_KEY: secret, MAIL_FROM: 'RépaRapid <atelier@example.com>', MAIL_PORTAL_ORIGIN: 'https://reparapid.example'} : {},
    notificationFetch: async (url, options) => {mails.push({url, headers: options.headers, ...JSON.parse(options.body)}); return Response.json({id: 'synthetic'});}});
  app.server.listen(0, '127.0.0.1'); await once(app.server, 'listening');
  t.after(() => new Promise(resolve => {app.server.closeAllConnections(); app.server.close(resolve);}));
  const post = async (path, body, cookie) => {
    const response = await fetch(`http://127.0.0.1:${app.server.address().port}${path}`, {method: 'POST', headers: {Origin: origin, 'Content-Type': 'application/json', ...(cookie ? {Cookie: cookie} : {})}, body: JSON.stringify(body)});
    return {status: response.status, data: await response.json(), cookie: response.headers.get('set-cookie')?.split(';')[0]};
  };
  const resets = async count => {for (let i = 0; i < 100; i++) {const found = mails.filter(mail => /mot de passe/.test(mail.subject)); if (found.length >= count) return found; await new Promise(resolve => setTimeout(resolve, 5));} return mails.filter(mail => /mot de passe/.test(mail.subject));};
  return {db: app.db, clock, post, resets};
}
const tokenOf = mail => /reinitialiser=([^\s"]+)/.exec(mail.text)[1];
const forgot = '/api/public/repair-intake/forgot-password', reset = '/api/public/repair-intake/reset-password', login = '/api/client/auth/login', register = '/api/public/repair-intake/register';

test('a forgotten password is replaced once by the link sent to the account', async t => {
  const f = await fixture(t);
  const registered = await f.post(register, registration()); assert.equal(registered.status, 201, JSON.stringify(registered.data));
  assert.deepEqual(await f.post(forgot, {email: ' OUBLI@example.invalid '}).then(({status, data}) => ({status, data})), {status: 202, data: {accepted: true}});
  const [mail] = await f.resets(1), link = tokenOf(mail);
  assert.deepEqual(mail.to, [email]); assert.match(mail.text, /https:\/\/reparapid\.example\/#\/espace-client\?reinitialiser=/); assert.ok(mail.html.includes(link));
  assert.equal((await f.post(reset, {token: link, password: 'trop-court'})).status, 400);
  assert.equal((await f.post(reset, {token: link, password: 'nouveau-mot-1'})).status, 200);
  assert.equal(f.db.prepare('SELECT COUNT(*) AS n FROM client_sessions').get().n, 0, 'open sessions are revoked');
  assert.equal((await f.post(login, {email, password: 'douze-lettre'})).status, 401);
  assert.equal((await f.post(login, {email, password: 'nouveau-mot-1'})).status, 200);
  const again = await f.post(reset, {token: link, password: 'nouveau-mot-2'});
  assert.equal(again.status, 400); assert.match(again.data.error, /plus valable/);
});

test('unknown and disabled accounts get the same answer and no mail', async t => {
  const f = await fixture(t); await f.post(register, registration());
  f.db.prepare('UPDATE client_accounts SET enabled=0').run();
  for (const address of ['inconnu@example.invalid', email]) assert.deepEqual((await f.post(forgot, {email: address})).data, {accepted: true});
  await new Promise(resolve => setTimeout(resolve, 60)); assert.equal((await f.resets(0)).length, 0);
});

test('links expire, cannot be altered, and requests are limited per address', async t => {
  const f = await fixture(t); await f.post(register, registration()); await f.post(forgot, {email});
  const link = tokenOf((await f.resets(1))[0]), [expires, id, mac] = link.split('.');
  for (const forged of [`${Number(expires) + 1}.${id}.${mac}`, `${expires}.autre.${mac}`, `${expires}.${id}.${'0'.repeat(64)}`, '', null]) assert.equal((await f.post(reset, {token: forged, password: 'nouveau-mot-1'})).status, 400);
  f.clock.at += PASSWORD_RESET_MS + 1;
  assert.equal((await f.post(reset, {token: link, password: 'nouveau-mot-1'})).status, 400);
  for (let i = 0; i < 3; i++) assert.equal((await f.post(forgot, {email})).status, 202);
  assert.equal((await f.post(forgot, {email})).status, 429);
});

test('without a mail service the client is sent to the workshop', async t => {
  const f = await fixture(t, {configured: false});
  const answer = await f.post(forgot, {email}); assert.equal(answer.status, 503); assert.match(answer.data.error, /Contactez l’atelier/);
});

test('the address is only optional for a drop-off, and the choice reaches the workshop', async t => {
  const f = await fixture(t);
  for (const handoff of [undefined, 'parcel']) assert.equal((await f.post(register, registration({intake: intake(handoff ? {handoff} : {})}))).status, 400);
  assert.equal((await f.post(register, registration({intake: intake({handoff: 'autre'})}))).status, 400);
  assert.equal((await f.post(register, registration())).status, 201);
  const store = JSON.parse(f.db.prepare('SELECT data FROM workshop').get().data);
  assert.equal(store.clients[0].address, ''); assert.equal(store.consoles[0].notes, 'Le client prévoit de déposer l’appareil au magasin.');
});

test('clients need 12 characters, the shop keeps 15, and a token follows the password hash', () => {
  for (const check of [nodeCheck, workerCheck]) {
    assert.throws(() => check('a'.repeat(14)), /15 à 128/); assert.doesNotThrow(() => check('a'.repeat(15)));
    assert.throws(() => check('a'.repeat(11), 12), /12 à 128/); assert.doesNotThrow(() => check('a'.repeat(12), 12));
  }
  const account = {client_id: 'client-1', email, password_hash: 'hash-a', enabled: 1}, now = 1766400000000;
  const parsed = readResetToken(createResetToken(secret, account, now), now);
  assert.ok(matchesResetToken(secret, parsed, account, equal));
  for (const other of [{...account, password_hash: 'hash-b'}, {...account, email: 'x@example.invalid'}, {...account, enabled: 0}, null]) assert.ok(!matchesResetToken(secret, parsed, other, equal));
  assert.ok(!matchesResetToken('autre', parsed, account, equal));
});
