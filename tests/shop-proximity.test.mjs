import test from 'node:test';
import assert from 'node:assert/strict';
import {shopProximity, shopProximityHint} from '../src/shop-proximity.ts';

test('postal codes near the shop suggest dropping the device off', () => {
  for (const code of ['94270', '75013', '92120', '93200', ' 94 270 ']) assert.equal(shopProximity(code), 'near', code);
  for (const code of ['77000', '78000', '91000', '95000']) assert.equal(shopProximity(code), 'region', code);
  for (const code of ['69001', '13008', '2A004', '9427', '942700', '', 'abcde']) assert.equal(shopProximity(code), null, code);
  assert.match(shopProximityHint('near'), /déposer votre appareil en boutique/);
  assert.match(shopProximityHint('region'), /Île-de-France/);
});
