/**
 * Pure YouTube format helpers: URL parsing, format selection, labels.
 * No DOM and no network — unit tested in Node.
 */

import { humanBytes } from './format.js';

const VIDEO_ID_PATTERN = /(?:[?&]v=|\/shorts\/|\/embed\/|\/live\/|\/v\/|youtu\.be\/)([\w-]{6,})/;

/** Extract a video id from a URL or path, or null when there is none. */
export function parseVideoId(input) {
  const text = String(input ?? '');
  const match = text.match(VIDEO_ID_PATTERN);
  return match ? match[1] : null;
}

/** Classify a URL as watch / shorts / live / other. */
export function getPageDescriptor(url) {
  const href = String(url ?? '');
  const videoId = parseVideoId(href);

  if (/\/shorts\//.test(href)) return { kind: 'shorts', videoId };
  if (/\/live\//.test(href)) return { kind: 'live', videoId };
  if (videoId) return { kind: 'watch', videoId };
  return { kind: 'other', videoId: null };
}

/**
 * A direct URL, or null when the format only carries a signatureCipher.
 * Ciphered URLs need the player JS to unscramble the signature; v1 refuses
 * them explicitly instead of handing the user a broken download.
 */
export function resolveStreamUrl(format) {
  if (!format) return null;
  return typeof format.url === 'string' && format.url ? format.url : null;
}

const isVideo = (format) => /^video\//i.test(format?.mimeType ?? '');
const isAudio = (format) => /^audio\//i.test(format?.mimeType ?? '');
const isMp4 = (format) => /mp4/i.test(format?.mimeType ?? '');
const isAvc = (format) => /avc1/i.test(format?.mimeType ?? '');
const isPlayable = (format) => Boolean(resolveStreamUrl(format));

const heightOf = (format) => Number(format?.height) || 0;
const bitrateOf = (format) => Number(format?.bitrate) || 0;

function baseLanguage(tag) {
  return String(tag ?? '').toLowerCase().split(/[-_]/)[0];
}

function sameLanguage(left, right) {
  const a = baseLanguage(left);
  const b = baseLanguage(right);
  return Boolean(a) && a === b;
}

function audioTrackOf(format) {
  const track = format?.audioTrack;
  const id = typeof track?.id === 'string' ? track.id : '';
  const label = typeof track?.displayName === 'string' ? track.displayName : '';
  return {
    id,
    label,
    language: id.split('.')[0] || '',
    isDefault: Boolean(track?.audioIsDefault),
  };
}

function audioTrackScore(track, preferredLanguage) {
  const preferred =
    preferredLanguage && sameLanguage(track.language, preferredLanguage);

  if (preferred) return track.isDefault ? 0 : 1;
  return track.isDefault ? 2 : 3;
}

/**
 * One entry per audio track in an adaptive response, best format kept.
 * The track in the user's language comes first, then the default track;
 * formats without `audioTrack` metadata collapse into a single entry, so a
 * single-language video never gains a redundant choice.
 */
export function selectAdaptiveAudioTracks(streamingData, preferredLanguage = '') {
  const formats = Array.isArray(streamingData?.adaptiveFormats)
    ? streamingData.adaptiveFormats
    : [];

  const tracks = new Map();

  for (const format of formats) {
    if (!isAudio(format) || !isMp4(format) || !isPlayable(format)) continue;

    const info = audioTrackOf(format);
    const key = info.id;
    const current = tracks.get(key);
    if (!current || bitrateOf(format) > bitrateOf(current.format)) {
      tracks.set(key, { ...info, format });
    }
  }

  return [...tracks.values()].sort((a, b) => {
    const score =
      audioTrackScore(a, preferredLanguage) - audioTrackScore(b, preferredLanguage);
    if (score !== 0) return score;
    if (a.isDefault !== b.isDefault) return a.isDefault ? -1 : 1;
    return a.label.localeCompare(b.label);
  });
}


/** Progressive (muxed video+audio) formats up to maxHeight, highest first. */
export function selectProgressiveFormats(streamingData, maxHeight = 720) {
  const formats = Array.isArray(streamingData?.formats) ? streamingData.formats : [];
  return formats
    .filter((format) => isVideo(format) && heightOf(format) > 0 && heightOf(format) <= maxHeight)
    .sort((a, b) => heightOf(b) - heightOf(a) || bitrateOf(b) - bitrateOf(a));
}

/** Best audio-only format: direct URL first, then AAC in MP4, then bitrate. */
export function pickAudioFormat(streamingData) {
  const formats = Array.isArray(streamingData?.adaptiveFormats)
    ? streamingData.adaptiveFormats
    : [];
  const audio = formats.filter(isAudio);
  if (audio.length === 0) return null;

  return audio.sort((a, b) => {
    const aDirect = isPlayable(a) ? 1 : 0;
    const bDirect = isPlayable(b) ? 1 : 0;
    const aPreferred = isMp4(a) ? 1 : 0;
    const bPreferred = isMp4(b) ? 1 : 0;
    return (
      bDirect - aDirect ||
      bPreferred - aPreferred ||
      bitrateOf(b) - bitrateOf(a)
    );
  })[0];
}

/**
 * Best playable pair for in-browser remuxing.
 *
 * Remuxing only supports H.264/AAC in MP4 (mp4box sample entries avc1/mp4a),
 * so a pair is returned only when a matching video track exists.
 */
export function selectAdaptivePair(streamingData, maxHeight = 720, preferredLanguage = '') {
  const formats = Array.isArray(streamingData?.adaptiveFormats)
    ? streamingData.adaptiveFormats
    : [];

  const video = formats
    .filter(
      (format) =>
        isVideo(format) &&
        isMp4(format) &&
        isAvc(format) &&
        isPlayable(format) &&
        heightOf(format) > 0 &&
        heightOf(format) <= maxHeight,
    )
    .sort((a, b) => heightOf(b) - heightOf(a) || bitrateOf(b) - bitrateOf(a))[0];

  const audios = selectAdaptiveAudioTracks(streamingData, preferredLanguage);

  return video && audios.length > 0
    ? { video, audio: audios[0].format, audios }
    : null;
}

/** Largest thumbnail entry (by width × height), shaped for the UI. */
export function pickThumbnail(thumbnails) {
  if (!Array.isArray(thumbnails) || thumbnails.length === 0) return null;

  let best = null;
  for (const thumbnail of thumbnails) {
    if (!thumbnail?.url) continue;
    const area = (Number(thumbnail.width) || 0) * (Number(thumbnail.height) || 0);
    const bestArea = best ? (Number(best.width) || 0) * (Number(best.height) || 0) : -1;
    if (area > bestArea) {
      best = {
        url: thumbnail.url,
        width: Number(thumbnail.width) || 0,
        height: Number(thumbnail.height) || 0,
      };
    }
  }

  return best;
}

/** Known YouTube thumbnail sizes, best to worst. */
export function thumbnailCandidates(videoId) {
  const id = String(videoId ?? '').trim();
  if (!id) return [];

  return ['maxresdefault', 'sddefault', 'hqdefault', 'mqdefault', 'default'].map(
    (name) => `https://i.ytimg.com/vi/${id}/${name}.jpg`,
  );
}

function containerOf(mimeType) {
  const mime = String(mimeType ?? '');
  if (/webm/i.test(mime)) return 'WEBM';
  if (/mp4/i.test(mime)) return 'MP4';
  return 'FILE';
}

/** "720p · MP4 · 5.0 MB" (size is omitted when unknown). */
export function formatOptionLabel({ qualityLabel, mimeType, contentLength }) {
  const parts = [qualityLabel || 'Video', containerOf(mimeType)];
  const size = Number(contentLength);
  if (size > 0) parts.push(humanBytes(size));
  return parts.join(' · ');
}
