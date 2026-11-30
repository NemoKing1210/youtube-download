import test from 'node:test';
import assert from 'node:assert/strict';

import {
  parseVideoId,
  getPageDescriptor,
  resolveStreamUrl,
  selectProgressiveFormats,
  selectProgressiveGroups,
  selectAdaptivePair,
  selectAdaptivePairs,
  selectAdaptiveAudioTracks,
  selectAudioTrackChoices,
  maxVideoHeight,
  maxPlayableHeight,
  mergeStreamingData,
  pickAudioFormat,
  pickThumbnail,
  thumbnailCandidates,
  formatOptionLabel,
} from '../src/utils/formats.js';

const ID = 'dQw4w9WgXcQ';

const streamingData = {
  formats: [
    {
      itag: 18,
      mimeType: 'video/mp4; codecs="avc1.42001E, mp4a.40.2"',
      height: 360,
      qualityLabel: '360p',
      url: 'https://example.test/18',
    },
    {
      itag: 22,
      mimeType: 'video/mp4; codecs="avc1.64001F, mp4a.40.2"',
      height: 720,
      qualityLabel: '720p',
      url: 'https://example.test/22',
      contentLength: '1000',
    },
    {
      itag: 43,
      mimeType: 'video/webm; codecs="vp8, vorbis"',
      height: 360,
      qualityLabel: '360p',
      url: 'https://example.test/43',
    },
  ],
  adaptiveFormats: [
    {
      itag: 137,
      mimeType: 'video/mp4; codecs="avc1.640028"',
      height: 1080,
      qualityLabel: '1080p',
      url: 'https://example.test/137',
      contentLength: '3000',
    },
    {
      itag: 136,
      mimeType: 'video/mp4; codecs="avc1.4d401f"',
      height: 720,
      qualityLabel: '720p',
      url: 'https://example.test/136',
      bitrate: 2000000,
      contentLength: '2000',
    },
    {
      itag: 247,
      mimeType: 'video/webm; codecs="vp9"',
      height: 720,
      qualityLabel: '720p',
      url: 'https://example.test/247',
      bitrate: 1500000,
    },
    {
      itag: 140,
      mimeType: 'audio/mp4; codecs="mp4a.40.2"',
      url: 'https://example.test/140',
      bitrate: 128000,
      contentLength: '500',
    },
    {
      itag: 251,
      mimeType: 'audio/webm; codecs="opus"',
      url: 'https://example.test/251',
      bitrate: 160000,
    },
    {
      itag: 135,
      mimeType: 'video/mp4; codecs="avc1.4d401e"',
      height: 480,
      qualityLabel: '480p',
      signatureCipher: 's=abc&sp=sig&url=https%3A%2F%2Fexample.test%2F135',
    },
  ],
};

test('parseVideoId understands watch, shorts, youtu.be, embed and live URLs', () => {
  assert.equal(parseVideoId(`https://www.youtube.com/watch?v=${ID}&t=42`), ID);
  assert.equal(parseVideoId(`https://www.youtube.com/shorts/${ID}`), ID);
  assert.equal(parseVideoId(`https://youtu.be/${ID}?si=x`), ID);
  assert.equal(parseVideoId(`https://www.youtube.com/embed/${ID}`), ID);
  assert.equal(parseVideoId(`https://www.youtube.com/live/${ID}`), ID);
  assert.equal(parseVideoId('/watch?v=' + ID), ID);
  assert.equal(parseVideoId('https://www.youtube.com/feed/subscriptions'), null);
});

test('getPageDescriptor classifies pages and extracts the video id', () => {
  assert.deepEqual(getPageDescriptor(`https://www.youtube.com/watch?v=${ID}`), {
    kind: 'watch',
    videoId: ID,
  });
  assert.deepEqual(getPageDescriptor(`https://www.youtube.com/shorts/${ID}`), {
    kind: 'shorts',
    videoId: ID,
  });
  assert.deepEqual(getPageDescriptor(`https://www.youtube.com/live/${ID}`), {
    kind: 'live',
    videoId: ID,
  });
  assert.deepEqual(getPageDescriptor('https://www.youtube.com/'), {
    kind: 'other',
    videoId: null,
  });
});

test('resolveStreamUrl returns direct urls and refuses signature ciphers', () => {
  assert.equal(resolveStreamUrl({ url: 'https://example.test/direct' }), 'https://example.test/direct');
  assert.equal(
    resolveStreamUrl({ signatureCipher: 's=abc&sp=sig&url=https%3A%2F%2Fexample.test%2F135' }),
    null,
  );
  assert.equal(resolveStreamUrl({}), null);
});

test('selectProgressiveFormats keeps muxed formats up to 720p, highest first', () => {
  const formats = selectProgressiveFormats(streamingData, 720);
  assert.deepEqual(
    formats.map((format) => format.itag),
    [22, 18, 43],
  );
  assert.ok(formats.every((format) => format.height <= 720));
});

function progressiveDub(displayName, id, url, extra = {}) {
  return {
    itag: 18,
    mimeType: 'video/mp4; codecs="avc1.42001E, mp4a.40.2"',
    height: 360,
    qualityLabel: '360p',
    url,
    contentLength: '900',
    audioTrack: { displayName, id, audioIsDefault: id === 'en-US.4' },
    ...extra,
  };
}

test('selectProgressiveGroups folds dubbed files of one height into one row', () => {
  const groups = selectProgressiveGroups(
    {
      formats: [
        progressiveDub('English (US)', 'en-US.4', 'https://example.test/18-en'),
        progressiveDub('German', 'de.2', 'https://example.test/18-de'),
      ],
    },
    720,
    'de',
  );

  assert.equal(groups.length, 1);
  assert.equal(groups[0].height, 360);
  assert.equal(groups[0].container, 'mp4');
  assert.deepEqual(
    groups[0].tracks.map((track) => track.id),
    ['de.2', 'en-US.4'],
  );
  assert.equal(groups[0].format.url, 'https://example.test/18-de');
});

test('selectProgressiveGroups keeps mp4 and webm rows apart', () => {
  const groups = selectProgressiveGroups(
    {
      formats: [
        progressiveDub('English (US)', 'en-US.4', 'https://example.test/18-en'),
        {
          itag: 43,
          mimeType: 'video/webm; codecs="vp8, vorbis"',
          height: 360,
          qualityLabel: '360p',
          url: 'https://example.test/43',
        },
      ],
    },
    720,
  );

  assert.deepEqual(
    groups.map((group) => group.container),
    ['mp4', 'webm'],
  );
  assert.equal(groups[1].tracks.length, 1);
  assert.equal(groups[1].tracks[0].label, '');
});

test('selectProgressiveGroups keeps the best playable file per track', () => {
  const groups = selectProgressiveGroups(
    {
      formats: [
        progressiveDub('German', 'de.2', undefined, {
          itag: 18,
          signatureCipher: 's=abc&sp=sig&url=https%3A%2F%2Fexample.test%2F18-de',
        }),
        progressiveDub('German', 'de.2', 'https://example.test/18-de-hd', {
          bitrate: 1000000,
          contentLength: '1200',
        }),
        progressiveDub('German', 'de.2', 'https://example.test/18-de-sd', {
          bitrate: 500000,
        }),
      ],
    },
    720,
  );

  assert.equal(groups.length, 1);
  assert.equal(groups[0].tracks.length, 1);
  assert.equal(groups[0].format.url, 'https://example.test/18-de-hd');
});

test('selectAdaptivePair prefers avc1 video and m4a audio below the cap', () => {
  const pair = selectAdaptivePair(streamingData, 720);
  assert.ok(pair);
  assert.equal(pair.video.itag, 136);
  assert.equal(pair.audio.itag, 140);
});

test('selectAdaptivePair returns null when the video codec cannot be remuxed', () => {
  const webmOnly = {
    adaptiveFormats: [
      { itag: 247, mimeType: 'video/webm; codecs="vp9"', height: 720, url: 'https://example.test/247' },
      { itag: 251, mimeType: 'audio/webm; codecs="opus"', url: 'https://example.test/251' },
    ],
  };
  assert.equal(selectAdaptivePair(webmOnly, 720), null);
});

test('selectAdaptivePair prefers directly downloadable tracks over ciphered ones', () => {
  const mixed = {
    adaptiveFormats: [
      {
        itag: 136,
        mimeType: 'video/mp4; codecs="avc1.4d401f"',
        height: 720,
        signatureCipher: 's=abc&sp=sig&url=https%3A%2F%2Fexample.test%2F136',
      },
      {
        itag: 135,
        mimeType: 'video/mp4; codecs="avc1.4d401e"',
        height: 480,
        url: 'https://example.test/135',
      },
      {
        itag: 139,
        mimeType: 'audio/mp4; codecs="mp4a.40.2"',
        bitrate: 48000,
        signatureCipher: 's=abc&sp=sig&url=https%3A%2F%2Fexample.test%2F139',
      },
      {
        itag: 140,
        mimeType: 'audio/mp4; codecs="mp4a.40.2"',
        bitrate: 128000,
        url: 'https://example.test/140',
      },
    ],
  };

  const pair = selectAdaptivePair(mixed, 720);
  assert.ok(pair);
  assert.equal(pair.video.itag, 135);
  assert.equal(pair.audio.itag, 140);
  assert.equal(pickAudioFormat(mixed).itag, 140);
});

test('pickAudioFormat prefers m4a and returns null when there is no audio', () => {
  assert.equal(pickAudioFormat(streamingData).itag, 140);
  assert.equal(pickAudioFormat({ formats: [] }), null);
});

const audioEnglish = {
  itag: 140,
  mimeType: 'audio/mp4; codecs="mp4a.40.2"',
  bitrate: 128000,
  url: 'https://example.test/140-en',
  audioTrack: { displayName: 'English (US)', id: 'en-US.4', audioIsDefault: true },
};

const audioGerman = {
  itag: 140,
  mimeType: 'audio/mp4; codecs="mp4a.40.2"',
  bitrate: 128000,
  url: 'https://example.test/140-de',
  audioTrack: { displayName: 'German', id: 'de.2', audioIsDefault: false },
};

test('selectAdaptiveAudioTracks groups formats by track and keeps the best one', () => {
  const tracks = selectAdaptiveAudioTracks(
    {
      adaptiveFormats: [
        audioEnglish,
        {
          ...audioEnglish,
          itag: 139,
          bitrate: 48000,
          url: 'https://example.test/139-en',
        },
        audioGerman,
      ],
    },
    'en',
  );

  assert.equal(tracks.length, 2);
  assert.equal(tracks[0].id, 'en-US.4');
  assert.equal(tracks[0].format.itag, 140);
  assert.equal(tracks[1].id, 'de.2');
});

test('selectAdaptiveAudioTracks puts the user language first, then the default track', () => {
  const tracks = selectAdaptiveAudioTracks(
    { adaptiveFormats: [audioEnglish, audioGerman] },
    'de',
  );

  assert.deepEqual(
    tracks.map((track) => track.id),
    ['de.2', 'en-US.4'],
  );
  assert.equal(tracks[1].isDefault, true);

  const audioPortuguese = {
    ...audioGerman,
    url: 'https://example.test/140-pt',
    audioTrack: { displayName: 'Portuguese (Brazil)', id: 'pt-BR.2' },
  };
  assert.equal(
    selectAdaptiveAudioTracks(
      { adaptiveFormats: [audioEnglish, audioPortuguese] },
      'pt',
    )[0].id,
    'pt-BR.2',
  );
});

test('selectAdaptiveAudioTracks keeps formats without metadata as one track', () => {
  const tracks = selectAdaptiveAudioTracks({
    adaptiveFormats: [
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
    ],
  });

  assert.equal(tracks.length, 1);
  assert.equal(tracks[0].format.itag, 140);
});

test('selectAudioTrackChoices keeps metadata tracks even without a direct url', () => {
  const tracks = selectAudioTrackChoices(
    {
      adaptiveFormats: [
        { ...audioEnglish, url: undefined, signatureCipher: 's=a&sp=b' },
        { ...audioGerman, url: undefined, signatureCipher: 's=a&sp=b' },
      ],
    },
    'de',
  );

  assert.deepEqual(
    tracks.map((track) => track.id),
    ['de.2', 'en-US.4'],
  );
  assert.equal(tracks[0].label, 'German');
});

test('selectAudioTrackChoices ignores formats without track metadata', () => {
  const tracks = selectAudioTrackChoices({
    adaptiveFormats: [
      {
        itag: 140,
        mimeType: 'audio/mp4; codecs="mp4a.40.2"',
        bitrate: 128000,
        url: 'https://example.test/140',
      },
    ],
  });

  assert.equal(tracks.length, 0);
});

test('selectAdaptivePair exposes every audio track and prefers the user language', () => {
  const pair = selectAdaptivePair(
    { adaptiveFormats: [audioEnglish, audioGerman] },
    720,
    'de',
  );

  // No video in this fixture.
  assert.equal(pair, null);

  const withVideo = selectAdaptivePair(
    {
      adaptiveFormats: [
        {
          itag: 136,
          mimeType: 'video/mp4; codecs="avc1.4d401f"',
          height: 720,
          url: 'https://example.test/136',
        },
        audioEnglish,
        audioGerman,
      ],
    },
    720,
    'de',
  );

  assert.equal(withVideo.audio.url, audioGerman.url);
  assert.equal(withVideo.audios.length, 2);
});

test('pickThumbnail picks the largest available thumbnail', () => {
  assert.deepEqual(
    pickThumbnail([
      { url: 'https://i.ytimg.com/vi/x/default.jpg', width: 120, height: 90 },
      { url: 'https://i.ytimg.com/vi/x/maxresdefault.jpg', width: 1280, height: 720 },
    ]),
    { url: 'https://i.ytimg.com/vi/x/maxresdefault.jpg', width: 1280, height: 720 },
  );
  assert.equal(pickThumbnail([]), null);
  assert.equal(pickThumbnail(undefined), null);
});

test('thumbnailCandidates lists YouTube thumbnail sizes from best to worst', () => {
  const urls = thumbnailCandidates(ID);
  assert.equal(urls.length, 5);
  assert.equal(urls[0], `https://i.ytimg.com/vi/${ID}/maxresdefault.jpg`);
  assert.equal(urls.at(-1), `https://i.ytimg.com/vi/${ID}/default.jpg`);
});

test('formatOptionLabel describes quality, container and size', () => {
  assert.equal(
    formatOptionLabel({
      qualityLabel: '720p',
      mimeType: 'video/mp4; codecs="avc1.4d401f"',
      contentLength: 5 * 1024 * 1024,
    }),
    '720p · MP4 · 5.0 MB',
  );
  assert.equal(
    formatOptionLabel({ qualityLabel: '360p', mimeType: 'video/webm; codecs="vp8"' }),
    '360p · WEBM',
  );
});

test('maxVideoHeight names the best quality the response mentions, capped', () => {
  assert.equal(maxVideoHeight(streamingData, 720), 720);
  assert.equal(maxVideoHeight(streamingData, 480), 480);
  assert.equal(maxVideoHeight({}, 720), 0);
  assert.equal(maxVideoHeight(null, 720), 0);
});

test('maxPlayableHeight only counts tracks that can be downloaded now', () => {
  const audio = {
    itag: 140,
    mimeType: 'audio/mp4; codecs="mp4a.40.2"',
    url: 'https://example.test/140',
  };
  const stub720 = {
    itag: 136,
    mimeType: 'video/mp4; codecs="avc1.4d401f"',
    height: 720,
    signatureCipher: 's=abc&sp=sig&url=https%3A%2F%2Fexample.test%2F136',
  };
  const progressive360 = {
    itag: 18,
    mimeType: 'video/mp4; codecs="avc1.42001E, mp4a.40.2"',
    height: 360,
    url: 'https://example.test/18',
  };

  // 720p is only a ciphered track and the audio has no signed video partner:
  // the best deliverable quality is the muxed 360p file.
  assert.equal(
    maxPlayableHeight(
      { formats: [progressive360], adaptiveFormats: [stub720, audio] },
      720,
    ),
    360,
  );

  // A signed H.264 video and AAC audio at 720p make the merge row possible.
  assert.equal(
    maxPlayableHeight(
      {
        formats: [progressive360],
        adaptiveFormats: [
          { ...stub720, signatureCipher: undefined, url: 'https://example.test/136' },
          audio,
        ],
      },
      720,
    ),
    720,
  );

  // A playable muxed 720p needs no merge at all.
  assert.equal(
    maxPlayableHeight(
      {
        formats: [
          {
            itag: 22,
            mimeType: 'video/mp4; codecs="avc1.64001F, mp4a.40.2"',
            height: 720,
            url: 'https://example.test/22',
          },
        ],
      },
      720,
    ),
    720,
  );
});

test('mergeStreamingData keeps the page response and adds signed tracks', () => {
  const page = {
    formats: [
      {
        itag: 18,
        mimeType: 'video/mp4; codecs="avc1.42001E, mp4a.40.2"',
        height: 360,
        url: 'https://example.test/18',
      },
    ],
    adaptiveFormats: [
      { itag: 136, mimeType: 'video/mp4; codecs="avc1.4d401f"', height: 720 },
      {
        itag: 140,
        mimeType: 'audio/mp4; codecs="mp4a.40.2"',
        url: 'https://example.test/140-page',
      },
    ],
  };
  const alternate = {
    formats: [],
    adaptiveFormats: [
      {
        itag: 136,
        mimeType: 'video/mp4; codecs="avc1.4d401f"',
        height: 720,
        url: 'https://example.test/136',
      },
      {
        itag: 140,
        mimeType: 'audio/mp4; codecs="mp4a.40.2"',
        url: 'https://example.test/140-alt',
      },
    ],
  };

  const merged = mergeStreamingData(page, alternate);

  assert.equal(merged.formats.length, 1);
  assert.equal(merged.formats[0].url, 'https://example.test/18');
  assert.equal(merged.adaptiveFormats.length, 2);
  assert.equal(
    merged.adaptiveFormats.find((format) => format.itag === 136).url,
    'https://example.test/136',
  );
  // The page's already authorised audio URL is not replaced by another client's.
  assert.equal(
    merged.adaptiveFormats.find((format) => format.itag === 140).url,
    'https://example.test/140-page',
  );

  // Inputs are not mutated.
  assert.equal(page.adaptiveFormats[0].url, undefined);
});

test('mergeStreamingData keeps tracks that only one client signed', () => {
  const page = { adaptiveFormats: [] };
  const videoOnly = {
    adaptiveFormats: [
      {
        itag: 136,
        mimeType: 'video/mp4; codecs="avc1.4d401f"',
        height: 720,
        url: 'https://example.test/136',
      },
    ],
  };
  const audioOnly = {
    adaptiveFormats: [
      {
        itag: 140,
        mimeType: 'audio/mp4; codecs="mp4a.40.2"',
        url: 'https://example.test/140-en',
        audioTrack: { id: 'en-US.4' },
      },
      {
        itag: 140,
        mimeType: 'audio/mp4; codecs="mp4a.40.2"',
        url: 'https://example.test/140-de',
        audioTrack: { id: 'de.2' },
      },
    ],
  };

  const merged = mergeStreamingData(page, videoOnly, audioOnly);

  assert.equal(merged.adaptiveFormats.length, 3);
  assert.deepEqual(
    merged.adaptiveFormats.map((format) => format.audioTrack?.id ?? ''),
    ['', 'en-US.4', 'de.2'],
  );
});

test('selectAdaptivePairs keeps the best H.264 video at every height', () => {
  const pairs = selectAdaptivePairs(
    {
      adaptiveFormats: [
        {
          itag: 137,
          mimeType: 'video/mp4; codecs="avc1.640028"',
          height: 1080,
          url: 'https://example.test/137',
          bitrate: 4000000,
        },
        {
          itag: 136,
          mimeType: 'video/mp4; codecs="avc1.4d401f"',
          height: 720,
          url: 'https://example.test/136',
          bitrate: 2000000,
        },
        {
          itag: 247,
          mimeType: 'video/webm; codecs="vp9"',
          height: 720,
          url: 'https://example.test/247',
          bitrate: 2500000,
        },
        {
          itag: 135,
          mimeType: 'video/mp4; codecs="avc1.4d401e"',
          height: 480,
          url: 'https://example.test/135-low',
          bitrate: 800000,
        },
        {
          itag: 135,
          mimeType: 'video/mp4; codecs="avc1.4d401e"',
          height: 480,
          url: 'https://example.test/135-high',
          bitrate: 1200000,
        },
        {
          itag: 134,
          mimeType: 'video/mp4; codecs="avc1.4d401e"',
          height: 360,
          url: 'https://example.test/134',
          bitrate: 600000,
        },
        {
          itag: 140,
          mimeType: 'audio/mp4; codecs="mp4a.40.2"',
          bitrate: 128000,
          url: 'https://example.test/140',
        },
      ],
    },
    720,
  );

  // 1080p is above the cap and the VP9 track cannot be remuxed.
  assert.deepEqual(
    pairs.map((pair) => pair.video.height),
    [720, 480, 360],
  );
  // Two H.264 tracks share the 480p itag; the higher bitrate wins.
  assert.equal(pairs[1].video.url, 'https://example.test/135-high');
  assert.equal(pairs[0].audio.itag, 140);
});

test('selectAdaptivePairs needs a playable audio track', () => {
  assert.deepEqual(
    selectAdaptivePairs({
      adaptiveFormats: [
        {
          itag: 136,
          mimeType: 'video/mp4; codecs="avc1.4d401f"',
          height: 720,
          url: 'https://example.test/136',
        },
      ],
    }),
    [],
  );
});
