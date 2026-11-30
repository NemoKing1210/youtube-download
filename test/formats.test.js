import test from 'node:test';
import assert from 'node:assert/strict';

import {
  parseVideoId,
  getPageDescriptor,
  resolveStreamUrl,
  selectProgressiveFormats,
  selectAdaptivePair,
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
