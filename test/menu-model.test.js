import test from 'node:test';
import assert from 'node:assert/strict';

import { buildMenuModel, errorMessageKey } from '../src/ui/menu-model.js';

test('buildMenuModel preserves feature order and skips empty groups', () => {
  const features = [
    { id: 'a', titleKey: 'section.frame' },
    { id: 'b', titleKey: 'section.thumbnail' },
    { id: 'c', titleKey: 'section.video' },
  ];

  const model = buildMenuModel({
    features,
    itemsByFeature: {
      a: [{ id: 'one' }],
      b: [],
      c: [{ id: 'two', disabled: true }],
    },
  });

  assert.deepEqual(model.map((section) => section.id), ['a', 'c']);
  assert.deepEqual(model.map((section) => section.titleKey), [
    'section.frame',
    'section.video',
  ]);
  assert.equal(model[1].items[0].disabled, true);
});

test('buildMenuModel tolerates a missing feature entry', () => {
  const model = buildMenuModel({
    features: [{ id: 'a', titleKey: 'section.frame' }],
    itemsByFeature: {},
  });
  assert.deepEqual(model, []);
});

test('errorMessageKey maps known codes and falls back to a generic message', () => {
  assert.equal(errorMessageKey({ code: 'YD-4101' }), 'error.capture');
  assert.equal(errorMessageKey({ code: 'YD-2102' }), 'error.cipher');
  assert.equal(errorMessageKey({ code: 'YD-5102' }), 'error.mux');
  assert.equal(errorMessageKey({ code: 'YD-3004' }), 'error.denied');
  assert.equal(errorMessageKey(new Error('plain')), 'error.generic');
  assert.equal(errorMessageKey(null), 'error.generic');
});
