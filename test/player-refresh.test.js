import test from 'node:test';
import assert from 'node:assert/strict';

import {
  FALLBACK_CLIENTS,
  alternateCookieModes,
  buildAlternateRequest,
  clearPlayerCache,
  countPlayableVideoFormats,
  ensurePlayableStreamingData,
  needsAlternateStreamingData,
  pickAdaptivePairFormats,
  pickPlayableUrl,
} from '../src/core/player.js';

const avc = (itag, height, url, extra = {}) => ({
  itag,
  mimeType: 'video/mp4; codecs="avc1.4d401f"',
  height,
  url,
  ...extra,
});

test('countPlayableVideoFormats ignores stubs and ciphered streams', () => {
  assert.equal(countPlayableVideoFormats(null), 0);
  assert.equal(
    countPlayableVideoFormats({
      formats: [{ itag: 18, mimeType: 'video/mp4', height: 360, signatureCipher: 'x' }],
      adaptiveFormats: [
        { itag: 136, mimeType: 'video/mp4; codecs="avc1.4d401f"', height: 720 },
        { itag: 140, mimeType: 'audio/mp4', url: 'https://example.test/a' },
      ],
    }),
    0,
  );
  assert.equal(
    countPlayableVideoFormats({
      adaptiveFormats: [avc(136, 720, 'https://example.test/136')],
    }),
    1,
  );
});

test('pickPlayableUrl returns the exact itag from a refreshed response', () => {
  const streamingData = {
    formats: [],
    adaptiveFormats: [
      avc(137, 1080, 'https://example.test/137'),
      avc(136, 720, 'https://example.test/136'),
    ],
  };

  assert.equal(
    pickPlayableUrl(streamingData, {
      itag: 136,
      mimeType: 'video/mp4; codecs="avc1.4d401f"',
      height: 720,
    }),
    'https://example.test/136',
  );
});

test('pickPlayableUrl skips ciphered formats and non-avc containers at the same height', () => {
  const streamingData = {
    formats: [],
    adaptiveFormats: [
      { ...avc(136, 720, undefined), signatureCipher: 's=abc' },
      avc(135, 480, 'https://example.test/135'),
      {
        itag: 247,
        mimeType: 'video/webm; codecs="vp9"',
        height: 720,
        url: 'https://example.test/247',
      },
    ],
  };

  assert.equal(
    pickPlayableUrl(streamingData, {
      itag: 136,
      mimeType: 'video/mp4; codecs="avc1.4d401f"',
      height: 720,
    }),
    null,
  );

  assert.equal(
    pickPlayableUrl(streamingData, {
      mimeType: 'video/mp4; codecs="avc1.4d401f"',
      height: 480,
    }),
    'https://example.test/135',
  );
});

test('pickPlayableUrl finds an audio track by container, not by stale itag', () => {
  const streamingData = {
    adaptiveFormats: [
      {
        itag: 251,
        mimeType: 'audio/webm; codecs="opus"',
        bitrate: 160000,
        url: 'https://example.test/251',
      },
      {
        itag: 140,
        mimeType: 'audio/mp4; codecs="mp4a.40.2"',
        bitrate: 128000,
        url: 'https://example.test/140',
      },
    ],
  };

  assert.equal(
    pickPlayableUrl(streamingData, {
      itag: 139,
      mimeType: 'audio/mp4; codecs="mp4a.40.2"',
    }),
    'https://example.test/140',
  );
});

test('pickPlayableUrl keeps the chosen audio track when itags collide', () => {
  const streamingData = {
    adaptiveFormats: [
      {
        itag: 140,
        mimeType: 'audio/mp4; codecs="mp4a.40.2"',
        url: 'https://example.test/140-en',
        audioTrack: { id: 'en-US.4', displayName: 'English (US)' },
      },
      {
        itag: 140,
        mimeType: 'audio/mp4; codecs="mp4a.40.2"',
        url: 'https://example.test/140-de',
        audioTrack: { id: 'de.2', displayName: 'German' },
      },
    ],
  };

  assert.equal(
    pickPlayableUrl(streamingData, {
      itag: 140,
      mimeType: 'audio/mp4; codecs="mp4a.40.2"',
      audioTrackId: 'de.2',
    }),
    'https://example.test/140-de',
  );
});

test('pickPlayableUrl refuses another language audio track', () => {
  const streamingData = {
    adaptiveFormats: [
      {
        itag: 139,
        mimeType: 'audio/mp4; codecs="mp4a.40.5"',
        bitrate: 48000,
        url: 'https://example.test/139-en',
        audioTrack: { id: 'en-US.4', displayName: 'English (US)' },
      },
    ],
  };

  assert.equal(
    pickPlayableUrl(streamingData, {
      itag: 140,
      mimeType: 'audio/mp4; codecs="mp4a.40.2"',
      audioTrackId: 'de.2',
    }),
    null,
  );
});

test('the token-free TV client is tried before token-gated clients', () => {
  assert.equal(FALLBACK_CLIENTS[0].key, 'tv');
  assert.equal(FALLBACK_CLIENTS[0].context.client.clientName, 'TVHTML5');

  // Clients whose media URLs require a PO token cannot produce a working
  // URL here: the page's web token is not valid for another platform.
  const names = FALLBACK_CLIENTS.map((client) => client.context.client.clientName);
  assert.equal(names.includes('TVHTML5_SIMPLY_EMBEDDED_PLAYER'), false);
  assert.equal(names.includes('TVHTML5_SIMPLY'), false);
  assert.equal(names.includes('WEB_EMBEDDED_PLAYER'), false);
});

test('fallback clients that still return direct URLs are present', () => {
  const names = FALLBACK_CLIENTS.map((client) => client.context.client.clientName);
  for (const name of ['ANDROID_VR', 'VISIONOS', 'IOS_PRODUCER']) {
    assert.ok(names.includes(name), `${name} should be a fallback client`);
  }
});

test('cookie-less fallback clients are asked without the session first', () => {
  const byKey = (key) => FALLBACK_CLIENTS.find((client) => client.key === key);

  // TVHTML5 is the only client that uses the session; yt-dlp sends no
  // cookies for the mobile clients, and with cookies YouTube can answer
  // them with SABR stubs instead of direct URLs.
  assert.deepEqual(alternateCookieModes(byKey('tv')), [false, true]);
  assert.deepEqual(alternateCookieModes(byKey('android-vr')), [true, false]);
  assert.deepEqual(alternateCookieModes(byKey('visionos')), [true, false]);
  assert.deepEqual(alternateCookieModes(byKey('ios-producer')), [true, false]);
});

test('each fallback request identifies its client', () => {
  const [client] = FALLBACK_CLIENTS;
  const request = buildAlternateRequest(client, { videoId: 'abc', apiKey: 'KEY' });

  assert.match(request.url, /\/youtubei\/v1\/player\?/);
  assert.match(request.url, /key=KEY/);
  assert.equal(request.headers['X-YouTube-Client-Name'], '7');
  assert.equal(
    request.headers['X-YouTube-Client-Version'],
    client.context.client.clientVersion,
  );
  // A userscript manager may refuse to replace the browser's User-Agent, so
  // the client identity travels in the JSON context only.
  assert.equal('User-Agent' in request.headers, false);

  const body = JSON.parse(request.body);
  assert.equal(body.videoId, 'abc');
  assert.equal(body.context.client.clientName, 'TVHTML5');
  assert.equal(body.context.client.userAgent, client.context.client.userAgent);
  assert.equal(body.contentCheckOk, true);
  assert.equal(body.racyCheckOk, true);
});

test('the page visitor id is attached to fallback requests', () => {
  const request = buildAlternateRequest(FALLBACK_CLIENTS[0], {
    videoId: 'abc',
    apiKey: 'KEY',
    visitorData: 'VISITOR',
  });

  assert.equal(request.headers['X-Goog-Visitor-Id'], 'VISITOR');
  assert.equal(JSON.parse(request.body).context.client.visitorData, 'VISITOR');

  const without = buildAlternateRequest(FALLBACK_CLIENTS[0], {
    videoId: 'abc',
    apiKey: 'KEY',
  });
  assert.equal('X-Goog-Visitor-Id' in without.headers, false);
  assert.equal('visitorData' in JSON.parse(without.body).context.client, false);
});

test('pickPlayableUrl never substitutes another resolution for a video', () => {
  const streamingData = {
    adaptiveFormats: [avc(135, 480, 'https://example.test/135')],
  };

  // A refreshed URL at a different height would be saved under the quality
  // the user picked: refuse instead of silently downgrading.
  assert.equal(
    pickPlayableUrl(streamingData, {
      itag: 136,
      mimeType: 'video/mp4; codecs="avc1.4d401f"',
      height: 720,
    }),
    null,
  );
  assert.equal(
    pickPlayableUrl(streamingData, {
      mimeType: 'video/mp4; codecs="avc1.4d401f"',
      height: 480,
    }),
    'https://example.test/135',
  );
});

test('pickPlayableUrl returns null when the refreshed response has nothing usable', () => {
  assert.equal(
    pickPlayableUrl(
      { adaptiveFormats: [{ itag: 136, mimeType: 'video/mp4; codecs="avc1"', height: 720 }] },
      { itag: 136, mimeType: 'video/mp4; codecs="avc1"', height: 720 },
    ),
    null,
  );
  assert.equal(pickPlayableUrl(null, { itag: 18 }), null);
});

test('pickPlayableUrl does not replace a muxed stream with a video-only one', () => {
  // Progressive itag 18 carries both tracks. A refreshed URL must also be a
  // muxed stream: handing back a video-only 360p track would save a file
  // without sound under the name of the progressive download.
  const streamingData = {
    adaptiveFormats: [avc(134, 360, 'https://example.test/134')],
  };

  assert.equal(
    pickPlayableUrl(streamingData, {
      itag: 18,
      mimeType: 'video/mp4; codecs="avc1.42001E, mp4a.40.2"',
      height: 360,
    }),
    null,
  );

  assert.equal(
    pickPlayableUrl(streamingData, {
      mimeType: 'video/mp4; codecs="avc1.42001E"',
      height: 360,
    }),
    'https://example.test/134',
  );
});

test('pickAdaptivePairFormats returns an avc1 video and the best mp4a audio', () => {
  const streamingData = {
    adaptiveFormats: [
      avc(137, 1080, 'https://example.test/137'),
      avc(136, 720, 'https://example.test/136'),
      avc(134, 360, 'https://example.test/134'),
      {
        itag: 139,
        mimeType: 'audio/mp4; codecs="mp4a.40.5"',
        bitrate: 48000,
        url: 'https://example.test/139',
      },
      {
        itag: 140,
        mimeType: 'audio/mp4; codecs="mp4a.40.2"',
        bitrate: 128000,
        url: 'https://example.test/140',
      },
      {
        itag: 251,
        mimeType: 'audio/webm; codecs="opus"',
        bitrate: 160000,
        url: 'https://example.test/251',
      },
    ],
  };

  const pair = pickAdaptivePairFormats(streamingData, 360);
  assert.equal(pair.video.url, 'https://example.test/134');
  assert.equal(pair.audio.url, 'https://example.test/140');
});

test('pickAdaptivePairFormats puts the preferred language audio first', () => {
  const audio = (id, name, url) => ({
    itag: 140,
    mimeType: 'audio/mp4; codecs="mp4a.40.2"',
    bitrate: 128000,
    url,
    audioTrack: { id, displayName: name },
  });

  const pair = pickAdaptivePairFormats(
    {
      adaptiveFormats: [
        avc(136, 720, 'https://example.test/136'),
        audio('en-US.4', 'English (US)', 'https://example.test/140-en'),
        audio('de.2', 'German', 'https://example.test/140-de'),
      ],
    },
    720,
    'de',
  );

  assert.equal(pair.audio.url, 'https://example.test/140-de');
  assert.equal(pair.audios.length, 2);
});

test('pickAdaptivePairFormats needs both tracks at the requested height', () => {
  assert.equal(
    pickAdaptivePairFormats(
      { adaptiveFormats: [avc(136, 720, 'https://example.test/136')] },
      360,
    ),
    null,
  );
  assert.equal(pickAdaptivePairFormats(null, 360), null);

  const best = pickAdaptivePairFormats(
    {
      adaptiveFormats: [
        avc(136, 720, 'https://example.test/136'),
        { itag: 140, mimeType: 'audio/mp4; codecs="mp4a.40.2"', url: 'https://example.test/140' },
      ],
    },
    0,
  );
  assert.equal(best.video.url, 'https://example.test/136');
  assert.equal(best.audio.url, 'https://example.test/140');
});

const progressive360 = {
  itag: 18,
  mimeType: 'video/mp4; codecs="avc1.42001E, mp4a.40.2"',
  height: 360,
  url: 'https://example.test/18',
};

const audio140 = {
  itag: 140,
  mimeType: 'audio/mp4; codecs="mp4a.40.2"',
  url: 'https://example.test/140',
};

test('needsAlternateStreamingData asks for help when a quality is still missing', () => {
  // 360p plays while 720p exists only as a SABR stub: another client may sign it.
  assert.equal(
    needsAlternateStreamingData({
      formats: [progressive360],
      adaptiveFormats: [avc(136, 720, undefined)],
    }),
    true,
  );

  // A signed 720p video and AAC audio mean nothing is missing.
  assert.equal(
    needsAlternateStreamingData({
      formats: [progressive360],
      adaptiveFormats: [avc(136, 720, 'https://example.test/136'), audio140],
    }),
    false,
  );

  // A 360p-only video is complete, so no request is wasted on it.
  assert.equal(
    needsAlternateStreamingData({
      formats: [progressive360],
      adaptiveFormats: [avc(134, 360, 'https://example.test/134')],
    }),
    false,
  );

  // Audio-only and stub-only responses still need a video track.
  assert.equal(needsAlternateStreamingData({ adaptiveFormats: [audio140] }), true);
  assert.equal(needsAlternateStreamingData(null), false);
});

/**
 * Run `body` with a fake fallback endpoint. Every request gets `response`,
 * and the calls are recorded so a test can assert whether a client was asked.
 */
async function withAlternateClient(response, body) {
  const originalGM = globalThis.GM_xmlhttpRequest;
  const originalWindow = globalThis.window;
  const requests = [];

  globalThis.window = { ytcfg: { get: () => undefined } };
  globalThis.GM_xmlhttpRequest = (options) => {
    requests.push(JSON.parse(options.data));
    options.onload({
      status: 200,
      responseHeaders: '',
      response: JSON.stringify(response),
    });
    return { abort() {} };
  };

  clearPlayerCache();
  try {
    return await body(requests);
  } finally {
    clearPlayerCache();
    if (originalGM === undefined) delete globalThis.GM_xmlhttpRequest;
    else globalThis.GM_xmlhttpRequest = originalGM;
    if (originalWindow === undefined) delete globalThis.window;
    else globalThis.window = originalWindow;
  }
}

test('a playable page response is merged with a fallback client, not replaced', async () => {
  const response = {
    streamingData: {
      formats: [],
      adaptiveFormats: [avc(136, 720, 'https://example.test/136'), audio140],
    },
  };

  await withAlternateClient(response, async (requests) => {
    const page = {
      formats: [progressive360],
      adaptiveFormats: [avc(136, 720, undefined)],
    };

    const merged = await ensurePlayableStreamingData('vid-merge', page);

    // The first client already returns a complete 720p pair, so the menu is
    // not delayed by asking the rest.
    assert.equal(requests.length, 1);
    // The working 360p row survives; the 720p track gains a signed URL.
    assert.ok(merged.formats.some((format) => format.itag === 18));
    assert.ok(
      merged.adaptiveFormats.some(
        (format) =>
          format.itag === 136 && format.url === 'https://example.test/136',
      ),
    );
  });
});

test('a complete page response does not ask other clients', async () => {
  await withAlternateClient({ streamingData: {} }, async (requests) => {
    const page = {
      formats: [progressive360],
      adaptiveFormats: [avc(136, 720, 'https://example.test/136'), audio140],
    };

    const result = await ensurePlayableStreamingData('vid-complete', page);

    assert.equal(requests.length, 0);
    assert.equal(result, page);
  });
});

test('a page response without direct urls is still replaced by a fallback one', async () => {
  const response = {
    streamingData: {
      formats: [],
      adaptiveFormats: [avc(136, 720, 'https://example.test/136'), audio140],
    },
  };

  await withAlternateClient(response, async (requests) => {
    const page = {
      formats: [{ ...progressive360, url: undefined, signatureCipher: 's=abc' }],
      adaptiveFormats: [avc(136, 720, undefined)],
    };

    const result = await ensurePlayableStreamingData('vid-stub', page);

    assert.equal(requests.length, 1);
    assert.notEqual(result, page);
    assert.equal(result.formats.length, 0);
    assert.ok(
      result.adaptiveFormats.some(
        (format) =>
          format.itag === 136 && format.url === 'https://example.test/136',
      ),
    );
  });
});
