/**
 * Media downloads from googlevideo.com.
 *
 * YouTube signs every media URL and may additionally require a PO token
 * (`pot`). The page's own player requests are fully authorised — they carry
 * both the deciphered `n` parameter and the token — so the most reliable
 * download strategy is to reuse the exact URL the player asked for.
 *
 * We observe the player's requests (PerformanceObserver plus transparent
 * fetch/XHR hooks), keep their URLs by itag, and try, in order:
 *   1. the player's own URL for this stream;
 *   2. the response URL as is (it may come from another client);
 *   3. the response URL with a token captured for the same video;
 *   4. the same list through the page's `fetch` (player context/CORS);
 *   5. after a 403, a newly issued URL from the player (`refreshUrl`),
 *      including in the middle of a download: googlevideo serves only a few
 *      megabytes per URL, so the stuck chunk resumes at its own offset.
 */

import { ERR } from './constants.js';
import { fetchArrayBuffer, fetchArrayBufferPage } from './http.js';
import { debug, logInfo, logWarn, makeError, urlInfo } from './log.js';
import { getPageDescriptor } from '../utils/formats.js';

const POT_TTL_MS = 6 * 60 * 60 * 1000;
const MAX_ENTRIES = 40;
const RETRY_DELAY_MS = 700;
const POT_WAIT_MS = 1500;
const MAX_FRESH_URLS = 3;
const CHUNK_PARAMS = ['range', 'rn', 'rbum'];
const MEDIA_HEADERS = Object.freeze({ Referer: 'https://www.youtube.com/' });

const entries = [];
const patched = new WeakSet();
let observer = null;

function parseUrl(input) {
  try {
    return new URL(String(input), 'https://www.youtube.com');
  } catch {
    return null;
  }
}

/** Host of a URL for a diagnostic message; never throws. */
function hostOf(input) {
  if (!input) return null;
  try {
    return new URL(String(input)).host || null;
  } catch {
    return null;
  }
}

/** The video whose page is open right now, when it can be determined. */
function currentVideoId() {
  try {
    return getPageDescriptor(globalThis.location?.href).videoId;
  } catch {
    return null;
  }
}

function isMediaUrl(url) {
  if (!url) return false;
  if (url.hostname !== 'googlevideo.com' && !url.hostname.endsWith('.googlevideo.com')) {
    return false;
  }
  return url.pathname.includes('/videoplayback');
}

function identityOf(url) {
  return {
    id: url.searchParams.get('id') || '',
    itag: url.searchParams.get('itag') || '',
    mime: String(url.searchParams.get('mime') || '').toLowerCase(),
  };
}

/**
 * A stream is identified by its itag (+ mime when both sides know it). The
 * `id` parameter names the video's media, not the format — every format of
 * one video shares it — so it must never select a stream: matching by id
 * hands back another format's URL (audio when video was asked for). It is
 * still useful as a secondary check that both URLs belong to the same media.
 */
function sameStream(a, b) {
  if (!a.itag || !b.itag || a.itag !== b.itag) return false;
  if (a.mime && b.mime && a.mime !== b.mime) return false;
  if (a.id && b.id && a.id !== b.id) return false;
  return true;
}

/**
 * SABR endpoints are POST-only: a plain GET of such a URL never returns the
 * media file. Only the token written into a SABR request is reusable.
 */
function isSabr(url) {
  const sabr = url.searchParams.get('sabr');
  if (sabr !== null && sabr !== '0') return true;
  return /\/sabr(?:\/|$)/.test(url.pathname);
}

/** Drop per-chunk parameters; the resulting URL serves the whole file. */
function withoutChunkParams(url) {
  let changed = false;
  for (const name of CHUNK_PARAMS) {
    if (url.searchParams.has(name)) {
      url.searchParams.delete(name);
      changed = true;
    }
  }
  return changed ? url.toString() : url.href;
}

/** Journal the fact that a URL carried per-chunk params, without values. */
function logChunkParams(rawUrl, parsed) {
  if (!parsed) return;
  const present = CHUNK_PARAMS.filter((name) => parsed.searchParams.has(name));
  if (present.length === 0) return;
  logInfo('media url carried chunk params', {
    url: urlInfo(rawUrl),
    params: present,
  });
}

/** Store a PO token on its own: it belongs to the video, not to one stream. */
function rememberToken(identity, pot, videoId, now) {
  const duplicate = entries.findIndex(
    (candidate) =>
      candidate.pot === pot &&
      !candidate.url &&
      candidate.videoId === (videoId || null),
  );
  if (duplicate >= 0) entries.splice(duplicate, 1);

  entries.push({ ...identity, videoId: videoId || null, url: null, pot, at: now });
  while (entries.length > MAX_ENTRIES) entries.shift();
}

/** Remember a media request the page made, with its URL and token. */
export function rememberMediaUrl(rawUrl, now = Date.now(), videoId = currentVideoId()) {
  const url = parseUrl(rawUrl);
  if (!url || !isMediaUrl(url)) return;

  const identity = identityOf(url);
  const pot = url.searchParams.get('pot');

  // A request without an itag cannot be told apart from the other formats,
  // and a SABR request is not a media URL at all (GETting it returns no
  // file). In both cases only the token is useful; it is shared by every
  // format of this video.
  if (!identity.itag || isSabr(url)) {
    if (!pot) return;
    rememberToken(identity, pot, videoId, now);
    logInfo('captured media token', {
      sabr: isSabr(url),
      itag: identity.itag || null,
      videoId: videoId || null,
    });
    return;
  }

  const entry = {
    ...identity,
    videoId: videoId || null,
    url: withoutChunkParams(url),
    pot,
    at: now,
  };

  // The same stream requested again for the same video replaces its older
  // entry. Entries are kept apart across videos: a stale capture from the
  // previous page must not be overwritten by, or overwrite, this one.
  const index = entries.findIndex(
    (candidate) =>
      candidate.videoId === entry.videoId && sameStream(candidate, entry),
  );
  if (index >= 0) entries.splice(index, 1);
  else {
    logInfo('captured media stream', {
      host: url?.host ?? null,
      itag: entry.itag,
      mime: entry.mime,
      hasPot: Boolean(pot),
      videoId: entry.videoId,
    });
  }
  entries.push(entry);

  while (entries.length > MAX_ENTRIES) entries.shift();
}

/**
 * Pull a PO token out of a player response before the player has asked for
 * any media. A paused video may not have hit googlevideo yet, so a signed URL
 * in the response is then the only place a token can come from. Only the
 * token is kept: the response URL itself was never tested, and the token is
 * reused for every format of the video, including fallback clients' URLs.
 */
export function rememberStreamingDataToken(
  streamingData,
  videoId = currentVideoId(),
  now = Date.now(),
) {
  const formats = [
    ...(Array.isArray(streamingData?.formats) ? streamingData.formats : []),
    ...(Array.isArray(streamingData?.adaptiveFormats)
      ? streamingData.adaptiveFormats
      : []),
  ];

  const urls = formats
    .map((format) => format?.url)
    .filter((url) => typeof url === 'string' && url);

  if (typeof streamingData?.serverAbrStreamingUrl === 'string') {
    urls.push(streamingData.serverAbrStreamingUrl);
  }

  let captured = 0;

  for (const rawUrl of urls) {
    const url = parseUrl(rawUrl);
    const pot = url?.searchParams.get('pot');
    if (!url || !pot) continue;

    rememberToken(identityOf(url), pot, videoId, now);
    captured += 1;
  }

  if (captured > 0) {
    logInfo('player response pot captured', { videoId, tokens: captured });
  }
}

/** The player's own URL for the same stream, while it is still fresh. */
function findEntry(rawUrl, now) {
  const url = parseUrl(rawUrl);
  if (!url) return null;

  const { id, itag, mime } = identityOf(url);
  if (!itag) return null;

  const wanted = currentVideoId();
  let tokenOnly = null;

  for (let index = entries.length - 1; index >= 0; index -= 1) {
    const entry = entries[index];
    if (now - entry.at >= POT_TTL_MS) continue;
    if (wanted && entry.videoId && entry.videoId !== wanted) continue;
    if (!sameStream(entry, { id, itag, mime })) continue;
    if (entry.url) return entry;
    if (!tokenOnly) tokenOnly = entry;
  }

  return tokenOnly;
}

export function capturedUrlFor(rawUrl, now = Date.now()) {
  return findEntry(rawUrl, now)?.url ?? null;
}

/**
 * A PO token for this media URL: the token of the same stream, otherwise any
 * fresh token from this page (GVS tokens are bound to the video, not the
 * stream, so a token captured for one format works for the others).
 */
export function potFor(rawUrl, now = Date.now()) {
  const exact = findEntry(rawUrl, now);
  if (exact?.pot) return exact.pot;

  const wanted = currentVideoId();

  for (let index = entries.length - 1; index >= 0; index -= 1) {
    const entry = entries[index];
    if (now - entry.at >= POT_TTL_MS || !entry.pot) continue;
    if (wanted && entry.videoId && entry.videoId !== wanted) continue;
    return entry.pot;
  }

  return null;
}

/** Add or replace the `pot` parameter without touching anything else. */
export function applyPot(url, pot) {
  if (!pot) return url;

  const parsed = parseUrl(url);
  if (!parsed) return url;

  parsed.searchParams.set('pot', pot);
  return parsed.toString();
}

/**
 * Ordered, de-duplicated URLs to try for one stream. A token captured from
 * the page is only valid for URLs of the page's own client, so the URL as
 * it came (e.g. from another client) is tried before that token is added.
 */
export function mediaRequestUrls(rawUrl, now = Date.now()) {
  if (!rawUrl) return [];

  // A URL can arrive from the player or from another client carrying the
  // player's per-chunk parameters. `range` makes the server serve only that
  // slice (the probe succeeds, the 2 MB chunk is cut short); `rn`/`rbum` are
  // a spent budget. The captured URLs are already stripped in
  // `rememberMediaUrl`, the freshly issued ones must be stripped here.
  const parsed = parseUrl(rawUrl);
  const raw = parsed ? withoutChunkParams(parsed) : rawUrl;
  logChunkParams(rawUrl, parsed);

  const urls = [];

  const captured = capturedUrlFor(rawUrl, now);
  if (captured) urls.push(captured);

  urls.push(raw);

  const pot = potFor(rawUrl, now);
  if (pot) {
    logInfo('media url uses captured pot', { url: urlInfo(raw) });
    urls.push(applyPot(raw, pot));
  }

  return [...new Set(urls)];
}

export function clearMediaUrls() {
  entries.length = 0;
}

function pageWindow() {
  try {
    return typeof unsafeWindow !== 'undefined' ? unsafeWindow : null;
  } catch {
    return null;
  }
}

/**
 * Capture media URLs at request time. The wrapper is transparent: it never
 * changes the request, its result, or throws into the page.
 */
function installRequestHook() {
  const win = pageWindow();
  if (!win) return;

  try {
    const original = win.fetch;
    if (typeof original === 'function' && !patched.has(original)) {
      const wrapper = function ydFetch(input, _init) {
        try {
          rememberMediaUrl(typeof input === 'string' ? input : input?.url);
        } catch {
          // Capture must never break the page's own request.
        }
        return Reflect.apply(original, this, arguments);
      };
      win.fetch = wrapper;
      patched.add(wrapper);
    }
  } catch (error) {
    debug('fetch capture hook failed', error);
  }

  try {
    const proto = win.XMLHttpRequest?.prototype;
    const original = proto?.open;
    if (typeof original === 'function' && !patched.has(original)) {
      const wrapper = function ydOpen(method, url, _async, _user, _password) {
        try {
          rememberMediaUrl(url);
        } catch {
          // Same guarantee as for fetch.
        }
        return Reflect.apply(original, this, arguments);
      };
      proto.open = wrapper;
      patched.add(wrapper);
    }
  } catch (error) {
    debug('xhr capture hook failed', error);
  }
}

/** Start collecting the player's media URLs. Returns a stop function. */
export function startMediaCapture() {
  installRequestHook();

  if (observer) return () => {};

  const win = pageWindow();
  const Observer =
    win?.PerformanceObserver ??
    (typeof PerformanceObserver !== 'undefined' ? PerformanceObserver : null);
  if (typeof Observer !== 'function') return () => {};

  try {
    observer = new Observer((list) => {
      for (const entry of list.getEntries()) rememberMediaUrl(entry.name);
    });
  } catch {
    observer = null;
    return () => {};
  }

  try {
    observer.observe({ type: 'resource', buffered: true });
  } catch {
    try {
      observer.observe({ entryTypes: ['resource'] });
    } catch {
      observer.disconnect();
      observer = null;
      return () => {};
    }
  }

  // Seed from entries recorded before the observer started.
  try {
    const perf = win?.performance ?? globalThis.performance;
    for (const entry of perf?.getEntriesByType?.('resource') ?? []) {
      rememberMediaUrl(entry.name);
    }
  } catch {
    // Resource Timing may be unavailable.
  }

  return () => {
    observer?.disconnect();
    observer = null;
  };
}

function wait(ms, signal) {
  return new Promise((resolve) => {
    if (signal?.aborted) {
      resolve();
      return;
    }

    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);

    function onAbort() {
      clearTimeout(timer);
      resolve();
    }

    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

/**
 * Download a media stream, healing the common 401/403 denials:
 *   - the player's own signed URL, when we captured it;
 *   - the response URL unchanged;
 *   - a captured PO token applied to the response URL;
 *   - the page's `fetch` for each candidate;
 *   - a newly issued URL from the player (`refreshUrl`), both for a whole
 *     failed attempt and for a chunk refused mid-download; the download
 *     then continues from that chunk instead of starting over.
 * Only an explicit abort stops the chain.
 */
export async function fetchMediaArrayBuffer(url, options = {}) {
  const { signal, refreshUrl, headersForUrl, ...rest } = options;
  let refreshCalls = 0;
  let emptyRefreshes = 0;

  const refresh = async (info = {}) => {
    refreshCalls += 1;
    const next = await refreshUrl(info);
    if (!next) emptyRefreshes += 1;
    logInfo('media refresh', {
      failed: urlInfo(info.failed),
      fresh: urlInfo(next),
      range: info.start === undefined ? null : `${info.start}-${info.end}`,
      call: refreshCalls,
    });
    return next;
  };

  const mediaOptions = {
    ...rest,
    media: true,
    headers: { ...MEDIA_HEADERS, ...(rest.headers || {}) },
    ...(typeof refreshUrl === 'function' ? { refreshUrl: refresh } : {}),
  };

  let lastError = null;
  let lastCandidate = null;

  const attempt = async (loader, candidate, label) => {
    try {
      const value = await loader(candidate);
      logInfo('media candidate ok', {
        via: label,
        url: urlInfo(candidate),
        bytes: value?.byteLength ?? 0,
      });
      return value;
    } catch (error) {
      lastError = error;
      lastCandidate = candidate;
      logInfo('media candidate failed', {
        via: label,
        url: urlInfo(candidate),
        status: error?.status ?? null,
        message: error?.message ?? null,
      });
      if (signal?.aborted) throw error;
      return undefined;
    }
  };

  const tryAll = async (loader, urls, label) => {
    for (const candidate of urls) {
      const value = await attempt(loader, candidate, label);
      if (value) return value;
    }
    return undefined;
  };

  const requestOptions = (candidate) => ({
    ...mediaOptions,
    headers: {
      ...mediaOptions.headers,
      ...(typeof headersForUrl === 'function' ? headersForUrl(candidate) : {}),
    },
  });

  const viaRequest = (candidate) =>
    fetchArrayBuffer(candidate, requestOptions(candidate));
  const viaPage = (candidate) =>
    fetchArrayBufferPage(candidate, { ...options, media: true });

  let value = await tryAll(viaRequest, mediaRequestUrls(url), 'request');
  if (value) return value;

  await wait(RETRY_DELAY_MS, signal);
  if (signal?.aborted) throw lastError;

  value = await tryAll(viaRequest, mediaRequestUrls(url), 'request-retry');
  if (value) return value;

  value = await tryAll(viaPage, mediaRequestUrls(url), 'page');
  if (value) return value;

  const denied = lastError?.status === 401 || lastError?.status === 403;

  // A fresh player response only helps when the URL itself was rejected;
  // for a flaky connection it would just add another failing request.
  if (denied && typeof refreshUrl === 'function') {
    // A fresh URL can be as dead as the one it replaced. Every refresh starts
    // after the client that signed the failed URL, so a few rounds walk the
    // remaining clients without asking the user to retry.
    const tried = new Set();

    for (let round = 0; round < MAX_FRESH_URLS; round += 1) {
      const failed = lastCandidate;
      let fresh = null;
      try {
        fresh = await refresh({ signal, failed });
      } catch (error) {
        debug('stream refresh failed', error?.status ?? error?.message);
        if (signal?.aborted) throw error;
        break;
      }

      if (!fresh || tried.has(fresh)) break;
      tried.add(fresh);

      // A refreshed URL is usually from another client, so its own role is
      // the best chance; tokens captured from the page go after it.
      const freshUrls = [
        fresh,
        ...mediaRequestUrls(fresh).filter((candidate) => candidate !== fresh),
      ];

      value = await tryAll(viaRequest, freshUrls, 'fresh-request');
      if (value) return value;

      value = await tryAll(viaPage, freshUrls, 'fresh-page');
      if (value) return value;

      // A network failure is not a dead client: stop instead of sweeping.
      if (lastError?.status !== 401 && lastError?.status !== 403) break;
    }
  }

  await wait(POT_WAIT_MS, signal);
  if (signal?.aborted) throw lastError;

  value = await tryAll(viaPage, mediaRequestUrls(url), 'page-final');
  if (value) return value;

  logWarn('media download failed', {
    url: urlInfo(lastCandidate),
    status: lastError?.status ?? null,
    detail: lastError?.detail ?? lastError?.message ?? null,
    captured: entries.length,
    refreshes: refreshCalls,
  });

  if (denied) {
    // A denial is different from a flaky connection: tell the user that
    // retrying the same quality is unlikely to help.
    const error = makeError(ERR.DENIED, lastError);
    error.status = lastError.status;
    if (lastError.detail) error.detail = lastError.detail;
    // Visible in the console without yd_debug: what was refused, and
    // whether the player was able to issue a replacement URL.
    error.media = {
      host: hostOf(lastCandidate),
      refreshes: refreshCalls,
      emptyRefreshes,
      captured: entries.length,
    };
    logWarn('media request denied', error.media);
    throw error;
  }

  throw lastError ?? makeError(ERR.NETWORK, new Error('no media URL'));
}
