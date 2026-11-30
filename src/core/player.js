/**
 * Access to the current video element and its player response.
 *
 * The player response is the single source of streaming formats. It is read
 * from the live page when possible and falls back to the Innertube player
 * endpoint (and finally the watch-page HTML) when the page does not expose
 * one for the wanted video id.
 */

import { ERR, MAX_HEIGHT, SEL } from './constants.js';
import { debug, logInfo, logWarn, makeError, urlInfo } from './log.js';
import { fetchJson, fetchText } from './http.js';
import { rememberStreamingDataToken } from './media.js';
import {
  getPageDescriptor,
  maxPlayableHeight,
  maxVideoHeight,
  mergeStreamingData,
  selectAdaptiveAudioTracks,
} from '../utils/formats.js';
import { extractPlayerResponse } from '../utils/player-data.js';

const CACHE_TTL_MS = 10 * 60 * 1000;
const REFRESH_TTL_MS = 5 * 60 * 1000;
/** Enough clients for several retries without a burst of requests. */
const MAX_ALTERNATE_CLIENTS = 3;
const responseCache = new Map();
const refreshCache = new Map();
/** Per video: the fallback client that last produced a usable URL. */
const preferredClient = new Map();
/** Which client issued a URL, so a refused one is not asked for again. */
const issuedUrls = new Map();
/** googlevideo checks that a fallback URL is fetched with its client's UA. */
const userAgents = new Map();
const MAX_ISSUED_URLS = 60;
const URL_NOISE_PARAMS = ['pot', 'range', 'rn', 'rbum'];

function mediaUrlKey(raw) {
  try {
    const url = new URL(raw);
    for (const name of URL_NOISE_PARAMS) url.searchParams.delete(name);
    return url.toString();
  } catch {
    return String(raw ?? '');
  }
}

function rememberUrlUserAgent(raw, client) {
  const userAgent = client?.context?.client?.userAgent;
  if (!userAgent || typeof raw !== 'string' || !raw) return;

  userAgents.set(mediaUrlKey(raw), userAgent);
  while (userAgents.size > MAX_ISSUED_URLS) {
    userAgents.delete(userAgents.keys().next().value);
  }
}

/**
 * The User-Agent a media URL must be fetched with, or null for a URL the
 * page itself signed (the browser's own UA is right for those).
 */
export function userAgentForUrl(raw) {
  return userAgents.get(mediaUrlKey(raw)) ?? null;
}

/**
 * Clients that still return direct (non-SABR) media URLs. They are used
 * only as a fallback: either when the page response has no playable video
 * formats, or after a 403 when the caller asks for a fresh URL.
 *
 * The page plays through SABR, and most clients now answer with SABR stubs
 * too (iOS, for one, returns no direct URL at all). The clients below were
 * verified to return downloadable URLs. TVHTML5 uses the session cookies but
 * can answer UNPLAYABLE ("reload the page") when its own player JS challenge
 * is not solved, which a userscript cannot do. The mobile clients hand out
 * direct URLs; googlevideo serves them only when the media request carries
 * the client's User-Agent, and some formats still need a PO token that only
 * the player can mint. Their versions and user agents follow yt-dlp's client
 * list; the request must name the same client in its context and in its
 * headers.
 */
export const FALLBACK_CLIENTS = Object.freeze([
  {
    key: 'tv',
    clientName: 7,
    cookies: true,
    context: {
      client: {
        clientName: 'TVHTML5',
        clientVersion: '7.20260707.07.00',
        userAgent:
          'Mozilla/5.0 (ChromiumStylePlatform) Cobalt/25.lts.30.1034943-gold (unlike Gecko), Unknown_TV_Unknown_0/Unknown (Unknown, Unknown)',
        hl: 'en',
        gl: 'US',
      },
    },
  },
  {
    key: 'tv-downgraded',
    clientName: 7,
    cookies: true,
    context: {
      client: {
        clientName: 'TVHTML5',
        clientVersion: '5.20260707',
        userAgent: 'Mozilla/5.0 (ChromiumStylePlatform) Cobalt/Version',
        hl: 'en',
        gl: 'US',
      },
    },
  },
  {
    key: 'android-vr',
    clientName: 28,
    context: {
      client: {
        clientName: 'ANDROID_VR',
        clientVersion: '1.65.10',
        deviceMake: 'Oculus',
        deviceModel: 'Quest 3',
        androidSdkVersion: 32,
        userAgent:
          'com.google.android.apps.youtube.vr.oculus/1.65.10 (Linux; U; Android 12L; eureka-user Build/SQ3A.220605.009.A1) gzip',
        osName: 'Android',
        osVersion: '12L',
        hl: 'en',
        gl: 'US',
      },
    },
  },
  {
    key: 'visionos',
    clientName: 101,
    context: {
      client: {
        clientName: 'VISIONOS',
        clientVersion: '1.02',
        deviceMake: 'Apple',
        deviceModel: 'RealityDevice17,1',
        userAgent:
          'Mozilla/5.0 (Macintosh; Intel Mac OS X 15_7_3) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15',
        osName: 'visionOS',
        osVersion: '26.5.23O471',
        hl: 'en',
        gl: 'US',
      },
    },
  },
  {
    key: 'ios-producer',
    clientName: 92,
    context: {
      client: {
        clientName: 'IOS_PRODUCER',
        clientVersion: '0.147.945',
        deviceMake: 'Apple',
        deviceModel: 'iPhone16,2',
        userAgent:
          'com.google.ios.youtubeproducer/0.147.945 (iPhone16,2; U; CPU iOS 18_3_2 like Mac OS X;)',
        osName: 'iPhone',
        osVersion: '18.3.2.22D82',
        hl: 'en',
        gl: 'US',
      },
    },
  },
  {
    key: 'android',
    clientName: 3,
    context: {
      client: {
        clientName: 'ANDROID',
        clientVersion: '21.26.364',
        androidSdkVersion: 30,
        userAgent: 'com.google.android.youtube/21.26.364 (Linux; U; Android 11) gzip',
        osName: 'Android',
        osVersion: '11',
        hl: 'en',
        gl: 'US',
      },
    },
  },
]);

/**
 * The exact request for one fallback client. The client name/version must
 * appear both in the context and in the request headers; the visitor id
 * ties the request to this browser's YouTube session. The user agent stays
 * in the context here, but it is also remembered for the URLs this client
 * returns: googlevideo refuses a media request that names another UA.
 */
export function buildAlternateRequest(
  client,
  { videoId, apiKey, visitorData, gl, hl } = {},
) {
  const clientContext = {
    ...client.context.client,
    ...(visitorData ? { visitorData } : {}),
    ...(hl ? { hl } : {}),
    ...(gl ? { gl } : {}),
  };

  const headers = {
    'Content-Type': 'application/json',
    'X-YouTube-Client-Name': String(client.clientName),
    'X-YouTube-Client-Version': clientContext.clientVersion,
    ...(visitorData ? { 'X-Goog-Visitor-Id': visitorData } : {}),
  };

  return {
    url: `https://www.youtube.com/youtubei/v1/player?prettyPrint=false${
      apiKey ? `&key=${encodeURIComponent(apiKey)}` : ''
    }`,
    headers,
    body: JSON.stringify({
      context: { ...client.context, client: clientContext },
      videoId,
      contentCheckOk: true,
      racyCheckOk: true,
    }),
  };
}

function hasStreamEntries(streamingData) {
  return (
    (Array.isArray(streamingData?.formats) && streamingData.formats.length > 0) ||
    (Array.isArray(streamingData?.adaptiveFormats) &&
      streamingData.adaptiveFormats.length > 0)
  );
}

/** Video streams that can actually be downloaded (no cipher, no SABR stub). */
export function countPlayableVideoFormats(streamingData) {
  const formats = [
    ...(Array.isArray(streamingData?.formats) ? streamingData.formats : []),
    ...(Array.isArray(streamingData?.adaptiveFormats)
      ? streamingData.adaptiveFormats
      : []),
  ];

  return formats.filter(
    (format) =>
      /^video\//i.test(format?.mimeType ?? '') &&
      typeof format?.url === 'string' &&
      format.url.length > 0,
  ).length;
}

function kindOf(mimeType) {
  if (/^audio\//i.test(mimeType ?? '')) return 'audio';
  if (/^video\//i.test(mimeType ?? '')) return 'video';
  return '';
}

/** A muxed stream carries an audio codec in the same file (itag 18, 22). */
function hasAudioCodec(mimeType) {
  return /mp4a/i.test(mimeType ?? '');
}

/**
 * Pick the best direct URL for a format from a freshly fetched response.
 * Exact itag wins; otherwise a compatible container/codec at the same
 * height (video) or bitrate (audio). Remuxing needs H.264/AAC in MP4.
 */
export function pickPlayableUrl(streamingData, target = {}) {
  const formats = [
    ...(Array.isArray(streamingData?.formats) ? streamingData.formats : []),
    ...(Array.isArray(streamingData?.adaptiveFormats)
      ? streamingData.adaptiveFormats
      : []),
  ].filter(
    (format) => typeof format?.url === 'string' && format.url.length > 0,
  );

  if (formats.length === 0) return null;

  const { itag, mimeType, height, audioTrackId } = target || {};
  const knowsAudioTracks = formats.some(
    (format) => typeof format.audioTrack?.id === 'string' && format.audioTrack.id,
  );
  const sameTrack = (format) =>
    !audioTrackId || format.audioTrack?.id === audioTrackId;

  if (itag != null) {
    const exact = formats.find(
      (format) => String(format.itag) === String(itag) && sameTrack(format),
    );
    if (exact) return exact.url;
  }

  const kind = kindOf(mimeType);
  if (!kind) return null;

  let pool = formats.filter((format) => kindOf(format.mimeType) === kind);

  if (kind === 'video') {
    pool = pool.filter(
      (format) =>
        /mp4/i.test(format.mimeType ?? '') && /avc1/i.test(format.mimeType ?? ''),
    );
    // A muxed target (progressive itag 18/22) must stay muxed: a video-only
    // track would be saved under the progressive download's name with no
    // sound. When this client has no muxed twin, the caller merges instead.
    if (hasAudioCodec(mimeType)) {
      pool = pool.filter((format) => hasAudioCodec(format.mimeType));
    }
  } else if (/mp4/i.test(mimeType ?? '')) {
    pool = pool.filter((format) => /audio\/mp4/i.test(format.mimeType ?? ''));
  }

  // Signed URLs of different language tracks often share an itag. When the
  // fresh response exposes track metadata, keep the language the caller chose;
  // a response that omits it still falls back to the old container match.
  if (audioTrackId && knowsAudioTracks) {
    pool = pool.filter((format) => format.audioTrack?.id === audioTrackId);
  }

  if (pool.length === 0) return null;

  if (kind === 'video') {
    const wanted = Number(height) || 0;
    if (wanted > 0) {
      // Never hand back a video at a different height: it would be saved
      // under the quality the user picked.
      const sameHeight = pool.filter(
        (format) => (Number(format.height) || 0) === wanted,
      );
      return sameHeight[0]?.url ?? null;
    }
    pool.sort(
      (a, b) => (Number(b.height) || 0) - (Number(a.height) || 0),
    );
    return pool[0]?.url ?? null;
  }

  pool.sort((a, b) => (Number(b.bitrate) || 0) - (Number(a.bitrate) || 0));
  return pool[0]?.url ?? null;
}

function pageWindow() {
  try {
    return typeof unsafeWindow !== 'undefined' ? unsafeWindow : window;
  } catch {
    return window;
  }
}

function areaOf(video) {
  return (video?.clientWidth || 0) * (video?.clientHeight || 0);
}

/** The main <video> for the current page, Shorts included. */
export function getVideoElement() {
  const { kind } = getPageDescriptor(window.location.href);
  const candidates = [];

  if (kind === 'shorts') {
    const reelVideo = document
      .querySelector(SEL.shortsActiveReel)
      ?.querySelector(SEL.videoAny);
    if (reelVideo) candidates.push(reelVideo);
  }

  const playerVideo = document.querySelector(SEL.videoInPlayer);
  if (playerVideo) candidates.push(playerVideo);

  candidates.push(...document.querySelectorAll(SEL.videoAny));

  const available = candidates.filter((video) => video?.isConnected);
  return available.sort((a, b) => areaOf(b) - areaOf(a))[0] ?? null;
}

/** Best human title available right now (DOM first, response title later). */
export function getTitle(videoId) {
  const cached = videoId ? responseCache.get(videoId)?.value : null;
  const fromResponse = cached?.videoDetails?.title;
  if (fromResponse) return fromResponse;

  const selectors = [
    'h1.ytd-watch-metadata yt-formatted-string',
    '#title h1 yt-formatted-string',
    `${SEL.shortsActiveReel} #video-title`,
  ];

  for (const selector of selectors) {
    const text = document.querySelector(selector)?.textContent?.trim();
    if (text) return text;
  }

  return (
    String(document.title || '')
      .replace(/\s*-\s*YouTube\s*$/, '')
      .trim() || 'YouTube'
  );
}

/** Synchronous snapshot used to build the menu shell. */
export function getContext() {
  const page = getPageDescriptor(window.location.href);
  return {
    page,
    videoId: page.videoId,
    title: getTitle(page.videoId),
    video: getVideoElement(),
  };
}

function collectCandidates(videoId) {
  const win = pageWindow();
  const candidates = [];

  const initial = win.ytInitialPlayerResponse;
  if (initial?.videoDetails?.videoId === videoId) candidates.push(initial);

  for (const selector of [SEL.moviePlayer, SEL.shortsPlayer]) {
    const player = document.querySelector(selector);
    try {
      const response = player?.getPlayerResponse?.();
      if (response?.videoDetails?.videoId === videoId) candidates.push(response);
    } catch (error) {
      debug('getPlayerResponse failed', selector, error);
    }
  }

  const raw = win.ytplayer?.config?.args?.raw_player_response;
  if (raw?.videoDetails?.videoId === videoId) candidates.push(raw);

  return candidates;
}

function readYtcfg(key) {
  try {
    return pageWindow().ytcfg?.get?.(key);
  } catch {
    return undefined;
  }
}

async function fetchPlayerResponse(videoId, { signal } = {}) {
  const apiKey = readYtcfg('INNERTUBE_API_KEY');
  const clientVersion = readYtcfg('INNERTUBE_CLIENT_VERSION');
  const clientName = readYtcfg('INNERTUBE_CONTEXT_CLIENT_NAME') || 1;
  const context = readYtcfg('INNERTUBE_CONTEXT');
  const visitorData = readYtcfg('VISITOR_DATA');

  if (apiKey) {
    try {
      const body = {
        context:
          context || {
            client: {
              clientName: 'WEB',
              clientVersion: clientVersion || '2.20250101.00.00',
              hl: readYtcfg('HL') || 'en',
              gl: readYtcfg('GL') || 'US',
              ...(visitorData ? { visitorData } : {}),
            },
          },
        videoId,
        contentCheckOk: true,
        racyCheckOk: true,
      };

      const json = await fetchJson(
        `https://www.youtube.com/youtubei/v1/player?key=${encodeURIComponent(apiKey)}&prettyPrint=false`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Youtube-Client-Name': String(clientName),
            'X-Youtube-Client-Version': String(clientVersion || ''),
            ...(visitorData ? { 'X-Goog-Visitor-Id': visitorData } : {}),
          },
          data: JSON.stringify(body),
          signal,
        },
      );

      if (json?.videoDetails?.videoId === videoId) return json;
    } catch (error) {
      debug('Innertube player request failed', error);
    }
  }

  try {
    const html = await fetchText(
      `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}&hl=en`,
      { signal },
    );
    const parsed = extractPlayerResponse(html);
    if (parsed?.videoDetails?.videoId === videoId) return parsed;
  } catch (error) {
    debug('watch page player response failed', error);
  }

  return null;
}

/**
 * Which cookie modes to try for a client. Only the TV clients work with the
 * user's session (yt-dlp sends cookies for them); the mobile clients are
 * asked without cookies, because with a web session YouTube can answer them
 * with SABR stubs instead of direct URLs. The other mode is the fallback:
 * whichever way YouTube treats this client today, one of the two works.
 */
export function alternateCookieModes(client) {
  return client?.cookies === true ? [false, true] : [true, false];
}

/** One player request for one fallback client; null when it has no URLs. */
async function requestAlternateStreamingData(videoId, client, { signal } = {}) {
  const request = buildAlternateRequest(client, {
    videoId,
    apiKey: readYtcfg('INNERTUBE_API_KEY'),
    visitorData: readYtcfg('VISITOR_DATA'),
    gl: readYtcfg('GL'),
    hl: readYtcfg('HL'),
  });

  for (const anonymous of alternateCookieModes(client)) {
    if (signal?.aborted) return null;

    try {
      const json = await fetchJson(request.url, {
        method: 'POST',
        headers: request.headers,
        data: request.body,
        timeout: 6000,
        anonymous,
        signal,
      });

      const streamingData = json?.streamingData;
      if (streamingData) {
        const clientIndex = FALLBACK_CLIENTS.indexOf(client);
        for (const format of [
          ...(Array.isArray(streamingData.formats) ? streamingData.formats : []),
          ...(Array.isArray(streamingData.adaptiveFormats)
            ? streamingData.adaptiveFormats
            : []),
        ]) {
          const raw = format?.url;
          if (typeof raw !== 'string' || !raw) continue;
          rememberUrlUserAgent(raw, client);
          // A refused menu URL must send the refresh to the next client,
          // not back to the one that signed this dead URL.
          if (clientIndex >= 0) rememberIssued(raw, clientIndex);
        }
      }
      if (streamingData && countPlayableVideoFormats(streamingData) > 0) {
        logInfo('alternate client returned direct urls', {
          client: client.key,
          cookies: !anonymous,
          playable: countPlayableVideoFormats(streamingData),
        });
        return streamingData;
      }

      logInfo('alternate client returned no direct urls', {
        client: client.key,
        cookies: !anonymous,
        status: json?.playabilityStatus?.status ?? 'empty',
        // YouTube explains UNPLAYABLE/LOGIN_REQUIRED here; it is the only
        // clue for a region or age gate that hides the video from a client.
        reason: String(json?.playabilityStatus?.reason ?? '').slice(0, 200) || null,
        formats: hasStreamEntries(streamingData),
      });
    } catch (error) {
      logInfo('alternate client failed', {
        client: client.key,
        cookies: !anonymous,
        status: error?.status ?? null,
        message: error?.message ?? null,
      });
    }
  }

  return null;
}

/**
 * Ask Innertube with fallback clients and keep the responses that carry
 * direct URLs. `stopWhen` lets the caller stop as soon as one answer is good
 * enough: the menu needs one complete pair, not every client's copy. Cached
 * per video, so opening the menu again does not repeat the requests.
 */
async function fetchAlternateStreamingData(videoId, { signal, stopWhen } = {}) {
  const cached = refreshCache.get(videoId);
  if (cached && Date.now() - cached.at < REFRESH_TTL_MS) {
    logInfo('alternate responses from cache', {
      videoId,
      clients: cached.list.length,
    });
    return cached.list;
  }

  const list = [];

  for (let index = 0; index < FALLBACK_CLIENTS.length; index += 1) {
    if (signal?.aborted || list.length >= MAX_ALTERNATE_CLIENTS) break;

    const client = FALLBACK_CLIENTS[index];
    const streamingData = await requestAlternateStreamingData(videoId, client, {
      signal,
    });
    if (streamingData) {
      if (list.length === 0) preferredClient.set(videoId, index);
      list.push(streamingData);
      logInfo('alternate response kept', { client: client.key, index });
      if (stopWhen?.(streamingData, list)) break;
    }
  }

  if (!signal?.aborted) {
    if (list.length === 0) {
      logWarn('no alternate client returned direct urls', { videoId });
    } else {
      logInfo('alternate responses cached', { videoId, clients: list.length });
    }
    refreshCache.set(videoId, { at: Date.now(), list });
  }
  return list;
}

/**
 * Whether another client is worth asking for direct URLs. The page response
 * can be usable yet incomplete: its muxed 360p downloads, while 720p exists
 * only as SABR stubs. Asking only when nothing at all is playable would leave
 * that 720p unavailable on every video whose 360p still works.
 */
export function needsAlternateStreamingData(
  streamingData,
  maxHeight = MAX_HEIGHT,
) {
  if (!streamingData) return false;
  if (countPlayableVideoFormats(streamingData) === 0) return true;

  return (
    maxPlayableHeight(streamingData, maxHeight) <
    maxVideoHeight(streamingData, maxHeight)
  );
}

export async function ensurePlayableStreamingData(videoId, streamingData, { signal } = {}) {
  if (!streamingData || !hasStreamEntries(streamingData)) return streamingData;
  if (!needsAlternateStreamingData(streamingData)) return streamingData;

  const playable = countPlayableVideoFormats(streamingData) > 0;

  logInfo(
    playable
      ? 'page response is missing a playable quality, asking alternate clients'
      : 'page response has no direct urls, asking alternate clients',
    { videoId },
  );

  // One complete answer is enough: the menu only needs a signed pair, and
  // each extra client is another round trip before the menu can open.
  const target = maxVideoHeight(streamingData);
  const alternates = await fetchAlternateStreamingData(videoId, {
    signal,
    stopWhen: (candidate) => maxPlayableHeight(candidate) >= target,
  });
  if (alternates.length === 0) return streamingData;

  // The page keeps its own (working) progressive URL and gains the adaptive
  // tracks another client could sign. Replacing the response would trade a
  // playable 360p for a mergeable 720p; merging offers both.
  return playable
    ? mergeStreamingData(streamingData, ...alternates)
    : alternates[0];
}

function rememberIssued(raw, index) {
  issuedUrls.set(mediaUrlKey(raw), index);
  while (issuedUrls.size > MAX_ISSUED_URLS) {
    issuedUrls.delete(issuedUrls.keys().next().value);
  }
}

/**
 * A newly issued URL for one stream, used after a 403. googlevideo serves
 * only a few megabytes per URL, so a long download needs a new one
 * repeatedly: every call makes a new player request and never reuses a
 * cached response. `target` is `{ itag, mimeType, height }`; `failed` is the
 * URL that was just refused, and the client that issued it is asked last so
 * a bad client does not trap the download.
 */
export async function refreshStreamUrl(videoId, target, { signal, failed } = {}) {
  if (!videoId) return null;

  const size = FALLBACK_CLIENTS.length;
  const failedIndex = failed ? issuedUrls.get(mediaUrlKey(failed)) : undefined;
  const start = Number.isInteger(failedIndex)
    ? (failedIndex + 1) % size
    : (preferredClient.get(videoId) ?? 0);

  for (let step = 0; step < size; step += 1) {
    if (signal?.aborted) return null;

    const index = (start + step) % size;
    const client = FALLBACK_CLIENTS[index];
    const streamingData = await requestAlternateStreamingData(videoId, client, {
      signal,
    });
    if (!streamingData) continue;

    const url = pickPlayableUrl(streamingData, target);
    if (!url || url === failed) continue;

    preferredClient.set(videoId, index);
    rememberIssued(url, index);
    rememberUrlUserAgent(url, client);
    logInfo('fresh stream url', {
      videoId,
      itag: target?.itag,
      height: target?.height ?? null,
      client: client.key,
      failed: urlInfo(failed),
      url: urlInfo(url),
    });
    return url;
  }

  logWarn('stream refresh found no url', {
    videoId,
    itag: target?.itag ?? null,
    height: target?.height ?? null,
    failed: urlInfo(failed),
  });
  return null;
}

/**
 * An adaptive H.264 + AAC pair at one height, from a freshly fetched
 * response. Used when a progressive stream is refused: googlevideo serves
 * some clients' progressive URLs with 403, while the adaptive tracks of the
 * same clients answer range requests normally.
 */
export function pickAdaptivePairFormats(
  streamingData,
  height,
  preferredLanguage = '',
  preferredTrackId = '',
) {
  const formats = (
    Array.isArray(streamingData?.adaptiveFormats) ? streamingData.adaptiveFormats : []
  ).filter((format) => typeof format?.url === 'string' && format.url.length > 0);

  if (formats.length === 0) return null;

  const wanted = Number(height) || 0;

  const videos = formats.filter(
    (format) =>
      /^video\/mp4/i.test(format?.mimeType ?? '') &&
      /avc1/i.test(format?.mimeType ?? '') &&
      (wanted <= 0 || (Number(format.height) || 0) === wanted),
  );
  const audios = selectAdaptiveAudioTracks(
    streamingData,
    preferredLanguage,
    preferredTrackId,
  );

  if (videos.length === 0 || audios.length === 0) return null;

  videos.sort((a, b) => (Number(b.height) || 0) - (Number(a.height) || 0));

  return { video: videos[0], audio: audios[0].format, audios };
}

/**
 * Ask the fallback clients for an adaptive pair at `height`. The client that
 * issued the refused URL is asked last, like `refreshStreamUrl`.
 */
export async function fetchAdaptivePair(
  videoId,
  height,
  { signal, failed, preferredLanguage = '', preferredTrackId = '' } = {},
) {
  if (!videoId) return null;

  const size = FALLBACK_CLIENTS.length;
  const failedIndex = failed ? issuedUrls.get(mediaUrlKey(failed)) : undefined;
  const start = Number.isInteger(failedIndex)
    ? (failedIndex + 1) % size
    : (preferredClient.get(videoId) ?? 0);

  for (let step = 0; step < size; step += 1) {
    if (signal?.aborted) return null;

    const index = (start + step) % size;
    const client = FALLBACK_CLIENTS[index];
    const streamingData = await requestAlternateStreamingData(videoId, client, {
      signal,
    });
    if (!streamingData) continue;

    const pair = pickAdaptivePairFormats(
      streamingData,
      height,
      preferredLanguage,
      preferredTrackId,
    );
    if (!pair) {
      logInfo('alternate client has no adaptive pair at this height', {
        client: client.key,
        height,
      });
      continue;
    }

    preferredClient.set(videoId, index);
    logInfo('adaptive pair found', {
      client: client.key,
      height,
      videoItag: pair.video.itag,
      audioItag: pair.audio.itag,
    });
    return pair;
  }

  logWarn('no adaptive pair found', { videoId, height });
  return null;
}

/**
 * Resolve the player response for a video id.
 * Throws YD-2002 only when no response could be found at all; a response
 * without streamingData is returned so thumbnails can still use its title.
 */
export async function getPlayerResponse(videoId, { signal } = {}) {
  if (!videoId) {
    throw makeError(ERR.PLAYER, new Error('no video id'));
  }

  const cached = responseCache.get(videoId);
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) {
    logInfo('player response from cache', { videoId });
    return cached.value;
  }

  const candidates = collectCandidates(videoId);
  const chosen =
    candidates.find((response) => response?.streamingData) ?? candidates[0] ?? null;

  if (chosen) {
    // A paused page may not have requested media yet; its response URL can
    // still carry the PO token the download will need.
    rememberStreamingDataToken(chosen.streamingData, videoId);
    logInfo('player response found on the page', {
      videoId,
      candidates: candidates.length,
      playable: countPlayableVideoFormats(chosen.streamingData),
      status: chosen.playabilityStatus?.status ?? null,
    });
    const streamingData = await ensurePlayableStreamingData(
      videoId,
      chosen.streamingData,
      { signal },
    );
    const value =
      streamingData && streamingData !== chosen.streamingData
        ? { ...chosen, streamingData }
        : chosen;

    // An aborted menu load may have skipped the alternate clients; do not
    // cache that partial result.
    if (!signal?.aborted) responseCache.set(videoId, { value, at: Date.now() });
    return value;
  }

  logInfo('no page player response, asking the network', { videoId });
  const fetched = await fetchPlayerResponse(videoId, { signal });
  if (!fetched) {
    logWarn('player response not found', { videoId });
    throw makeError(ERR.RESPONSE, new Error('player response not found'));
  }

  logInfo('player response fetched', {
    videoId,
    playable: countPlayableVideoFormats(fetched.streamingData),
    status: fetched.playabilityStatus?.status ?? null,
    title: fetched.videoDetails?.title ?? null,
  });

  rememberStreamingDataToken(fetched.streamingData, videoId);

  const streamingData = await ensurePlayableStreamingData(
    videoId,
    fetched.streamingData,
    { signal },
  );
  const value =
    streamingData && streamingData !== fetched.streamingData
      ? { ...fetched, streamingData }
      : fetched;

  if (!signal?.aborted) responseCache.set(videoId, { value, at: Date.now() });
  return value;
}

export function clearPlayerCache() {
  responseCache.clear();
  refreshCache.clear();
  preferredClient.clear();
  issuedUrls.clear();
  userAgents.clear();
}
