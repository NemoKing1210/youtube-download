import test from 'node:test';
import assert from 'node:assert/strict';

import video, { mapMergeProgress, shouldFallbackToMerge } from '../src/features/video.js';
import { configureLocale } from '../src/i18n/index.js';
import { DEFAULT_SETTINGS } from '../src/core/settings.js';

configureLocale('en');

const base = {
  videoId: 'dQw4w9WgXcQ',
  title: 'A/B: C',
  settings: { ...DEFAULT_SETTINGS },
};

const progressive720 = {
  itag: 22,
  mimeType: 'video/mp4; codecs="avc1.64001F, mp4a.40.2"',
  height: 720,
  qualityLabel: '720p',
  url: 'https://example.test/22',
  contentLength: '1000',
};

const progressive360 = {
  itag: 18,
  mimeType: 'video/mp4; codecs="avc1.42001E, mp4a.40.2"',
  height: 360,
  qualityLabel: '360p',
  url: 'https://example.test/18',
};

const adaptiveVideo720 = {
  itag: 136,
  mimeType: 'video/mp4; codecs="avc1.4d401f"',
  height: 720,
  qualityLabel: '720p',
  url: 'https://example.test/136',
  contentLength: '2000',
};

const adaptiveVideo480 = {
  itag: 135,
  mimeType: 'video/mp4; codecs="avc1.4d401e"',
  height: 480,
  qualityLabel: '480p',
  url: 'https://example.test/135',
  contentLength: '1200',
};

const adaptiveAudio = {
  itag: 140,
  mimeType: 'audio/mp4; codecs="mp4a.40.2"',
  url: 'https://example.test/140',
  contentLength: '500',
};

const audioEnglish = {
  ...adaptiveAudio,
  audioTrack: { displayName: 'English (US)', id: 'en-US.4', audioIsDefault: true },
};

const audioGerman = {
  ...adaptiveAudio,
  url: 'https://example.test/140-de',
  audioTrack: { displayName: 'German', id: 'de.2' },
};

const progressive360English = {
  ...progressive360,
  audioTrack: { displayName: 'English (US)', id: 'en-US.4', audioIsDefault: true },
};

const progressive360German = {
  ...progressive360,
  url: 'https://example.test/18-de',
  audioTrack: { displayName: 'German', id: 'de.2' },
};

function withStreaming(formats, adaptiveFormats) {
  return { ...base, response: { streamingData: { formats, adaptiveFormats } } };
}

test('a progressive 720p stream hides the merge option', () => {
  const items = video.buildItems(withStreaming([progressive720, progressive360], [adaptiveVideo720, adaptiveAudio]));

  const progressive = items.find((item) => item.id === 'video.progressive.22');
  assert.ok(progressive);
  assert.equal(progressive.toastKey, 'toast.videoSaved');
  assert.equal(items.find((item) => item.id.startsWith('video.merge')), undefined);
  assert.equal(
    items.find((item) => item.id === 'video.audio')?.toastKey,
    'toast.audioSaved',
  );
});

test('adaptive-only 720p produces a merge option with an explanation', () => {
  const items = video.buildItems(withStreaming([progressive360], [adaptiveVideo720, adaptiveAudio]));
  const merge = items.find((item) => item.id === 'video.merge.720');

  assert.ok(merge);
  assert.equal(merge.disabled, false);
  assert.match(merge.hint, /merged in your browser/);
  assert.equal(merge.toastKey, 'toast.videoSaved');
});

test('a merge row with one audio track stays a single click', () => {
  const items = video.buildItems(
    withStreaming([progressive360], [adaptiveVideo720, audioEnglish]),
  );
  const merge = items.find((item) => item.id === 'video.merge.720');

  assert.ok(merge);
  assert.equal(merge.choices, undefined);
});

test('a multi-language merge row offers audio tracks with the user language first', () => {
  configureLocale('de');

  const items = video.buildItems(
    withStreaming([progressive360], [adaptiveVideo720, audioEnglish, audioGerman]),
  );
  const merge = items.find((item) => item.id === 'video.merge.720');

  assert.ok(merge);
  assert.equal(merge.choices.length, 2);
  assert.equal(merge.choices[0].label, 'German');
  assert.equal(merge.choices[0].icon, 'audio');
  assert.match(merge.choices[0].hint, /AAC/);
  assert.equal(merge.choices[1].label, 'English (US)');
  assert.equal(merge.toastKey, 'toast.videoSaved');

  configureLocale('en');
});

test('a multi-language progressive row offers its audio tracks', () => {
  configureLocale('de');

  const items = video.buildItems(
    withStreaming([progressive360English, progressive360German], []),
  );

  assert.equal(items.length, 1);
  const progressive = items[0];
  assert.equal(progressive.id, 'video.progressive.18');
  assert.equal(progressive.disabled, false);
  assert.equal(progressive.choices.length, 2);
  assert.equal(progressive.choices[0].label, 'German');
  assert.equal(progressive.choices[0].icon, 'audio');
  assert.equal(progressive.choices[0].toastKey, 'toast.videoSaved');
  assert.equal(progressive.choices[0].disabled, false);
  assert.match(progressive.choices[0].hint, /360p/);
  assert.equal(progressive.choices[1].label, 'English (US)');
  assert.match(progressive.hint, /German.*English/);

  configureLocale('en');
});

test('a progressive row with one audio track stays a single click', () => {
  const items = video.buildItems(
    withStreaming([progressive360], [adaptiveVideo720, audioEnglish]),
  );
  const progressive = items.find((item) => item.id === 'video.progressive.18');

  assert.ok(progressive);
  assert.equal(progressive.choices, undefined);
});

test('a one-file progressive row asks among the adaptive audio languages', () => {
  configureLocale('de');

  const items = video.buildItems(
    withStreaming([progressive360], [adaptiveVideo720, audioEnglish, audioGerman]),
  );
  const progressive = items.find((item) => item.id === 'video.progressive.18');

  assert.ok(progressive);
  assert.equal(progressive.disabled, false);
  assert.equal(progressive.choices.length, 2);
  assert.equal(progressive.choices[0].label, 'German');
  assert.equal(progressive.choices[0].icon, 'audio');
  assert.equal(progressive.choices[0].toastKey, 'toast.videoSaved');
  assert.equal(progressive.choices[0].disabled, false);
  assert.match(progressive.choices[0].hint, /AAC/);
  assert.equal(progressive.choices[1].label, 'English (US)');
  assert.match(progressive.hint, /German.*English/);

  configureLocale('en');
});

test('a progressive row offers tracks whose urls need a refresh', () => {
  configureLocale('de');

  const ciphered = (format) => ({
    ...format,
    url: undefined,
    signatureCipher: 's=abc&sp=sig&url=https%3A%2F%2Fexample.test%2Faudio',
  });

  const items = video.buildItems(
    withStreaming(
      [progressive360],
      [ciphered(audioEnglish), ciphered(audioGerman)],
    ),
  );
  const progressive = items.find((item) => item.id === 'video.progressive.18');

  assert.ok(progressive);
  assert.equal(progressive.choices.length, 2);
  assert.equal(progressive.choices[0].label, 'German');
  assert.equal(progressive.choices[0].disabled, false);

  configureLocale('en');
});

test('a webm progressive row does not offer an unsupported remux', () => {
  const progressiveWebm = {
    itag: 43,
    mimeType: 'video/webm; codecs="vp8, vorbis"',
    height: 360,
    qualityLabel: '360p',
    url: 'https://example.test/43',
  };

  const items = video.buildItems(
    withStreaming([progressiveWebm], [audioEnglish, audioGerman]),
  );
  const progressive = items.find((item) => item.id === 'video.progressive.43');

  assert.ok(progressive);
  assert.equal(progressive.choices, undefined);
  assert.equal(progressive.hint, undefined);
});

test('a progressive row is disabled only when every track is ciphered', () => {
  const cipheredGerman = {
    ...progressive360German,
    url: undefined,
    signatureCipher: 's=abc&sp=sig&url=https%3A%2F%2Fexample.test%2F18-de',
  };

  const items = video.buildItems(
    withStreaming([progressive360English, cipheredGerman], []),
  );
  const progressive = items.find((item) => item.id === 'video.progressive.18');

  assert.ok(progressive);
  assert.equal(progressive.disabled, false);
  assert.equal(progressive.choices[1].disabled, true);
  assert.ok(progressive.choices[1].disabledReason);

  const allCiphered = video.buildItems(
    withStreaming(
      [
        { ...progressive360English, url: undefined, signatureCipher: 's=a&sp=b' },
        cipheredGerman,
      ],
      [],
    ),
  );
  assert.equal(allCiphered[0].disabled, true);
  assert.ok(allCiphered[0].disabledReason);
});

test('an audio-only row offers the language tracks too', () => {
  configureLocale('de');

  const items = video.buildItems(
    withStreaming([progressive360], [audioEnglish, audioGerman]),
  );
  const audio = items.find((item) => item.id === 'video.audio');

  assert.ok(audio);
  assert.equal(audio.choices.length, 2);
  assert.equal(audio.choices[0].label, 'German');
  assert.equal(audio.choices[0].toastKey, 'toast.audioSaved');
  assert.match(audio.choices[0].hint, /AAC/);

  configureLocale('en');
});

test('a ciphered progressive height does not hide a playable merge option', () => {
  const ciphered720 = {
    ...progressive720,
    url: undefined,
    signatureCipher: 's=abc&sp=sig&url=https%3A%2F%2Fexample.test%2F22',
  };

  const items = video.buildItems(
    withStreaming([ciphered720, progressive360], [adaptiveVideo720, adaptiveAudio]),
  );

  assert.equal(
    items.find((item) => item.id === 'video.progressive.22')?.disabled,
    true,
  );
  assert.ok(items.find((item) => item.id === 'video.merge.720'));
});

test('cipher-only formats are disabled with a reason', () => {
  const ciphered = {
    itag: 18,
    mimeType: 'video/mp4; codecs="avc1.42001E, mp4a.40.2"',
    height: 360,
    qualityLabel: '360p',
    signatureCipher: 's=abc&sp=sig&url=https%3A%2F%2Fexample.test%2F18',
  };

  const items = video.buildItems(withStreaming([ciphered], []));
  const item = items.find((entry) => entry.id === 'video.progressive.18');

  assert.ok(item);
  assert.equal(item.disabled, true);
  assert.ok(item.disabledReason);
});

test('a missing player response yields one disabled explanation item', () => {
  const items = video.buildItems(base);
  assert.equal(items.length, 1);
  assert.equal(items[0].disabled, true);
  assert.ok(items[0].disabledReason);
});

test('mapMergeProgress is monotonic across download and merge phases', () => {
  // The audio track is fetched first: it is small, so an unavailable dub
  // fails before the much larger video has been downloaded.
  assert.equal(mapMergeProgress('audio', 0), 0);
  assert.equal(mapMergeProgress('audio', 1), 0.35);
  assert.equal(mapMergeProgress('video', 0), 0.35);
  assert.equal(mapMergeProgress('video', 1), 0.8);
  assert.equal(mapMergeProgress('mux', 0), 0.8);
  assert.equal(mapMergeProgress('mux', 1), 1);

  assert.ok(mapMergeProgress('audio', 0.5) < mapMergeProgress('audio', 1));
  assert.ok(mapMergeProgress('unknown', 0.5) >= 0);
});

test('only a refusal falls back from a progressive stream to a merged pair', () => {
  // googlevideo refuses progressive itag 18 URLs for some clients while the
  // same client's adaptive 360p + audio download normally.
  assert.equal(shouldFallbackToMerge({ status: 403 }), true);
  assert.equal(shouldFallbackToMerge({ status: 401 }), true);
  assert.equal(shouldFallbackToMerge({ code: 'YD-3004' }), true);

  // A flaky connection or a cipher-protected stream must not silently turn
  // a one-file download into a merge.
  assert.equal(shouldFallbackToMerge({ code: 'YD-3002' }), false);
  assert.equal(shouldFallbackToMerge({ code: 'YD-2102' }), false);
  assert.equal(shouldFallbackToMerge(new Error('boom')), false);
  assert.equal(shouldFallbackToMerge(null), false);
});

test('every adaptive height gets its own merge row', () => {
  const items = video.buildItems(
    withStreaming(
      [progressive360],
      [adaptiveVideo720, adaptiveVideo480, adaptiveAudio],
    ),
  );

  const merge720 = items.findIndex((item) => item.id === 'video.merge.720');
  const merge480 = items.findIndex((item) => item.id === 'video.merge.480');

  assert.ok(merge720 >= 0);
  assert.ok(merge480 > merge720);
  assert.ok(items.find((item) => item.id === 'video.progressive.18'));
  assert.equal(items.find((item) => item.id === 'video.merge.360'), undefined);

  const row = items[merge480];
  assert.equal(row.disabled, false);
  assert.match(row.label, /480p/);
  assert.equal(row.toastKey, 'toast.videoSaved');
});

test('a playable progressive height hides only its own merge row', () => {
  const progressive480 = {
    itag: 135,
    mimeType: 'video/mp4; codecs="avc1.4d401e, mp4a.40.2"',
    height: 480,
    qualityLabel: '480p',
    url: 'https://example.test/135-muxed',
    contentLength: '1200',
  };

  const items = video.buildItems(
    withStreaming(
      [progressive480, progressive360],
      [adaptiveVideo720, adaptiveVideo480, adaptiveAudio],
    ),
  );

  assert.ok(items.find((item) => item.id === 'video.progressive.135'));
  assert.equal(items.find((item) => item.id === 'video.merge.480'), undefined);
  assert.ok(items.find((item) => item.id === 'video.merge.720'));
});
