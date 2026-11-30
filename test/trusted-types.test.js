import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = fileURLToPath(new URL('../src', import.meta.url));

const sourceFiles = readdirSync(SRC, { recursive: true })
  .map((entry) => String(entry))
  .filter((entry) => entry.endsWith('.js'));

const HTML_SINK = /\.(?:inner|outer)HTML\s*=|insertAdjacentHTML/;

test('source never injects HTML strings (YouTube requires Trusted Types)', () => {
  const offenders = sourceFiles.filter((entry) =>
    HTML_SINK.test(readFileSync(join(SRC, entry), 'utf8')),
  );

  assert.deepEqual(offenders, [], `use DOM nodes instead of HTML strings in: ${offenders.join(', ')}`);
});
