import test from 'node:test';
import assert from 'node:assert/strict';

import {
  clearLog,
  describeError,
  getLogText,
  logError,
  logInfo,
  logWarn,
  MAX_LOG_ENTRIES,
  urlInfo,
} from '../src/core/log.js';

test('the log keeps entries with their level and context', () => {
  clearLog();
  logInfo('download started', { itag: 136, height: 720 });
  logWarn('range refused', { status: 403 });

  const text = getLogText({ now: new Date('2026-11-30T10:00:00Z') });

  assert.match(text, /INFO\s+download started \{"itag":136,"height":720\}/);
  assert.match(text, /WARN\s+range refused \{"status":403\}/);
});

test('the log keeps only the most recent entries', () => {
  clearLog();
  for (let index = 0; index < MAX_LOG_ENTRIES + 20; index += 1) {
    logInfo(`entry ${index}`);
  }

  const text = getLogText({ now: new Date('2026-11-30T10:00:00Z') });

  assert.doesNotMatch(text, /entry 0\b/);
  assert.match(text, new RegExp(`entry ${MAX_LOG_ENTRIES + 19}`));
  assert.equal(text.match(/entry \d+/g).length, MAX_LOG_ENTRIES);
});

test('logError records the code, status, detail and media diagnostics', () => {
  clearLog();
  const error = new Error('YD-3004');
  error.code = 'YD-3004';
  error.status = 403;
  error.detail = 'Forbidden';
  error.media = { host: 'rr1---sn.test.googlevideo.com', refreshes: 2, captured: 4 };

  logError('YD-3004', error, { action: 'video.merge.720' });

  const text = getLogText({ now: new Date('2026-11-30T10:00:00Z') });
  assert.match(text, /ERROR\s+YD-3004/);
  assert.match(text, /"action":"video\.merge\.720"/);
  assert.match(text, /"status":403/);
  assert.match(text, /"host":"rr1---sn\.test\.googlevideo\.com"/);
});

test('describeError never throws on odd values', () => {
  assert.equal(describeError(null), null);
  assert.deepEqual(describeError('boom'), { message: 'boom' });
  assert.deepEqual(describeError({ code: 'YD-1' }), { code: 'YD-1' });
});

test('urlInfo drops the signed query and keeps only identifying fields', () => {
  const info = urlInfo(
    'https://rr1---sn-abc.googlevideo.com/videoplayback?itag=136&mime=video%2Fmp4&pot=SECRET&expire=1',
  );
  assert.deepEqual(info, {
    host: 'rr1---sn-abc.googlevideo.com',
    itag: '136',
    mime: 'video/mp4',
  });
  assert.equal(urlInfo(''), null);
  assert.equal(urlInfo('not a url'), null);
});

test('the log header carries the build, the page and the manager', () => {
  clearLog();
  logInfo('started');

  const text = getLogText({
    version: '9.9.9',
    page: 'https://www.youtube.com/watch?v=abc123&t=10',
    userAgent: 'TestUA/1.0',
    manager: 'Tampermonkey 5.0',
    now: new Date('2026-11-30T10:00:00Z'),
  });

  assert.match(text, /^YouTube Download 9\.9\.9/);
  assert.match(text, /2026-11-30T10:00:00\.000Z/);
  assert.match(text, /page: https:\/\/www\.youtube\.com\/watch\?v=abc123/);
  assert.doesNotMatch(text, /t=10/);
  assert.match(text, /user agent: TestUA\/1\.0/);
  assert.match(text, /manager: Tampermonkey 5\.0/);
});

test('errors inside a context are serialised with their message', () => {
  clearLog();
  const error = new Error('network down');
  error.status = 500;

  logInfo('failed', { error, where: 'test' });

  const text = getLogText({ now: new Date('2026-11-30T10:00:00Z') });
  assert.match(text, /"message":"network down"/);
  assert.match(text, /"status":500/);
  assert.match(text, /"where":"test"/);
});

test('a context that cannot be serialised does not break the log', () => {
  clearLog();
  const circular = { name: 'loop' };
  circular.self = circular;

  logInfo('weird', circular);

  const text = getLogText({ now: new Date('2026-11-30T10:00:00Z') });
  assert.match(text, /INFO\s+weird/);
});
