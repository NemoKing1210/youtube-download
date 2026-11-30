import test from 'node:test';
import assert from 'node:assert/strict';

import { downloadMerged } from '../src/features/video.js';
import { ERR } from '../src/core/constants.js';
import { configureLocale } from '../src/i18n/index.js';
import { DEFAULT_SETTINGS } from '../src/core/settings.js';

configureLocale('en');

const realSetTimeout = globalThis.setTimeout;

/**
 * A progressive row exists to deliver one chosen audio language. When that
 * track is refused, the video must not be downloaded at all: saving it with
 * the original audio would silently switch the language the user asked for.
 */
test('an unavailable dub stops before the video is downloaded', async () => {
  const original = {
    GM_xmlhttpRequest: globalThis.GM_xmlhttpRequest,
    fetch: globalThis.fetch,
  };

  const requested = [];

  globalThis.GM_xmlhttpRequest = (options) => {
    requested.push(options.url);

    // The player endpoints answer without streaming data; the audio is
    // refused on every attempt.
    const reply = options.url.startsWith('https://audio.test/')
      ? { status: 403, responseHeaders: '', response: 'denied' }
      : { status: 200, responseHeaders: 'content-type: application/json', response: '{}' };

    realSetTimeout(() => options.onload(reply), 0);
    return { abort() {} };
  };

  // The page fetch is another path to the refused stream; it is refused too.
  globalThis.fetch = () =>
    Promise.resolve({
      ok: false,
      status: 403,
      headers: { get: () => '' },
      text: async () => 'denied',
    });

  try {
    await assert.rejects(
      downloadMerged(
        {
          videoId: 'dQw4w9WgXcQ',
          title: 'A/B: C',
          settings: { ...DEFAULT_SETTINGS },
        },
        {
          video: {
            itag: 18,
            mimeType: 'video/mp4; codecs="avc1.42001E, mp4a.40.2"',
            height: 360,
            url: 'https://video.test/18',
            contentLength: 6,
          },
          audio: {
            itag: 140,
            mimeType: 'audio/mp4; codecs="mp4a.40.2"',
            url: 'https://audio.test/140',
            contentLength: 0,
            audioTrack: { id: 'en-US.4', displayName: 'English (US)' },
          },
        },
        {},
        { height: 360, quality: '360p', requireAudioTrack: true },
      ),
      (error) =>
        error.code === ERR.TRACK &&
        error.cause?.status === 403,
    );

    assert.ok(
      requested.some((url) => url.startsWith('https://audio.test/')),
      'the chosen dub was attempted',
    );
    assert.deepEqual(
      requested.filter((url) => url.startsWith('https://video.test/')),
      [],
      'the video must not be requested after the track was refused',
    );
  } finally {
    if (original.GM_xmlhttpRequest === undefined) delete globalThis.GM_xmlhttpRequest;
    else globalThis.GM_xmlhttpRequest = original.GM_xmlhttpRequest;
    globalThis.fetch = original.fetch;
  }
});
