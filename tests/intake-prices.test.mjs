import {test} from 'node:test';
import assert from 'node:assert/strict';
import {faultPrice, gridChoice, gridRequestHref} from '../src/intake-prices.ts';
import {priceGridGroups} from '../src/price-grid-manifest.mjs';
import {INTAKE_MODELS, faultSuggestions} from '../src/repair-intake-catalog.ts';

const devices = priceGridGroups.flatMap(group => group.devices), plain = value => value?.price.replace(/[\u00a0\u202f]/g, ' ');
const hdmi = 'Aucune image / port HDMI endommagé', hot = 'Surchauffe ou console bruyante', drift = 'Joystick qui bouge seul (drift)', screen = 'Écran cassé ou affichage défectueux';

test('a fault shows the grid price of its device and version', () => {
  assert.equal(plain(faultPrice('ps5', hdmi, false)), '129,99 €');
  assert.equal(plain(faultPrice('ps4', hot, false)), 'De 49,99 € à 69,99 €');
  assert.equal(plain(faultPrice('ps4-pro', hot, true)), '69,99 €');
  assert.equal(plain(faultPrice('ps4-slim', hot, true)), '49,99 €');
  assert.equal(plain(faultPrice('ps4-pro', hdmi, true)), '59,99 €');
  assert.equal(plain(faultPrice('xbox-series', hdmi, false)), 'De 89,99 € à 129,99 €');
  assert.equal(plain(faultPrice('switch', screen, false)), 'De 69,99 € à 149,99 €');
  assert.equal(plain(faultPrice('switch', screen, true)), '69,99 €');
  assert.equal(plain(faultPrice('dualsense', drift, true)), 'De 29,99 € à 39,99 € la paire');
  assert.equal(plain(faultPrice('joy-con', drift, true)), 'À partir de 20 €');
});
test('devices and faults outside the grid never get a price', () => {
  for (const id of ['ps5-pro', 'xbox-one-x', 'switch-2', 'ps3', 'iphone-16', 'joy-con-2']) for (const fault of faultSuggestions(id)) assert.equal(faultPrice(id, fault, true), null, id + ' · ' + fault);
  assert.equal(faultPrice('ps5', 'La console s’éteint toute seule', true), null);
});
test('every shown price exists in the grid', () => {
  const amounts = new Set(devices.flatMap(device => device.lines).filter(line => line.price).map(line => line.price));
  for (const model of INTAKE_MODELS) for (const exact of [true, false]) for (const fault of faultSuggestions(model.id)) for (const [, value] of (plain(faultPrice(model.id, fault, exact)) || '').matchAll(/([\d]+(?:,\d+)?) €/g)) assert.ok(amounts.has(Number(value.replace(',', '.'))), model.id + ' ' + value);
});
test('each named line of the grid opens a request carrying that repair, and nothing else', () => {
  for (const device of devices) for (const line of device.lines) {
    const choice = gridChoice(new URLSearchParams(gridRequestHref(device, line).split('?')[1]));
    if (line.mode === 'quote' || /^(?:Autre réparation|Réparation)$/.test(line.label)) assert.equal(choice, null);
    else {assert.equal(choice.label, line.label); assert.equal(choice.modelId, device.intakeModel);}
  }
  assert.equal(gridChoice(new URLSearchParams('modele=ps5&intervention=texte-libre')), null);
});
