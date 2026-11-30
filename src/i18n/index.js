/**
 * Flat-key i18n with {placeholder} interpolation and an English fallback.
 */

import en from './en.js';
import ru from './ru.js';

const dictionaries = { en, ru };
const SUPPORTED = new Set(Object.keys(dictionaries));

let locale = 'en';

export function normalizeLocale(language) {
  if (SUPPORTED.has(language)) return language;

  // An explicit but unsupported language is not "auto": fall back to English.
  if (language !== 'auto' && language != null && language !== '') return 'en';

  let browserLanguage = 'en';
  try {
    browserLanguage = String(navigator.language || 'en');
  } catch {
    // Non-browser environments fall back to English.
  }

  return browserLanguage.toLowerCase().startsWith('ru') ? 'ru' : 'en';
}

export function configureLocale(language) {
  locale = normalizeLocale(language);
  return locale;
}

export function currentLocale() {
  return locale;
}

export function t(key, vars) {
  const dictionary = dictionaries[locale] || en;
  const template = dictionary[key] ?? en[key] ?? key;

  if (!vars) return String(template);

  return String(template).replace(/\{(\w+)\}/g, (_, name) =>
    vars[name] == null ? `{${name}}` : String(vars[name]),
  );
}

export { en, ru };
