import test from 'node:test';
import assert from 'node:assert/strict';

import {
  applyPot,
  capturedUrlFor,
  clearMediaUrls,
  mediaRequestUrls,
  potFor,
  rememberMediaUrl,
} from '../src/core/media.js';

const ORIGIN = 'https://rr1---sn-abc.googlevideo.com/videoplayback';
const HOUR = 60 * 60 * 1000;

test('rememberMediaUrl keeps the full player URL without chunk-range params', () => {
  clearMediaUrls();
  rememberMediaUrl(
    `${ORIGIN}?id=o-abc&itag=136&n=SOLVED&pot=POT&range=0-999&rn=2&rbum=1`,
    1_000,
  );

  const captured = capturedUrlFor(`${ORIGIN}?id=o-abc&itag=136&n=RAW`, 1_100);
  assert.ok(captured, 'captured URL expected');

  const url = new URL(captured);
  assert.equal(url.searchParams.get('n'), 'SOLVED');
  assert.equal(url.searchParams.get('pot'), 'POT');
  assert.equal(url.searchParams.has('range'), false);
  assert.equal(url.searchParams.has('rn'), false);
  assert.equal(url.searchParams.has('rbum'), false);
});

test('rememberMediaUrl needs an id or itag+mime on a googlevideo host', () => {
  clearMediaUrls();
  rememberMediaUrl('https://example.com/videoplayback?id=o-x&pot=P');
  rememberMediaUrl(`${ORIGIN}?pot=P`);
  rememberMediaUrl(`${ORIGIN}?id=o-plain&itag=18`);

  assert.equal(capturedUrlFor('https://example.com/videoplayback?id=o-x', 1_000), null);
  assert.equal(capturedUrlFor(`${ORIGIN}?id=o-plain&itag=18`, 1_000), `${ORIGIN}?id=o-plain&itag=18`);
});

test('mediaRequestUrls tries the player URL, then the raw URL, then a captured pot', () => {
  clearMediaUrls();
  const raw = `${ORIGIN}?id=o-b&itag=136&n=RAW`;
  rememberMediaUrl(`${ORIGIN}?id=o-b&itag=136&n=SOLVED&pot=EXACT`, 1_000);

  const urls = mediaRequestUrls(raw, 1_100);
  assert.equal(urls.length, 3);

  assert.equal(new URL(urls[0]).searchParams.get('n'), 'SOLVED');
  assert.equal(new URL(urls[0]).searchParams.get('pot'), 'EXACT');

  assert.equal(urls[1], raw);

  assert.equal(new URL(urls[2]).searchParams.get('n'), 'RAW');
  assert.equal(new URL(urls[2]).searchParams.get('pot'), 'EXACT');
});

test('mediaRequestUrls strips chunk-range params from a freshly issued URL', () => {
  clearMediaUrls();
  const raw = `${ORIGIN}?id=o-c&itag=140&n=RAW&range=0-1&rn=3&rbum=2`;

  const urls = mediaRequestUrls(raw, 1_100);
  assert.equal(urls.length, 1);

  const url = new URL(urls[0]);
  assert.equal(url.searchParams.get('n'), 'RAW');
  assert.equal(url.searchParams.has('range'), false);
  assert.equal(url.searchParams.has('rn'), false);
  assert.equal(url.searchParams.has('rbum'), false);
});

test('a pot captured for one stream is reused for other formats of the video', () => {
  clearMediaUrls();
  rememberMediaUrl(`${ORIGIN}?id=o-audio&itag=140&pot=VIDEO_POT`, 1_000);
  const raw = `${ORIGIN}?id=o-video&itag=136&n=RAW`;

  // The token belongs to the page's client; a URL obtained from another
  // client must be tried unchanged before a foreign token is added.
  const urls = mediaRequestUrls(raw, 1_100);
  assert.equal(urls.length, 2);
  assert.equal(urls[0], raw);
  assert.equal(new URL(urls[1]).searchParams.get('pot'), 'VIDEO_POT');
});

test('mediaRequestUrls matches by itag+mime when the URL has no id', () => {
  clearMediaUrls();
  rememberMediaUrl(
    `${ORIGIN}?id=o-x&itag=18&mime=video%2Fmp4&n=SOLVED&pot=P`,
    1_000,
  );
  const raw = `${ORIGIN}?itag=18&mime=video%2Fmp4&n=RAW`;

  const captured = new URL(mediaRequestUrls(raw, 1_100)[0]);
  assert.equal(captured.searchParams.get('n'), 'SOLVED');
});

test('captured URLs expire and identical candidates collapse', () => {
  clearMediaUrls();
  const url = `${ORIGIN}?id=o-abc&itag=140&pot=P`;
  rememberMediaUrl(url, 1_000);

  assert.deepEqual(mediaRequestUrls(url, 1_100), [url]);
  assert.deepEqual(mediaRequestUrls(url, 1_000 + 6 * HOUR), [url]);
});

test('potFor prefers the same stream, then any fresh token for the video', () => {
  clearMediaUrls();
  rememberMediaUrl(`${ORIGIN}?id=o-abc&itag=140&pot=OLD`, 1_000);
  rememberMediaUrl(`${ORIGIN}?id=o-abc&itag=140&pot=NEW`, 2_000);

  assert.equal(potFor(`${ORIGIN}?id=o-abc&itag=140`, 2_100), 'NEW');
  assert.equal(potFor(`${ORIGIN}?id=o-other&itag=136`, 2_100), 'NEW');
  assert.equal(potFor(`${ORIGIN}?id=o-other&itag=136`, 2_000 + 6 * HOUR), null);
});

test('captured data from another video is ignored on the current page', () => {
  clearMediaUrls();
  rememberMediaUrl(`${ORIGIN}?id=o-a&itag=140&pot=P1`, 1_000, 'VIDEO_A');
  rememberMediaUrl(`${ORIGIN}?id=o-b&itag=140&pot=P2`, 1_100, 'VIDEO_B');

  const original = globalThis.location;
  Object.defineProperty(globalThis, 'location', {
    value: { href: 'https://www.youtube.com/watch?v=VIDEO_A' },
    configurable: true,
  });

  try {
    assert.equal(potFor(`${ORIGIN}?id=o-x&itag=136`, 1_200), 'P1');
    assert.equal(capturedUrlFor(`${ORIGIN}?id=o-b&itag=140`, 1_200), null);
  } finally {
    if (original === undefined) delete globalThis.location;
    else globalThis.location = original;
  }
});

test('a token from a SABR request without a stream id is still reused', () => {
  clearMediaUrls();
  rememberMediaUrl(`${ORIGIN}?sabr=1&pot=SABR_TOKEN`, 1_000);
  rememberMediaUrl(`${ORIGIN}?sabr=1&pot=SABR_TOKEN`, 1_050);

  const raw = `${ORIGIN}?id=o-x&itag=136&n=RAW`;
  const urls = mediaRequestUrls(raw, 1_100);
  assert.equal(urls.length, 2);
  assert.equal(urls[0], raw);
  assert.equal(new URL(urls[1]).searchParams.get('pot'), 'SABR_TOKEN');

  // The same token seen twice must not grow the capture list.
  clearMediaUrls();
});

test('formats that share a video-level id are kept apart', () => {
  clearMediaUrls();
  rememberMediaUrl(
    `${ORIGIN}?id=o-shared&itag=140&mime=audio%2Fmp4&n=AUDIO`,
    1_000,
  );
  rememberMediaUrl(
    `${ORIGIN}?id=o-shared&itag=136&mime=video%2Fmp4&n=VIDEO`,
    1_100,
  );

  // googlevideo gives every format of a video the same `id`, so the id alone
  // must never select a stream: it would hand back the audio URL for video.
  const video = capturedUrlFor(
    `${ORIGIN}?id=o-shared&itag=136&mime=video%2Fmp4&n=RAW`,
    1_200,
  );
  const audio = capturedUrlFor(
    `${ORIGIN}?id=o-shared&itag=140&mime=audio%2Fmp4&n=RAW`,
    1_200,
  );

  assert.equal(new URL(video).searchParams.get('n'), 'VIDEO');
  assert.equal(new URL(audio).searchParams.get('n'), 'AUDIO');
});

test('a SABR request URL is reused only for its token', () => {
  clearMediaUrls();
  rememberMediaUrl(
    `${ORIGIN}?id=o-shared&itag=136&mime=video%2Fmp4&sabr=1&pot=SABR`,
    1_000,
  );

  const raw = `${ORIGIN}?id=o-shared&itag=136&mime=video%2Fmp4&n=RAW`;
  assert.equal(capturedUrlFor(raw, 1_100), null);
  assert.equal(potFor(raw, 1_100), 'SABR');
});

test('applyPot appends or replaces pot and keeps the other parameters', () => {
  const withPot = new URL(applyPot(`${ORIGIN}?id=o-abc&itag=136`, 'T='));
  assert.equal(withPot.searchParams.get('pot'), 'T=');
  assert.equal(withPot.searchParams.get('itag'), '136');

  const replaced = new URL(applyPot(`${ORIGIN}?id=o-abc&pot=OLD`, 'NEW'));
  assert.equal(replaced.searchParams.get('pot'), 'NEW');
  assert.equal(replaced.searchParams.getAll('pot').length, 1);

  assert.equal(applyPot(ORIGIN, ''), ORIGIN);
  assert.equal(applyPot(ORIGIN, null), ORIGIN);
});
