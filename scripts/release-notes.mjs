import { readFileSync } from 'node:fs';

/**
 * Print the CHANGELOG.md section for one version, without the heading.
 * Used by .github/workflows/release.yml to build the GitHub release notes.
 *
 * Usage: node scripts/release-notes.mjs 1.4.1
 */

const version = String(process.argv[2] ?? '').replace(/^v/, '');
if (!/^\d+\.\d+\.\d+$/.test(version)) {
  console.error('Usage: node scripts/release-notes.mjs <version>  (e.g. 1.4.1)');
  process.exit(1);
}

const lines = readFileSync(new URL('../CHANGELOG.md', import.meta.url), 'utf8').split('\n');
const start = lines.findIndex((line) => line.startsWith(`## [${version}]`));

if (start === -1) {
  console.error(`No "## [${version}]" section in CHANGELOG.md`);
  process.exit(1);
}

let end = lines.length;
for (let i = start + 1; i < lines.length; i += 1) {
  if (lines[i].startsWith('## [')) {
    end = i;
    break;
  }
}

const body = lines
  .slice(start + 1, end)
  .join('\n')
  .replace(/^\s+|\s+$/g, '');

if (!body) {
  console.error(`The "## [${version}]" section is empty`);
  process.exit(1);
}

process.stdout.write(`${body}\n`);
