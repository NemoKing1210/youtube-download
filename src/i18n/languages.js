/**
 * Supported interface languages.
 *
 * This module is pure metadata: no dictionaries, no DOM. The settings schema,
 * automatic browser-language detection and the language select all read the
 * same list, so adding a language is one entry here plus one dictionary file.
 */

export const LANGUAGES = Object.freeze([
  { code: 'de', native: 'Deutsch' },
  { code: 'en', native: 'English' },
  { code: 'es', native: 'Español' },
  { code: 'fr', native: 'Français' },
  { code: 'it', native: 'Italiano' },
  { code: 'pl', native: 'Polski' },
  { code: 'pt', native: 'Português (Brasil)' },
  { code: 'ru', native: 'Русский' },
  { code: 'tr', native: 'Türkçe' },
  { code: 'uk', native: 'Українська' },
]);

export const SUPPORTED_LOCALES = Object.freeze(LANGUAGES.map(({ code }) => code));

/** `pt-BR` → `pt`, `zh-CN` → `null`, `ru` → `ru`. */
export function matchLocale(tag) {
  const primary = String(tag ?? '')
    .trim()
    .toLowerCase()
    .split(/[-_]/)[0];

  return SUPPORTED_LOCALES.includes(primary) ? primary : null;
}

/** The language's own name, for the language select. */
export function languageName(code) {
  return LANGUAGES.find((entry) => entry.code === code)?.native ?? code;
}
