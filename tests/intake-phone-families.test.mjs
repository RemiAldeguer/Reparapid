import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {build} from 'esbuild';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {INTAKE_MODELS} from '../src/repair-intake-catalog.ts';
import {PHONE_FAMILIES, phoneFamilyModels, resolveIntakeSelection} from '../src/intake-phone-families.ts';

const resolve = query => resolveIntakeSelection(new URLSearchParams(query));

test('The home phone choices are five named families and a custom phone choice', () => {
  assert.deepEqual(PHONE_FAMILIES.map(({id, label}) => [id, label]), [
    ['apple', 'iPhone'], ['samsung', 'Samsung'], ['google', 'Google Pixel'],
    ['xiaomi', 'Xiaomi'], ['motorola', 'Motorola'], ['other', 'Autre téléphone'],
  ]);
});

test('Phone families cover every exact phone model once without mixing consoles, accessories or the custom choice', () => {
  const expected = INTAKE_MODELS.filter(item => item.deviceType === 'smartphone' && item.id !== 'other-phone');
  const grouped = PHONE_FAMILIES.filter(family => family.id !== 'other').flatMap(family => {
    const models = phoneFamilyModels(family.id);
    assert.ok(models.length > 0, family.id);
    assert.ok(models.every(model => model.deviceType === 'smartphone' && model.brand === family.brand && model.id !== 'other-phone'), family.id);
    return models;
  });
  assert.equal(expected.length, 45);
  assert.equal(new Set(grouped.map(item => item.id)).size, grouped.length);
  assert.deepEqual(grouped.map(item => item.id).sort(), expected.map(item => item.id).sort());
  assert.deepEqual(phoneFamilyModels('other').map(item => item.id), ['other-phone']);
  assert.deepEqual(phoneFamilyModels('unknown-family'), []);
});

test('Family tiles and exact models render distinct phone artwork through the shared shop component', async () => {
  const bundle = await build({entryPoints: ['src/shop-console-art.tsx'], bundle: true, write: false,
    platform: 'node', format: 'cjs', jsx: 'automatic', external: ['react'], loader: {'.css': 'empty'}, logLevel: 'silent'});
  const imported = {exports: {}};
  new Function('require', 'module', 'exports', bundle.outputFiles[0].text)(createRequire(import.meta.url), imported, imported.exports);
  const {ShopConsoleArt} = imported.exports;

  function drawing(item) {
    const svg = renderToStaticMarkup(createElement(ShopConsoleArt, {item, small: true}));
    assert.match(svg, /^<svg[^>]+data-guide-device="smartphone"/, item.model);
    // Compare the drawing itself. Ignore words, accessibility metadata and generated paint IDs.
    const paintIds = new Map([...svg.matchAll(/\sid="([^"]+)"/g)].map((match, index) => [match[1], index]));
    return svg.replace(/<(text|title|desc|metadata)\b[^>]*>[\s\S]*?<\/\1>/g, '')
      .replace(/\s(?:id|data-[\w-]+|aria-[\w-]+|class)="[^"]*"/g, '')
      .replace(/url\(#([^)]+)\)/g, (_, id) => `url(#paint-${paintIds.get(id)})`);
  }
  function distinct(items) {
    const seen = new Map();
    for (const item of items) {
      const signature = drawing(item);
      assert.ok(!seen.has(signature), `${item.model} duplicates ${seen.get(signature)}`);
      seen.set(signature, item.model);
    }
    return seen;
  }

  const exact = INTAKE_MODELS.filter(item => item.deviceType === 'smartphone' && item.id !== 'other-phone');
  const models = distinct(exact);
  distinct(PHONE_FAMILIES.map(family => ({brand: family.brand, model: family.label})));
  const other = drawing(INTAKE_MODELS.find(item => item.id === 'other-phone'));
  assert.ok(!models.has(other), 'the custom phone must have its own unbranded illustration');
});

test('A bounded phone family link opens the model-and-fault step without inventing an exact device', () => {
  for (const family of PHONE_FAMILIES.filter(family => family.id !== 'other')) {
    assert.deepEqual(resolve(`telephone=${family.id}`), {
      category: 'smartphone', modelId: '', subModelId: '', step: 1,
      brand: family.brand, phoneFamilyId: family.id,
    });
  }
});

test('The custom family opens the second step with the existing custom phone identifier', () => {
  assert.deepEqual(resolve('telephone=other'), {
    category: 'smartphone', modelId: 'other-phone', subModelId: '', step: 1,
    brand: 'Autre', phoneFamilyId: 'other',
  });
});

test('Existing exact model links remain authoritative over a conflicting phone family', () => {
  assert.deepEqual(resolve('modele=iphone-16&telephone=samsung'), {
    category: 'smartphone', modelId: 'iphone-16', subModelId: '', step: 1,
    brand: 'Apple', phoneFamilyId: 'apple',
  });
  assert.deepEqual(resolve('modele=ps5-pro&telephone=apple'), {
    category: 'console', modelId: 'ps5-pro', subModelId: 'ps5-pro', step: 1,
    brand: 'Sony', phoneFamilyId: '',
  });
  assert.deepEqual(resolve('modele=dualsense'), {
    category: 'accessory', modelId: 'dualsense', subModelId: '', step: 1,
    brand: 'Sony', phoneFamilyId: '',
  });
});

test('Existing custom links still require model entry before advancing', () => {
  for (const [modelId, category, phoneFamilyId] of [
    ['other', 'console', ''], ['other-phone', 'smartphone', 'other'], ['other-accessory', 'accessory', ''],
  ]) {
    const selection = resolve(`modele=${modelId}`);
    assert.equal(selection.modelId, modelId);
    assert.equal(selection.category, category);
    assert.equal(selection.step, 0);
    assert.equal(selection.phoneFamilyId, phoneFamilyId);
  }
});

test('Unknown family parameters cannot select a device or leave the default console category', () => {
  for (const family of ['unknown', '__proto__', 'constructor', 'Apple', 'apple\u0000']) {
    assert.deepEqual(resolve(new URLSearchParams({telephone: family}).toString()), {
      category: 'console', modelId: '', subModelId: '', step: 0,
      brand: 'Toutes', phoneFamilyId: '',
    });
  }
  assert.equal(resolve('marque=Sony').brand, 'Sony');
  assert.equal(resolve('marque=Apple').brand, 'Toutes');
});
