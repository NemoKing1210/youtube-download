import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const DIST = 'dist';
const sha256 = (buffer) => createHash('sha256').update(buffer).digest('hex');

if (!existsSync(DIST)) {
  console.error('dist/ is missing. Run "npm run build" first.');
  process.exit(1);
}

const artifacts = readdirSync(DIST).filter(
  (name) => name.endsWith('.user.js') || name.endsWith('.meta.js'),
);

if (artifacts.length === 0) {
  console.error('No userscript artifacts found in dist/.');
  process.exit(1);
}

let failed = false;

for (const name of artifacts) {
  if (!existsSync(name)) {
    console.error(`Missing artifact at repository root: ${name}`);
    failed = true;
    continue;
  }

  const distHash = sha256(readFileSync(join(DIST, name)));
  const rootHash = sha256(readFileSync(name));

  if (distHash !== rootHash) {
    console.error(`Artifact mismatch: ${name}`);
    failed = true;
  } else {
    console.log(`OK ${name} (${distHash.slice(0, 12)})`);
  }
}

if (failed) {
  process.exit(1);
}
