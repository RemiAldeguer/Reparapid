import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {INTAKE_MODELS} from '../src/repair-intake-catalog.ts';
import {devicePicture} from '../src/device-picture-kind.ts';
import {controllerPhotoCredits, controllerPictureNames, devicePictureFiles, devicePictureNames, tabletPictureNames} from '../src/device-pictures.mjs';
import {publicSourceAsset} from '../server/public-assets.mjs';

test('Every phone, tablet and accessory of the catalogue has its own declared picture, and no console does', () => {
  for (const type of ['smartphone', 'tablet', 'accessory']) {
    const items = INTAKE_MODELS.filter(item => item.deviceType === type), seen = new Map();
    assert.ok(items.length >= 10, type);
    for (const item of items) {
      const name = devicePicture(item);
      assert.ok(devicePictureNames.includes(name), `${item.id}: ${name}`);
      assert.ok(!seen.has(name), `${item.id} duplicates ${seen.get(name)}`);
      seen.set(name, item.id);
      if (type === 'tablet') assert.ok(tabletPictureNames.includes(name), item.id);
      if (type === 'accessory') assert.ok(controllerPictureNames.includes(name), item.id);
    }
  }
  for (const item of INTAKE_MODELS.filter(item => !item.deviceType || item.deviceType === 'console')) assert.equal(devicePicture(item), undefined, item.id);
});

test('A tutorial shows the exact device it names', () => {
  for (const [brand, model, expected] of [
    ['Apple', 'iPhone SE 2e génération', 'iphone-se-2020'], ['Apple', 'iPhone XS Max', 'iphone-xs-max'], ['Apple', 'iPhone 16 Pro Max', 'iphone-16-pro-max'],
    ['Samsung', 'Galaxy Z Flip4', 'galaxy-flip4'], ['Samsung', 'Galaxy S25 Ultra · SM-S938', 'galaxy-s25ultra'], ['Google', 'Pixel 6 Pro', 'pixel-6pro'], ['Google', 'Pixel 99', 'pixel-9'],
    ['Xiaomi', 'Redmi Note 11', 'redmi-note11'], ['Xiaomi', 'POCO X5', 'poco'], ['Motorola', 'Moto G Power', 'moto-power'],
    ['Sony', 'Sony DualShock 3 · CECHZC2, montage illustré', 'dualshock-3'], ['Sony', 'DualShock 4 · CUH-ZCT1U', 'dualshock-4'],
    ['Nintendo', 'Joy-Con 2 gauche et droit · Nintendo Switch 2', 'joy-con-2'], ['Nintendo', 'Joy-Con gauche de Nintendo Switch · HAC-015', 'joy-con'],
    ['Nintendo', 'Nintendo Switch Pro Controller · HAC-013', 'switch-pro'], ['Microsoft', 'Xbox 360 Wireless Controller · montage illustré', 'xbox-360'],
    ['Microsoft', 'Xbox One Wireless Controller · modèle 1708', 'xbox-one'], ['Microsoft', 'Manette sans fil Xbox USB-C pour Xbox Series X et S', 'xbox-series'],
    // Their console photo already shows the controller.
    ['Nintendo', 'Wii Remote classique · RVL-003', undefined], ['Sega', 'Manette Mega Drive/Genesis six boutons', undefined],
  ]) assert.equal(devicePicture({brand, model}), expected, model);
});

test('Every declared device picture is delivered in both sizes and is public', async () => {
  assert.equal(devicePictureFiles.length, 2 * new Set(devicePictureNames).size);
  for (const filename of devicePictureFiles) {
    assert.ok(publicSourceAsset(filename), filename);
    const body = await readFile(new URL('../public' + filename, import.meta.url));
    assert.equal(body.toString('latin1', 0, 4) + body.toString('latin1', 8, 16), 'RIFFWEBPVP8X', filename);
    assert.deepEqual([body.readUIntLE(24, 3) + 1, body.readUIntLE(27, 3) + 1], filename.endsWith('-320.webp') ? [320, 220] : [800, 550], filename);
    assert.ok(body.length < 60_000, `${filename} : ${body.length} octets`);
  }
  for (const credit of controllerPhotoCredits) assert.match(credit.source, /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/, credit.subject);
});
