import test from 'node:test';
import assert from 'node:assert/strict';
import {deviceReminderNotifications, renderRepairNotification, NOTIFICATION_EVENTS} from '../server/repair-notifications.mjs';

const day = 24 * 60 * 60 * 1000, now = Date.parse('2026-12-20T12:00:00.000Z');
const ago = days => new Date(now - days * day).toISOString();
const store = repairs => ({
  settings: {workshop: 'RépaRapid · Maxxi Games'},
  clients: [{id: 'c1', name: 'Camille Exemple', email: 'camille@example.invalid'}, {id: 'c2', name: 'Sans e-mail', email: ''}],
  consoles: [{id: 'k1', clientId: 'c1', brand: 'Sony', model: 'PlayStation 5', code: 'CON-1'}, {id: 'k2', clientId: 'c2', brand: 'Nintendo', model: 'Switch', code: 'CON-2'}],
  repairs,
});
const repair = (id, createdAt, extra = {}) => ({id, code: 'REP-' + id, consoleId: 'k1', stage: 'attente-envoi', createdAt, ...extra});

test('a device reminder is due at 3 days, then at 7 days, never for an old backlog', () => {
  const rows = deviceReminderNotifications(store([
    repair('a', ago(1)), repair('b', ago(3)), repair('c', ago(6.9)), repair('d', ago(7)), repair('e', ago(10.9)), repair('f', ago(11)), repair('g', ago(40)),
  ]), {origin: 'https://reparapid.fr', now});
  assert.deepEqual(rows.map(row => row.id), ['device-reminder:1:b:client', 'device-reminder:1:c:client', 'device-reminder:2:d:client', 'device-reminder:2:e:client']);
  for (const row of rows) {
    assert.equal(row.recipient, 'camille@example.invalid');
    assert.equal(row.created_at, now);
    const payload = JSON.parse(row.payload);
    assert.equal(payload.eventType, 'device-reminder');
    assert.equal(payload.audience, 'client');
    assert.equal(payload.portalUrl, 'https://reparapid.fr/#/espace-client');
  }
});

test('no reminder once the device arrived, for online orders, without e-mail or a valid date', () => {
  const rows = deviceReminderNotifications(store([
    repair('a', ago(4), {stage: 'reception'}), repair('b', ago(4), {onlineOrder: {id: 'o1'}}),
    repair('c', ago(4), {consoleId: 'k2'}), repair('d', 'pas une date'), repair('e', ago(-1)),
  ]), {origin: 'https://reparapid.fr', now});
  assert.deepEqual(rows, []);
});

test('the reminder e-mail recalls both ways to hand the device over', () => {
  assert.ok(NOTIFICATION_EVENTS.some(event => event.key === 'device-reminder'));
  const [row] = deviceReminderNotifications(store([repair('b', ago(3))]), {origin: 'https://reparapid.fr', now});
  const message = renderRepairNotification(JSON.parse(row.payload));
  assert.match(message.subject, /PlayStation 5 : Appareil attendu à l’atelier \(rappel\)$/);
  assert.match(message.text, /Bonjour Camille Exemple,/);
  assert.match(message.text, /n’a pas encore reçu l’appareil/);
  assert.match(message.text, /Déposer en boutique|boutique/i);
  assert.match(message.html, /DEUX FAÇONS DE NOUS CONFIER/);
  assert.match(message.html, /Répondez simplement à cet e-mail/);
  assert.doesNotMatch(message.text + message.html, /undefined|null/);
});
