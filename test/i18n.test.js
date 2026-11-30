import test from 'node:test';
import assert from 'node:assert/strict';

import {
  configureLocale,
  currentLocale,
  normalizeLocale,
  t,
} from '../src/i18n/index.js';
import { LANGUAGES, SUPPORTED_LOCALES, matchLocale } from '../src/i18n/languages.js';
import en from '../src/i18n/en.js';
import de from '../src/i18n/de.js';
import es from '../src/i18n/es.js';
import fr from '../src/i18n/fr.js';
import it from '../src/i18n/it.js';
import pl from '../src/i18n/pl.js';
import pt from '../src/i18n/pt.js';
import ru from '../src/i18n/ru.js';
import tr from '../src/i18n/tr.js';
import uk from '../src/i18n/uk.js';

const DICTIONARIES = { en, ru, de, es, fr, it, pl, pt, tr, uk };

test('translates the same key in English and Russian', () => {
  configureLocale('en');
  assert.equal(t('frame.copy'), 'Copy');
  configureLocale('ru');
  assert.equal(t('frame.copy'), 'Копировать');
  assert.equal(currentLocale(), 'ru');
});

test('translates into every supported language', () => {
  configureLocale('de');
  assert.equal(currentLocale(), 'de');
  assert.equal(t('frame.copy'), de['frame.copy']);

  for (const code of SUPPORTED_LOCALES) {
    configureLocale(code);
    assert.equal(currentLocale(), code);
    assert.equal(t('frame.copy'), DICTIONARIES[code]['frame.copy']);
  }
});

test('every dictionary has exactly the English key set', () => {
  const englishKeys = Object.keys(en).sort();

  assert.deepEqual(
    LANGUAGES.map((entry) => entry.code).sort(),
    [...SUPPORTED_LOCALES].sort(),
  );

  for (const code of SUPPORTED_LOCALES) {
    assert.ok(DICTIONARIES[code], `missing dictionary for ${code}`);
    assert.deepEqual(Object.keys(DICTIONARIES[code]).sort(), englishKeys, `key drift in ${code}`);
  }
});

test('matches regional tags to their base language', () => {
  assert.equal(matchLocale('pt-BR'), 'pt');
  assert.equal(matchLocale('de-AT'), 'de');
  assert.equal(matchLocale('es-419'), 'es');
  assert.equal(matchLocale('zh-CN'), null);
  assert.equal(normalizeLocale('pt-BR'), 'pt');
  assert.equal(normalizeLocale('de'), 'de');
});

test('auto resolves to a supported locale', () => {
  assert.ok(SUPPORTED_LOCALES.includes(normalizeLocale('auto')));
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
  configureLocale('sv');
  assert.equal(currentLocale(), 'en');
});
