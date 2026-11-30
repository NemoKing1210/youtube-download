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

function audioTrackScore(track, preferredLanguage, preferredTrackId = '') {
  if (preferredTrackId && track.id === preferredTrackId) return 0;

  const preferred =
    preferredLanguage && sameLanguage(track.language, preferredLanguage);

  if (preferred) return track.isDefault ? 1 : 2;
  return track.isDefault ? 3 : 4;
}

function compareAudioTracks(a, b, preferredLanguage, preferredTrackId = '') {
  const score =
    audioTrackScore(a, preferredLanguage, preferredTrackId) -
    audioTrackScore(b, preferredLanguage, preferredTrackId);
  if (score !== 0) return score;
  if (a.isDefault !== b.isDefault) return a.isDefault ? -1 : 1;
  return a.label.localeCompare(b.label);
}

/**
 * One entry per audio track in an adaptive response, best format kept.
 * The track in the user's language comes first, then the default track;
 * formats without `audioTrack` metadata collapse into a single entry, so a
 * single-language video never gains a redundant choice.
 */
export function selectAdaptiveAudioTracks(
  streamingData,
  preferredLanguage = '',
  preferredTrackId = '',
) {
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

  return [...tracks.values()].sort((a, b) =>
    compareAudioTracks(a, b, preferredLanguage, preferredTrackId),
  );
}

/**
 * Audio tracks that expose metadata, playable or not. Menu choices use this:
 * a signed URL can be fetched from a fallback client when the download starts,
 * but a language can only be offered when YouTube named the track. Formats
 * without `audioTrack` metadata are ignored rather than guessed at.
 */
export function selectAudioTrackChoices(
  streamingData,
  preferredLanguage = '',
  preferredTrackId = '',
) {
  const formats = Array.isArray(streamingData?.adaptiveFormats)
    ? streamingData.adaptiveFormats
    : [];

  const tracks = new Map();

  for (const format of formats) {
    if (!isAudio(format) || !isMp4(format)) continue;

    const info = audioTrackOf(format);
    if (!info.id) continue;

    const current = tracks.get(info.id);
    if (!current || bitrateOf(format) > bitrateOf(current.format)) {
      tracks.set(info.id, { ...info, format });
    }
  }

  return [...tracks.values()].sort((a, b) =>
    compareAudioTracks(a, b, preferredLanguage, preferredTrackId),
  );
}

function progressiveContainer(format) {
  if (isMp4(format)) return 'mp4';
  if (/webm/i.test(format?.mimeType ?? '')) return 'webm';
  return 'file';
}

function betterProgressiveFormat(candidate, current) {
  if (!current) return true;
  const playable = (isPlayable(candidate) ? 1 : 0) - (isPlayable(current) ? 1 : 0);
  if (playable !== 0) return playable > 0;
  return bitrateOf(candidate) > bitrateOf(current);
}

const CONTAINER_ORDER = { mp4: 0, webm: 1, file: 2 };

/**
 * One row per progressive height and container, carrying every audio track
 * that row can be downloaded with. A dubbed video publishes one muxed file
 * per language (often with the same itag), so these would otherwise show as
 * indistinguishable rows; the menu turns a multi-track row into a choice.
 */
export function selectProgressiveGroups(
  streamingData,
  maxHeight = 720,
  preferredLanguage = '',
  preferredTrackId = '',
) {
  const groups = new Map();

  for (const format of selectProgressiveFormats(streamingData, maxHeight)) {
    const height = heightOf(format);
    const container = progressiveContainer(format);
    const key = `${height}:${container}`;

    let group = groups.get(key);
    if (!group) {
      group = { height, container, tracks: new Map() };
      groups.set(key, group);
    }

    const info = audioTrackOf(format);
    const current = group.tracks.get(info.id);
    if (betterProgressiveFormat(format, current?.format)) {
      group.tracks.set(info.id, { ...info, format });
    }
  }

  return [...groups.values()]
    .map((group) => {
      const tracks = [...group.tracks.values()].sort((a, b) =>
        compareAudioTracks(a, b, preferredLanguage, preferredTrackId),
      );
      return { ...group, tracks, format: tracks[0].format };
    })
    .sort(
      (a, b) =>
        b.height - a.height ||
        (CONTAINER_ORDER[a.container] ?? 9) - (CONTAINER_ORDER[b.container] ?? 9) ||
        bitrateOf(b.format) - bitrateOf(a.format),
    );
}


/**
 * Key that identifies one stream across responses: the itag names the
 * quality/codec, the mime type guards against clients that reuse an itag for
 * another container, and the audio track id keeps dubs of one itag apart.
 */
function streamKey(format) {
  return [
    String(format?.itag ?? ''),
    String(format?.mimeType ?? '').toLowerCase(),
    String(format?.audioTrack?.id ?? ''),
  ].join('|');
}

/** Merge format arrays, keeping the first playable copy of each stream. */
function mergeFormatLists(lists) {
  const merged = [];
  const seen = new Map();

  for (const list of lists) {
    for (const format of Array.isArray(list) ? list : []) {
      if (!format) continue;

      const key = streamKey(format);
      const index = seen.get(key);
      if (index === undefined) {
        seen.set(key, merged.length);
        merged.push(format);
      } else if (!isPlayable(merged[index]) && isPlayable(format)) {
        merged[index] = format;
      }
    }
  }

  return merged;
}

/**
 * Combine the page response with fallback-client responses without dropping
 * either side. The page usually has a working progressive 360p while its
 * 720p tracks are SABR stubs; another client can sign those tracks but often
 * has no muxed file at all.
 */
export function mergeStreamingData(primary, ...alternates) {
  const sources = [primary, ...alternates].filter(Boolean);
  if (sources.length === 0) return primary ?? null;
  if (sources.length === 1) return sources[0];

  return {
    ...primary,
    formats: mergeFormatLists(sources.map((source) => source.formats)),
    adaptiveFormats: mergeFormatLists(
      sources.map((source) => source.adaptiveFormats),
    ),
  };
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
 * One playable pair per adaptive height, highest first, for in-browser
 * remuxing.
 *
 * Remuxing only supports H.264/AAC in MP4 (mp4box sample entries avc1/mp4a),
 * so a height without a matching video track is omitted. The same audio
 * tracks serve every height, so only the video track is grouped.
 */
export function selectAdaptivePairs(
  streamingData,
  maxHeight = 720,
  preferredLanguage = '',
  preferredTrackId = '',
) {
  const formats = Array.isArray(streamingData?.adaptiveFormats)
    ? streamingData.adaptiveFormats
    : [];

  const audios = selectAdaptiveAudioTracks(
    streamingData,
    preferredLanguage,
    preferredTrackId,
  );
  if (audios.length === 0) return [];

  const videos = new Map();

  for (const format of formats) {
    const height = heightOf(format);
    if (
      !isVideo(format) ||
      !isMp4(format) ||
      !isAvc(format) ||
      !isPlayable(format) ||
      height <= 0 ||
      height > maxHeight
    ) {
      continue;
    }

    const current = videos.get(height);
    if (!current || bitrateOf(format) > bitrateOf(current)) {
      videos.set(height, format);
    }
  }

  return [...videos.entries()]
    .sort((a, b) => b[0] - a[0])
    .map(([, video]) => ({ video, audio: audios[0].format, audios }));
}

/** Best playable pair for in-browser remuxing; null when there is none. */
export function selectAdaptivePair(
  streamingData,
  maxHeight = 720,
  preferredLanguage = '',
  preferredTrackId = '',
) {
  return (
    selectAdaptivePairs(
      streamingData,
      maxHeight,
      preferredLanguage,
      preferredTrackId,
    )[0] ?? null
  );
}

/** Highest video height the response names at or below the menu's cap. */
export function maxVideoHeight(streamingData, maxHeight = 720) {
  const formats = [
    ...(Array.isArray(streamingData?.formats) ? streamingData.formats : []),
    ...(Array.isArray(streamingData?.adaptiveFormats)
      ? streamingData.adaptiveFormats
      : []),
  ];

  let best = 0;
  for (const format of formats) {
    if (!isVideo(format)) continue;
    const height = heightOf(format);
    if (height > best && height <= maxHeight) best = height;
  }
  return best;
}

/**
 * Highest quality the response can deliver right now: a playable muxed file
 * or an H.264/AAC pair that can be merged.
 */
export function maxPlayableHeight(streamingData, maxHeight = 720) {
  let best = 0;

  for (const format of selectProgressiveFormats(streamingData, maxHeight)) {
    if (isPlayable(format)) best = Math.max(best, heightOf(format));
  }

  const pair = selectAdaptivePair(streamingData, maxHeight);
  if (pair) best = Math.max(best, heightOf(pair.video));

  return best;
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
