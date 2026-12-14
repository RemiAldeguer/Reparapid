import {test} from 'node:test';
import assert from 'node:assert/strict';
import {priceGridGroups, priceGridLinePrice, priceGridScreens, priceGridPage, validatePriceGrid, PRICE_GRID_EDITION} from '../src/price-grid-manifest.mjs';
import {publicAsset} from '../server/public-assets.mjs';
import {INTAKE_MODELS} from './.compiled/repair-intake-domain.cjs';

const find = id => priceGridGroups.flatMap(group => group.devices).find(device => device.id === id);
const price = (id, label) => find(id).lines.find(line => line.label === label);

test('the shop price grid matches the January 2027 sheet and links to real intake models', () => {
  assert.equal(PRICE_GRID_EDITION, 'Janvier 2027');
  assert.equal(validatePriceGrid(INTAKE_MODELS.map(model => model.id)), 16);
  assert.deepEqual(priceGridGroups.map(group => group.id), ['ps5', 'ps4', 'xbox', 'switch']);
  assert.equal(price('ps5', 'Remplacement du port HDMI').price, 129.99);
  assert.equal(price('xbox-series-x', 'Remplacement de l’alimentation').price, 149.99);
  assert.equal(price('switch-oled', 'Écran OLED').price, 149.99);
  assert.equal(priceGridLinePrice(price('ps5', 'Remplacement du bloc optique')), '89,99 €');
  assert.equal(priceGridLinePrice(find('dualsense').lines.at(-1)), 'À partir de 35 €');
  assert.equal(priceGridLinePrice(find('ps4').lines.find(line => line.mode === 'request')), 'Sur demande');
  assert.equal(priceGridLinePrice(find('switch-2').lines[0]), 'Sur devis');
  assert.throws(() => validatePriceGrid(['ps5']), /Modèle de demande inconnu/);
});

test('the price grid page and every shop screen are public files', () => {
  for (const page of [priceGridPage, ...priceGridScreens]) {
    assert.equal(publicAsset('/' + page.filename)?.contentType, 'text/html; charset=utf-8', page.pathname);
  }
  assert.deepEqual(priceGridScreens.map(screen => screen.pathname), ['/grille-tarifaire/ecran/ps5/', '/grille-tarifaire/ecran/ps4/', '/grille-tarifaire/ecran/xbox/', '/grille-tarifaire/ecran/switch/']);
});
