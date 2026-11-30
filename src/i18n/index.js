/**
 * Flat-key i18n with {placeholder} interpolation and an English fallback.
 *
 * Every locale is a flat dictionary; the supported list lives in
 * `languages.js` so settings and auto-detection share it.
 */

import de from './de.js';
import en from './en.js';
import es from './es.js';
import fr from './fr.js';
import it from './it.js';
import pl from './pl.js';
import pt from './pt.js';
import ru from './ru.js';
import tr from './tr.js';
import uk from './uk.js';
import { SUPPORTED_LOCALES, matchLocale } from './languages.js';

const dictionaries = { de, en, es, fr, it, pl, pt, ru, tr, uk };

let locale = 'en';

/**
 * `en`, `pt-BR` → `pt`, an explicit unsupported language → English, and
 * `auto` (or no value) follows the browser's preferred languages.
 */
export function normalizeLocale(language) {
  const wanted = typeof language === 'string' ? language.trim().toLowerCase() : '';

  // An explicit but unsupported language is not "auto": fall back to English.
  if (wanted && wanted !== 'auto') return matchLocale(wanted) ?? 'en';

  try {
    const tags =
      Array.isArray(navigator.languages) && navigator.languages.length > 0
        ? navigator.languages
        : [navigator.language];

    for (const tag of tags) {
      const matched = matchLocale(tag);
      if (matched) return matched;
    }
  } catch {
    // Non-browser environments fall back to English.
  }

  return 'en';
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

export { SUPPORTED_LOCALES, de, en, es, fr, it, pl, pt, ru, tr, uk };
