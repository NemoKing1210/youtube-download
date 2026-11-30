/**
 * "Video" and "Audio" menu groups.
 *
 * Direct progressive formats are preferred. When a height is only available
 * as separate DASH tracks, the menu offers a merge option that downloads the
 * video and audio tracks and remuxes them in the browser.
 */

import { ERR, MAX_HEIGHT } from '../core/constants.js';
import { debug, logInfo, logWarn, makeError } from '../core/log.js';
import { fetchMediaArrayBuffer } from '../core/media.js';
import { fetchAdaptivePair, refreshStreamUrl, userAgentForUrl } from '../core/player.js';
import { saveArrayBuffer, saveBlob } from '../core/download.js';
import { remuxToMp4 } from '../core/remux.js';
import { currentLocale, t } from '../i18n/index.js';
import { buildFileName } from '../utils/format.js';
import {
  formatOptionLabel,
  pickAudioFormat,
  resolveStreamUrl,
  selectAdaptivePairs,
  selectAudioTrackChoices,
  selectProgressiveGroups,
} from '../utils/formats.js';

/** Map a phase-local ratio (0..1) to overall merge progress (0..1). */
export function mapMergeProgress(phase, ratio) {
  const value = Math.min(1, Math.max(0, Number(ratio) || 0));

  // The audio track is fetched first: it is small, so an unavailable dub
  // fails before the much larger video has been downloaded.
  if (phase === 'audio') return value * 0.35;
  if (phase === 'video') return 0.35 + value * 0.45;
  if (phase === 'mux') return 0.8 + value * 0.2;
  return value;
}

/**
 * googlevideo refuses some clients' progressive URLs (itag 18) with 403,
 * while the same clients' adaptive H.264 + AAC tracks answer normally. Only
 * an explicit refusal is worth re-downloading as two tracks; a network
 * failure or a cipher-protected stream is not.
 */
export function shouldFallbackToMerge(error) {
  if (!error) return false;
  return error.code === ERR.DENIED || error.status === 401 || error.status === 403;
}

function unavailableItem(reason) {
  return {
    id: 'video.unavailable',
    kind: 'download',
    icon: 'video',
    label: t('video.none'),
    disabled: true,
    disabledReason: reason,
    async run() {},
  };
}

function fileName(ctx, quality, ext) {
  return buildFileName(
    ctx.settings?.fileNameTemplate,
    { title: ctx.title, quality },
    ext,
  );
}

/** Save a muxed progressive file with the container its mime type implies. */
function saveProgressiveBuffer(ctx, format, buffer, quality) {
  const webm = /webm/i.test(format.mimeType || '');
  saveArrayBuffer(
    buffer,
    webm ? 'video/webm' : 'video/mp4',
    fileName(ctx, quality, webm ? 'webm' : 'mp4'),
  );
}

/** Ask for a freshly signed URL (another client) if the download is denied. */
function refreshFor(ctx, format) {
  return (options) =>
    refreshStreamUrl(
      ctx.videoId,
      {
        itag: format.itag,
        mimeType: format.mimeType,
        height: format.height,
        audioTrackId: format.audioTrack?.id,
      },
      options,
    );
}

/**
 * googlevideo checks that a fallback-issued URL is fetched with the client's
 * own User-Agent; with the browser's UA the range is cut after a few bytes
 * and the next one is refused with 403.
 */
function mediaHeadersFor(url) {
  const userAgent = userAgentForUrl(url);
  return userAgent ? { 'User-Agent': userAgent } : {};
}

/**
 * Download one muxed progressive file and save it as-is. `track` carries the
 * chosen language so a refused progressive URL still merges the same dub.
 */
async function downloadProgressive(ctx, format, quality, api, track = null) {
  const url = resolveStreamUrl(format);
  if (!url) throw makeError(ERR.CIPHER);

  logInfo('download start', {
    videoId: ctx.videoId,
    item: `progressive.${format.itag}`,
    title: ctx.title,
    height: format.height ?? null,
    mime: format.mimeType ?? null,
    audioTrack: format.audioTrack?.id ?? null,
    contentLength: Number(format.contentLength) || 0,
  });

  api?.onProgress?.(0.02, 'status.downloading');

  let buffer;
  try {
    buffer = await fetchMediaArrayBuffer(url, {
      contentLength: Number(format.contentLength) || 0,
      signal: api?.signal,
      headersForUrl: mediaHeadersFor,
      refreshUrl: refreshFor(ctx, format),
      onProgress: (ratio) =>
        api?.onProgress?.(0.02 + ratio * 0.93, 'status.downloading'),
    });
  } catch (error) {
    if (!shouldFallbackToMerge(error) || !ctx.videoId) throw error;

    // A refused progressive URL: the adaptive tracks at the same height
    // are served by the same clients and can be merged into one MP4.
    logInfo('progressive refused, trying an adaptive pair', {
      videoId: ctx.videoId,
      itag: format.itag,
      height: format.height ?? null,
      status: error?.status ?? null,
    });

    const pair = await fetchAdaptivePair(ctx.videoId, format.height, {
      signal: api?.signal,
      failed: url,
      // Keep the language the user picked, not just the interface one.
      preferredLanguage: track?.language || currentLocale(),
      preferredTrackId: format.audioTrack?.id,
    });
    if (!pair) throw error;

    await downloadMerged(ctx, pair, api, { height: format.height, quality });
    return;
  }

  logInfo('download fetched', {
    videoId: ctx.videoId,
    item: `progressive.${format.itag}`,
    audioTrack: format.audioTrack?.id ?? null,
    bytes: buffer.byteLength,
  });

  saveProgressiveBuffer(ctx, format, buffer, quality);
  api?.onProgress?.(1, 'status.done');
}

function progressiveChoice(ctx, track, group, index) {
  const format = track.format;
  const quality = format.qualityLabel || `${group.height}p`;
  const url = resolveStreamUrl(format);

  return {
    id: `video.progressive.${group.height}.${group.container}.audio.${index}`,
    kind: 'download',
    icon: 'audio',
    label: track.label || t('video.audioOriginal'),
    hint: formatOptionLabel(format),
    toastKey: 'toast.videoSaved',
    disabled: !url,
    disabledReason: url ? undefined : t('video.cipher'),

    async run(api) {
      await downloadProgressive(ctx, format, quality, api, track);
    },
  };
}

function progressiveDubChoice(ctx, group, videoFormat, track, index) {
  const audioFormat = track.format;
  const quality = videoFormat.qualityLabel || `${group.height}p`;
  // The audio URL may be issued only when the download starts (SABR-only
  // clients); the progressive video URL has to exist for the row to work.
  const playable = Boolean(resolveStreamUrl(videoFormat));

  return {
    id: `video.progressive.${group.height}.${group.container}.dub.${index}`,
    kind: 'download',
    icon: 'audio',
    label: track.label || t('video.audioOriginal'),
    hint: formatOptionLabel({
      qualityLabel: 'AAC',
      mimeType: audioFormat.mimeType,
      contentLength: audioFormat.contentLength,
    }),
    toastKey: 'toast.videoSaved',
    disabled: !playable,
    disabledReason: playable ? undefined : t('video.cipher'),

    async run(api) {
      // The muxed progressive file supplies the video; the chosen adaptive
      // track replaces its default audio during the remux. If that track is
      // unavailable, the download stops instead of switching languages.
      return downloadMerged(
        ctx,
        { video: videoFormat, audio: audioFormat },
        api,
        { height: group.height, quality, requireAudioTrack: true },
      );
    },
  };
}

/**
 * One row per progressive height and container. A dubbed video may ship one
 * muxed file per language (if so, those become the choices); more often the
 * dubs exist only as adaptive audio, so the row remuxes its file with the
 * chosen track. WebM cannot be remuxed by this pipeline and keeps one click.
 */
function progressiveItem(ctx, group, audioTracks = []) {
  const tracks = group.tracks;
  const primary = tracks[0];
  const format = primary.format;
  const quality = format.qualityLabel || `${group.height}p`;
  const playable = tracks.some((track) => resolveStreamUrl(track.format));

  const dubs =
    tracks.length === 1 && group.container === 'mp4' && audioTracks.length > 1
      ? audioTracks
      : [];
  const offered = tracks.length > 1 ? tracks : dubs;
  const labels = offered.map((track) => track.label).filter(Boolean);

  const choices =
    tracks.length > 1
      ? tracks.map((track, index) => progressiveChoice(ctx, track, group, index))
      : dubs.length > 0
        ? dubs.map((track, index) =>
            progressiveDubChoice(ctx, group, format, track, index),
          )
        : undefined;

  return {
    id: `video.progressive.${format.itag}`,
    kind: 'download',
    icon: 'video',
    label: formatOptionLabel(format),
    // Without this the dubbed rows look identical; name the languages.
    hint: labels.length > 1 ? labels.slice(0, 3).join(' · ') : undefined,
    toastKey: 'toast.videoSaved',
    choices,
    disabled: !playable,
    disabledReason: playable ? undefined : t('video.cipher'),

    async run(api) {
      await downloadProgressive(ctx, format, quality, api, primary);
    },
  };
}

/**
 * Download an adaptive pair and remux it into one MP4. With `requireAudioTrack`
 * the source video is a muxed progressive file and the chosen audio track is
 * the whole point of the row: if it is unavailable, the download stops before
 * the video is fetched instead of saving the file with another language.
 */
export async function downloadMerged(
  ctx,
  pair,
  api,
  { height, quality, requireAudioTrack = false } = {},
) {
  const videoUrl = resolveStreamUrl(pair.video);
  if (!videoUrl) throw makeError(ERR.CIPHER);

  // An audio track chosen from metadata may not carry a signed URL in the
  // initial response (SABR-only clients); ask a fallback client for one.
  const audioUrl =
    resolveStreamUrl(pair.audio) ||
    (await refreshFor(ctx, pair.audio)({ signal: api?.signal }));
  if (!audioUrl) throw makeError(ERR.CIPHER);

  const started = Date.now();
  logInfo('merge start', {
    videoId: ctx.videoId,
    title: ctx.title,
    height,
    videoItag: pair.video.itag,
    audioItag: pair.audio.itag,
    audioTrack: pair.audio.audioTrack?.id ?? null,
    videoBytes: Number(pair.video.contentLength) || 0,
    audioBytes: Number(pair.audio.contentLength) || 0,
  });

  // The audio track goes first: it is a few megabytes, while the video can
  // be tens of them. An unavailable dub then fails before the big transfer.
  let audioBuffer;
  try {
    audioBuffer = await fetchMediaArrayBuffer(audioUrl, {
      contentLength: Number(pair.audio.contentLength) || 0,
      signal: api?.signal,
      headersForUrl: mediaHeadersFor,
      refreshUrl: refreshFor(ctx, pair.audio),
      onProgress: (ratio) =>
        api?.onProgress?.(mapMergeProgress('audio', ratio), 'status.downloading'),
    });
  } catch (error) {
    // A refusal means the track itself is unavailable. Only that case is
    // reported as a track problem; a cancelled or flaky attempt stays a
    // network error and is never mistaken for it.
    if (
      !requireAudioTrack ||
      api?.signal?.aborted ||
      !shouldFallbackToMerge(error)
    ) {
      throw error;
    }

    // The video is not downloaded at all: saving it with another audio track
    // would silently hand the user a file in the wrong language.
    logWarn('audio track unavailable, download stopped', {
      videoId: ctx.videoId,
      height,
      audioItag: pair.audio.itag,
      audioTrack: pair.audio.audioTrack?.id ?? null,
      status: error?.status ?? null,
    });

    const unavailable = makeError(ERR.TRACK, error);
    unavailable.status = error?.status ?? null;
    throw unavailable;
  }
  logInfo('merge audio fetched', { bytes: audioBuffer.byteLength });

  const videoBuffer = await fetchMediaArrayBuffer(videoUrl, {
    contentLength: Number(pair.video.contentLength) || 0,
    signal: api?.signal,
    headersForUrl: mediaHeadersFor,
    refreshUrl: refreshFor(ctx, pair.video),
    onProgress: (ratio) =>
      api?.onProgress?.(mapMergeProgress('video', ratio), 'status.downloading'),
  });
  logInfo('merge video fetched', { bytes: videoBuffer.byteLength });

  const blob = await remuxToMp4({
    videoBuffer,
    audioBuffer,
    onProgress: (ratio) =>
      api?.onProgress?.(mapMergeProgress('mux', ratio), 'status.merging'),
  });
  logInfo('merge finished', {
    bytes: blob.size,
    ms: Date.now() - started,
  });

  api?.onProgress?.(0.99, 'status.saving');
  saveBlob(blob, fileName(ctx, quality, 'mp4'));
  api?.onProgress?.(1, 'status.done');
}

function audioChoice(ctx, pair, track, { height, quality }, index) {
  return {
    id: `video.merge.${height}.audio.${index}`,
    kind: 'download',
    icon: 'audio',
    label: track.label || t('video.audioOriginal'),
    hint: formatOptionLabel({
      qualityLabel: 'AAC',
      mimeType: track.format.mimeType,
      contentLength: track.format.contentLength,
    }),
    toastKey: 'toast.videoSaved',

    async run(api) {
      await downloadMerged(ctx, { ...pair, audio: track.format }, api, {
        height,
        quality,
        requireAudioTrack: true,
      });
    },
  };
}

function mergeItem(ctx, pair) {
  const videoUrl = resolveStreamUrl(pair.video);
  const audioUrl = resolveStreamUrl(pair.audio);
  const height = Number(pair.video.height) || 0;
  const quality = `${height}p`;
  const size =
    (Number(pair.video.contentLength) || 0) + (Number(pair.audio.contentLength) || 0);
  const disabled = !videoUrl || !audioUrl;
  const audios = Array.isArray(pair.audios) ? pair.audios : [];

  return {
    id: `video.merge.${height}`,
    kind: 'download',
    icon: 'video',
    label: formatOptionLabel({
      qualityLabel: quality,
      mimeType: 'video/mp4',
      contentLength: size || undefined,
    }),
    hint: t('video.mergeHint'),
    toastKey: 'toast.videoSaved',
    // A video with dubs has several audio tracks; the menu asks which one to
    // merge before starting the download. One track keeps the row one click.
    choices:
      audios.length > 1
        ? audios.map((track, index) =>
            audioChoice(ctx, pair, track, { height, quality }, index),
          )
        : undefined,
    disabled,
    disabledReason: disabled ? t('video.cipher') : undefined,

    async run(api) {
      if (!videoUrl || !audioUrl) throw makeError(ERR.CIPHER);
      await downloadMerged(ctx, pair, api, { height, quality });
    },
  };
}

async function downloadAudio(ctx, format, api) {
  const url =
    resolveStreamUrl(format) ||
    (await refreshFor(ctx, format)({ signal: api?.signal }));
  if (!url) throw makeError(ERR.CIPHER);

  const webm = /webm/i.test(format.mimeType || '');

  logInfo('download start', {
    videoId: ctx.videoId,
    item: 'audio',
    title: ctx.title,
    mime: format.mimeType ?? null,
    audioTrack: format.audioTrack?.id ?? null,
    contentLength: Number(format.contentLength) || 0,
  });

  api?.onProgress?.(0.02, 'status.downloading');
  const buffer = await fetchMediaArrayBuffer(url, {
    contentLength: Number(format.contentLength) || 0,
    signal: api?.signal,
    headersForUrl: mediaHeadersFor,
    refreshUrl: refreshFor(ctx, format),
    onProgress: (ratio) => api?.onProgress?.(0.02 + ratio * 0.93, 'status.downloading'),
  });

  logInfo('download fetched', {
    videoId: ctx.videoId,
    item: 'audio',
    audioTrack: format.audioTrack?.id ?? null,
    bytes: buffer.byteLength,
  });

  saveArrayBuffer(
    buffer,
    webm ? 'audio/webm' : 'audio/mp4',
    fileName(ctx, 'audio', webm ? 'webm' : 'm4a'),
  );
  api?.onProgress?.(1, 'status.done');
}

function audioTrackChoice(ctx, track, index) {
  const format = track.format;

  return {
    id: `video.audio.track.${index}`,
    kind: 'download',
    icon: 'audio',
    label: track.label || t('video.audioOriginal'),
    hint: formatOptionLabel({
      qualityLabel: 'AAC',
      mimeType: format.mimeType,
      contentLength: format.contentLength,
    }),
    toastKey: 'toast.audioSaved',

    async run(api) {
      await downloadAudio(ctx, format, api);
    },
  };
}

function audioItem(ctx, format, tracks = []) {
  const url = resolveStreamUrl(format);
  const anyPlayable = tracks.length > 1 || Boolean(url);

  return {
    id: 'video.audio',
    kind: 'download',
    icon: 'audio',
    label: t('video.audioOption'),
    hint: formatOptionLabel({
      qualityLabel: 'AAC',
      mimeType: format.mimeType,
      contentLength: format.contentLength,
    }),
    toastKey: 'toast.audioSaved',
    choices:
      tracks.length > 1
        ? tracks.map((track, index) => audioTrackChoice(ctx, track, index))
        : undefined,
    disabled: !anyPlayable,
    disabledReason: anyPlayable ? undefined : t('video.cipher'),

    async run(api) {
      await downloadAudio(ctx, format, api);
    },
  };
}

export default {
  id: 'video',
  titleKey: 'section.video',
  needsResponse: true,

  buildItems(ctx) {
    if (!ctx?.videoId) {
      return [unavailableItem(t('error.formats'))];
    }

    const streamingData = ctx?.response?.streamingData;
    if (!streamingData) {
      return [unavailableItem(ctx?.responseError ? t('error.player') : t('video.none'))];
    }

    const progressive = selectProgressiveGroups(
      streamingData,
      MAX_HEIGHT,
      currentLocale(),
    );
    const pairs = selectAdaptivePairs(streamingData, MAX_HEIGHT, currentLocale());
    const audioTracks = selectAudioTrackChoices(
      streamingData,
      currentLocale(),
    );
    const audio = pickAudioFormat(streamingData);

    // Shows up in "Copy logs": which languages YouTube actually exposed and
    // whether their URLs arrived in the initial response.
    debug('video formats', {
      progressive: progressive.map((group) => ({
        height: group.height,
        container: group.container,
        tracks: group.tracks.map((track) => ({
          id: track.id,
          label: track.label,
          direct: Boolean(resolveStreamUrl(track.format)),
        })),
      })),
      audioTracks: audioTracks.map((track) => ({
        id: track.id,
        label: track.label,
        direct: Boolean(resolveStreamUrl(track.format)),
      })),
      mergeHeights: pairs.map((pair) => Number(pair.video.height) || 0),
    });

    // A disabled (ciphered) stream must not suppress a playable merge at the
    // same height; only formats we can actually download count here.
    const playableProgressiveHeights = new Set(
      progressive
        .filter((group) =>
          group.tracks.some((track) => resolveStreamUrl(track.format)),
        )
        .map((group) => group.height),
    );

    const items = [];

    // A merged stream is offered at every adaptive height without a playable
    // progressive twin: a 720p merge must not hide the 480p one. Rows are
    // ordered by height, and a merge row comes before a disabled progressive
    // row of the same height.
    const videoItems = [
      ...pairs
        .filter(
          (pair) =>
            !playableProgressiveHeights.has(Number(pair.video.height)),
        )
        .map((pair) => ({
          height: Number(pair.video.height) || 0,
          item: mergeItem(ctx, pair),
        })),
      ...progressive.map((group) => ({
        height: group.height,
        item: progressiveItem(ctx, group, audioTracks),
      })),
    ];

    videoItems.sort((a, b) => b.height - a.height);
    items.push(...videoItems.map((entry) => entry.item));

    if (audio) {
      items.push(audioItem(ctx, audio, audioTracks));
    }

    return items.length > 0 ? items : [unavailableItem(t('video.none'))];
  },
};
