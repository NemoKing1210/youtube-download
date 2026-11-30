import test from 'node:test';
import assert from 'node:assert/strict';

import { extractPlayerResponse } from '../src/utils/player-data.js';

test('extractPlayerResponse parses an inline player response', () => {
  const html = `<script>var ytInitialPlayerResponse = {"videoDetails":{"videoId":"abc","title":"A {nested} \\"quote\\""},"streamingData":{"formats":[]}};var after = 1;</script>`;
  const data = extractPlayerResponse(html);

  assert.ok(data);
  assert.equal(data.videoDetails.title, 'A {nested} "quote"');
  assert.deepEqual(data.streamingData.formats, []);
});

test('extractPlayerResponse tolerates whitespace and newlines around the assignment', () => {
  const html = `ytInitialPlayerResponse\n  =\n  {"a":1};`;
  assert.deepEqual(extractPlayerResponse(html), { a: 1 });
});

test('extractPlayerResponse returns null for missing, null or broken responses', () => {
  assert.equal(extractPlayerResponse('<html></html>'), null);
  assert.equal(extractPlayerResponse('ytInitialPlayerResponse = null;'), null);
  assert.equal(extractPlayerResponse('ytInitialPlayerResponse = {"a":1'), null);
});

test('extractPlayerResponse ignores braces inside strings when balancing', () => {
  const html = 'ytInitialPlayerResponse = {"s":"} not the end {","n":2};';
  assert.deepEqual(extractPlayerResponse(html), { s: '} not the end {', n: 2 });
});
