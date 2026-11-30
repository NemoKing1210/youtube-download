import test from 'node:test';
import assert from 'node:assert/strict';

import { DEFAULT_SETTINGS, normalizeSettings } from '../src/core/settings.js';
import { SUPPORTED_LOCALES } from '../src/i18n/languages.js';

test('normalizeSettings drops unknown keys and replaces invalid values', () => {
  const result = normalizeSettings({
    language: 'sv',
    imageFormat: 'gif',
    jpegQuality: 2,
    fileNameTemplate: '   ',
    extra: true,
  });

  assert.equal(result.language, 'auto');
  assert.equal(result.imageFormat, 'png');
  assert.equal(result.jpegQuality, 1);
  assert.equal(result.fileNameTemplate, DEFAULT_SETTINGS.fileNameTemplate);
  assert.equal('extra' in result, false);
});

test('normalizeSettings clamps a too-low jpeg quality', () => {
  assert.equal(normalizeSettings({ jpegQuality: 0.1 }).jpegQuality, 0.5);
});

test('normalizeSettings keeps valid values', () => {
  assert.deepEqual(
    normalizeSettings({
      language: 'ru',
      imageFormat: 'jpeg',
      jpegQuality: 0.8,
      fileNameTemplate: '{title}',
    }),
    {
      language: 'ru',
      imageFormat: 'jpeg',
      jpegQuality: 0.8,
      fileNameTemplate: '{title}',
    },
  );
});

test('normalizeSettings keeps every supported language', () => {
  for (const language of SUPPORTED_LOCALES) {
    assert.equal(normalizeSettings({ language }).language, language);
  }
  assert.equal(normalizeSettings({ language: 'auto' }).language, 'auto');
});

test('normalizeSettings tolerates non-object input', () => {
  assert.deepEqual(normalizeSettings(null), { ...DEFAULT_SETTINGS });
  assert.deepEqual(normalizeSettings('nope'), { ...DEFAULT_SETTINGS });
});
