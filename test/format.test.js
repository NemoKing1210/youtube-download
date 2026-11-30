import test from 'node:test';
import assert from 'node:assert/strict';

import {
  sanitizeFileName,
  formatFileTime,
  formatClock,
  humanBytes,
  buildFileName,
} from '../src/utils/format.js';

test('sanitizeFileName replaces forbidden characters and collapses spaces', () => {
  assert.equal(
    sanitizeFileName('A/B: C\\D*E?F"G<H>I|J'),
    'A B C D E F G H I J',
  );
});

test('sanitizeFileName trims dots and spaces and honours the length limit', () => {
  assert.equal(sanitizeFileName('  ...name...  '), 'name');
  assert.equal(sanitizeFileName('x'.repeat(300), 20).length, 20);
});

test('sanitizeFileName keeps unicode and falls back for empty input', () => {
  assert.equal(sanitizeFileName('Привет 🎬'), 'Привет 🎬');
  assert.equal(sanitizeFileName('///'), 'youtube');
});

test('formatFileTime pads hours, minutes and seconds', () => {
  assert.equal(formatFileTime(0), '00-00-00');
  assert.equal(formatFileTime(3723), '01-02-03');
  assert.equal(formatFileTime(59.9), '00-00-59');
});

test('formatClock renders a compact clock', () => {
  assert.equal(formatClock(5), '0:05');
  assert.equal(formatClock(65), '1:05');
  assert.equal(formatClock(3723), '1:02:03');
});

test('humanBytes formats binary units', () => {
  assert.equal(humanBytes(0), '0 B');
  assert.equal(humanBytes(1536), '1.5 KB');
  assert.equal(humanBytes(5 * 1024 * 1024), '5.0 MB');
});

test('buildFileName substitutes the template, sanitizes and adds an extension', () => {
  assert.equal(
    buildFileName('{title} [{quality}]', { title: 'A/B: C', quality: '720p' }, 'mp4'),
    'A B C [720p].mp4',
  );
});

test('buildFileName drops unknown placeholders and falls back to youtube', () => {
  assert.equal(buildFileName('{nope}', {}, 'png'), 'youtube.png');
});
