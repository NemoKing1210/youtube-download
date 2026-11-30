/**
 * Fails when the version drifted between package.json, package-lock.json and
 * the runtime VERSION constant the userscript metadata is built from.
 */

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { VERSION } from '../src/core/constants.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const readJson = (name) => JSON.parse(readFileSync(join(root, name), 'utf8'));

const pkg = readJson('package.json');
const lock = readJson('package-lock.json');

const problems = [];
const check = (where, actual) => {
  if (actual !== pkg.version) {
    problems.push(`${where}: ${actual} != package.json: ${pkg.version}`);
  }
};

check('src/core/constants.js', VERSION);
check('package-lock.json', lock.version);
check('package-lock.json packages[""]', lock.packages?.['']?.version);

if (problems.length > 0) {
  console.error('Version mismatch. Bump every place together:');
  for (const problem of problems) console.error(` - ${problem}`);
  process.exit(1);
}

console.log(`Version OK: ${pkg.version}`);
