import test from 'node:test';
import assert from 'node:assert/strict';

import { configureLocale, currentLocale, t } from '../src/i18n/index.js';

test('translates the same key in English and Russian', () => {
  configureLocale('en');
  assert.equal(t('frame.copy'), 'Copy');
  configureLocale('ru');
  assert.equal(t('frame.copy'), 'Копировать');
  assert.equal(currentLocale(), 'ru');
});

test('interpolates variables', () => {
  configureLocale('en');
  assert.equal(t('status.downloading', { percent: 42 }), 'Downloading… 42%');
});

test('returns the key itself when a translation is missing', () => {
  configureLocale('en');
  assert.equal(t('does.not.exist'), 'does.not.exist');
});

test('falls back to English for an unknown language', () => {
  configureLocale('de');
  assert.equal(currentLocale(), 'en');
});
