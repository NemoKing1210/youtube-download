import { cpSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const DIST = 'dist';

if (!existsSync(DIST)) {
  console.error('dist/ is missing. Run "vite build" first.');
  process.exit(1);
}

const artifacts = readdirSync(DIST).filter(
  (name) => name.endsWith('.user.js') || name.endsWith('.meta.js'),
);

if (artifacts.length === 0) {
  console.error('No userscript artifacts found in dist/.');
  process.exit(1);
}

for (const name of artifacts) {
  cpSync(join(DIST, name), name);
}

console.log(`Copied to repository root: ${artifacts.join(', ')}`);
