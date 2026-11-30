import en from '../src/i18n/en.js';
import ru from '../src/i18n/ru.js';

const enKeys = Object.keys(en).sort();
const ruKeys = Object.keys(ru).sort();

const missingInRu = enKeys.filter((key) => !(key in ru));
const missingInEn = ruKeys.filter((key) => !(key in en));
const empty = [...enKeys, ...ruKeys].filter((key) => {
  const inEn = key in en ? String(en[key]).trim() === '' : false;
  const inRu = key in ru ? String(ru[key]).trim() === '' : false;
  return inEn || inRu;
});

const problems = [
  ...missingInRu.map((key) => `missing in ru: ${key}`),
  ...missingInEn.map((key) => `missing in en: ${key}`),
  ...[...new Set(empty)].map((key) => `empty translation: ${key}`),
];

if (problems.length > 0) {
  console.error('i18n check failed:');
  for (const problem of problems) console.error(`  - ${problem}`);
  process.exit(1);
}

console.log(`i18n OK: ${enKeys.length} keys in en, ${ruKeys.length} keys in ru`);
