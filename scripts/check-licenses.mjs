/**
 * Keeps THIRD_PARTY_LICENSES honest: every dependency quoted there must match
 * the version resolved in package-lock.json, and every package that ships
 * inside the userscript bundle must be listed in the bundled section.
 */

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (name) => readFileSync(join(root, name), 'utf8');

const lock = JSON.parse(read('package-lock.json'));
const file = read('THIRD_PARTY_LICENSES');

// Bundled into youtube-download.user.js at build time.
const BUNDLED = ['mp4box'];
// Only used to build, lint or test; never shipped. Their notices are kept for
// completeness.
const BUILD = ['vite', 'vite-plugin-monkey', 'terser', 'eslint', '@eslint/js', 'globals'];

const direct = [
  ...Object.keys(lock.packages['']?.dependencies ?? {}),
  ...Object.keys(lock.packages['']?.devDependencies ?? {}),
];

const sections = new Map();
for (const match of file.matchAll(/^### ([^\s]+) (\S+)$/gm)) {
  sections.set(match[1], match[2]);
}

const problems = [];

for (const name of direct) {
  const entry = lock.packages[`node_modules/${name}`];
  if (!entry) {
    problems.push(`${name}: missing from package-lock.json`);
    continue;
  }
  if (!sections.has(name)) {
    problems.push(`${name}: no "### ${name} <version>" section in THIRD_PARTY_LICENSES`);
    continue;
  }
  if (sections.get(name) !== entry.version) {
    problems.push(`${name}: THIRD_PARTY_LICENSES says ${sections.get(name)}, lockfile says ${entry.version}`);
  }
}

for (const name of BUNDLED) {
  if (!direct.includes(name)) problems.push(`${name}: bundled but not a direct dependency`);
}
for (const name of BUILD) {
  if (!direct.includes(name)) problems.push(`${name}: listed as build-only but not a direct dependency`);
}

const bundledBlock = file.split('## Bundled into the userscript')[1]?.split(/\n## /)[0] ?? '';
for (const name of BUNDLED) {
  if (!bundledBlock.includes(`### ${name} `)) {
    problems.push(`${name}: bundled at runtime but not under "Bundled into the userscript"`);
  }
}

if (problems.length > 0) {
  console.error('THIRD_PARTY_LICENSES is out of date:');
  for (const problem of problems) console.error(` - ${problem}`);
  process.exit(1);
}

console.log(`Licenses OK: ${direct.length} direct dependencies, ${BUNDLED.length} bundled`);
