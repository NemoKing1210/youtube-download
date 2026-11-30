import test from 'node:test';
import assert from 'node:assert/strict';

import frame, { buildFrameName } from '../src/features/frame.js';
import thumbnail, { thumbnailUrlsFor } from '../src/features/thumbnail.js';
import { configureLocale } from '../src/i18n/index.js';
import { DEFAULT_SETTINGS } from '../src/core/settings.js';

configureLocale('en');

const ctx = {
  videoId: 'dQw4w9WgXcQ',
  title: 'A/B: C',
  video: { currentTime: 83, videoWidth: 1280, videoHeight: 720 },
  response: {
    videoDetails: {
      thumbnail: {
        thumbnails: [
          { url: 'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg', width: 480, height: 360 },
          {
            url: 'https://i.ytimg.com/vi/dQw4w9WgXcQ/maxresdefault.jpg',
            width: 1280,
            height: 720,
          },
        ],
      },
    },
  },
  settings: { ...DEFAULT_SETTINGS },
};

test('frame feature exposes a save action with a copy sub-action', () => {
  const [item] = frame.buildItems(ctx);
  assert.equal(item.id, 'frame.save');
  assert.equal(item.secondary.kind, 'copy');
  assert.equal(item.secondary.id, 'frame.copy');
  assert.match(item.hint, /1:23/);
  assert.equal(item.toastKey, 'toast.frameSaved');
  assert.equal(item.secondary.toastKey, 'toast.frameCopied');
});

test('frame feature is disabled without a video element', () => {
  const [item] = frame.buildItems({ ...ctx, video: null });
  assert.equal(item.disabled, true);
  assert.ok(item.disabledReason);
});

test('frame file name carries the timestamp and the chosen extension', () => {
  assert.equal(
    buildFrameName({
      title: 'A/B: C',
      template: '{title} [{quality}]',
      currentTime: 83,
      format: 'png',
    }),
    'A B C [frame 00-01-23].png',
  );
  assert.equal(
    buildFrameName({
      title: 'A/B: C',
      template: '{title} [{quality}]',
      currentTime: 83,
      format: 'jpeg',
    }),
    'A B C [frame 00-01-23].jpg',
  );
});

test('thumbnail uses the largest response thumbnail and shows its size', () => {
  const { urls } = thumbnailUrlsFor(ctx);
  assert.equal(urls[0], 'https://i.ytimg.com/vi/dQw4w9WgXcQ/maxresdefault.jpg');

  const [item] = thumbnail.buildItems(ctx);
  assert.equal(item.hint, '1280×720');
  assert.equal(item.disabled, false);
  assert.equal(item.toastKey, 'toast.thumbSaved');
});

test('thumbnail exposes a copy action like the frame group', () => {
  const [item] = thumbnail.buildItems(ctx);
  assert.equal(item.secondary.id, 'thumbnail.copy');
  assert.equal(item.secondary.kind, 'copy');
  assert.equal(item.secondary.icon, 'copy');
  assert.equal(item.secondary.toastKey, 'toast.thumbCopied');
  assert.match(item.secondary.label, /thumbnail/i);
  assert.equal(item.secondary.disabled, false);
});

test('thumbnail copy is disabled together with the save action', () => {
  const [item] = thumbnail.buildItems({ ...ctx, videoId: null, response: null });
  assert.equal(item.secondary.disabled, true);
  assert.ok(item.secondary.disabledReason);
});

test('thumbnail falls back to known URL candidates without a response', () => {
  const { urls } = thumbnailUrlsFor({ videoId: 'dQw4w9WgXcQ' });
  assert.equal(urls[0], 'https://i.ytimg.com/vi/dQw4w9WgXcQ/maxresdefault.jpg');
  assert.equal(urls.length, 5);
});

test('thumbnail is disabled when there is no video id at all', () => {
  const [item] = thumbnail.buildItems({ ...ctx, videoId: null, response: null });
  assert.equal(item.disabled, true);
  assert.ok(item.disabledReason);
});
