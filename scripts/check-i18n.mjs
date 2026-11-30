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
import { LANGUAGES, SUPPORTED_LOCALES } from '../src/i18n/languages.js';

const dictionaries = { de, en, es, fr, it, pl, pt, ru, tr, uk };

const enKeys = Object.keys(en).sort();
const problems = [];

const metadata = LANGUAGES.map((entry) => entry.code);
if (metadata.slice().sort().join() !== [...SUPPORTED_LOCALES].sort().join()) {
  problems.push('language metadata and SUPPORTED_LOCALES disagree');
}

for (const code of SUPPORTED_LOCALES) {
  const dictionary = dictionaries[code];
  if (!dictionary) {
    problems.push(`missing dictionary: ${code}`);
    continue;
  }

  const keys = Object.keys(dictionary).sort();
  const missing = enKeys.filter((key) => !(key in dictionary));
  const extra = keys.filter((key) => !(key in en));
  const empty = keys.filter((key) => String(dictionary[key]).trim() === '');

  problems.push(...missing.map((key) => `${code}: missing key ${key}`));
  problems.push(...extra.map((key) => `${code}: unknown key ${key}`));
  problems.push(...empty.map((key) => `${code}: empty translation ${key}`));
}

if (problems.length > 0) {
  console.error('i18n check failed:');
  for (const problem of problems) console.error(`  - ${problem}`);
  process.exit(1);
}

console.log(
  `i18n OK: ${enKeys.length} keys across ${SUPPORTED_LOCALES.length} languages ` +
    `(${SUPPORTED_LOCALES.join(', ')})`,
);
