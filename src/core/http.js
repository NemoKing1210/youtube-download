/**
 * Network helpers built on GM_xmlhttpRequest so cross-origin media and the
 * Innertube API are reachable from the userscript sandbox. Falls back to
 * fetch when no manager API is present (e.g. a plain browser test page).
 */

import { ERR } from './constants.js';
import { makeError, debug, logInfo, logWarn, urlInfo } from './log.js';

const DETAIL_LIMIT = 300;

export function hasGM() {
  return typeof GM_xmlhttpRequest === 'function';
}

function abortError() {
  return makeError(ERR.NETWORK, new Error('aborted'));
}

/**
 * One request with progress + abort support.
 * Resolves with { status, headers, response }; rejects for network failures.
 */
export function gmRequest({
  url,
  method = 'GET',
  headers = {},
  data,
  responseType = 'text',
  timeout = 60000,
  anonymous = false,
  onProgress,
  signal,
}) {
  if (hasGM()) {
    return new Promise((resolve, reject) => {
      if (signal?.aborted) {
        reject(abortError());
        return;
      }

      let handle;
      const onAbort = () => {
        try {
          handle?.abort();
        } catch {
          // Already finished.
        }
        reject(abortError());
      };

      try {
        handle = GM_xmlhttpRequest({
          url,
          method,
          headers,
          data,
          responseType,
          timeout,
          anonymous,
          onprogress: (event) => {
            onProgress?.(event);
          },
          onload: (response) => {
            signal?.removeEventListener('abort', onAbort);
            resolve({
              status: response.status,
              headers: response.responseHeaders,
              response: response.response,
            });
          },
          onerror: () => {
            signal?.removeEventListener('abort', onAbort);
            reject(makeError(ERR.NETWORK, new Error('network error')));
          },
          ontimeout: () => {
            signal?.removeEventListener('abort', onAbort);
            reject(makeError(ERR.NETWORK, new Error('timeout')));
          },
          onabort: () => {
            signal?.removeEventListener('abort', onAbort);
            reject(abortError());
          },
        });
      } catch (error) {
        signal?.removeEventListener('abort', onAbort);
        reject(makeError(ERR.NETWORK, error));
        return;
      }

      signal?.addEventListener('abort', onAbort, { once: true });
    });
  }

  return fetchFallback({
    url,
    method,
    headers,
    data,
    responseType,
    anonymous,
    signal,
    onProgress,
  });
}

async function fetchFallback({ url, method, headers, data, responseType, anonymous, signal }) {
  try {
    const response = await fetch(url, {
      method,
      headers,
      body: data,
      credentials: anonymous ? 'omit' : 'include',
      signal,
    });

    const body =
      responseType === 'arraybuffer'
        ? await response.arrayBuffer()
        : responseType === 'blob'
          ? await response.blob()
          : await response.text();

    return { status: response.status, headers: '', response: body };
  } catch (error) {
    throw makeError(ERR.NETWORK, error);
  }
}

export async function fetchText(url, options = {}) {
  const result = await gmRequest({ ...options, url, responseType: 'text' });
  assertOk(result);
  return result.response;
}

export async function fetchJson(url, options = {}) {
  const text = await fetchText(url, options);
  try {
    return JSON.parse(text);
  } catch (error) {
    throw makeError(ERR.NETWORK, error);
  }
}

/** The total size declared by a 206 `Content-Range: bytes 0-1/12345`. */
export function parseContentRange(value) {
  const match = /^bytes\s+\d+-\d+\/(\d+)\s*$/i.exec(String(value ?? '').trim());
  return match ? Number(match[1]) : null;
}

/**
 * googlevideo serves a body only when the request names an explicit
 * bounded range; a plain GET of the same URL is answered with 403. So a
 * media download always starts with a tiny range request: it measures a
 * file whose length its format does not declare, and proves that ranges are
 * honoured at all. A userscript manager may drop the Range header; the
 * server then answers 200 with the whole file. That body is the download
 * itself — using it avoids fetching the file once per chunk, which never
 * passes the exact-size check and restarts the whole attempt.
 */
const PROBE_RANGE = 'bytes=0-1';

async function probeMedia(url, { headers = {}, signal } = {}) {
  const empty = { total: 0, body: null, headers: '' };
  try {
    const result = await gmRequest({
      url,
      headers: { ...headers, Range: PROBE_RANGE },
      responseType: 'arraybuffer',
      signal,
    });

    if (result.status !== 206) {
      if (result.status >= 200 && result.status < 300) {
        const body = asArrayBuffer(result.response);
        logInfo('media probe: server ignored Range, body is the whole file', {
          url: urlInfo(url),
          status: result.status,
          bytes: body?.byteLength ?? 0,
        });
        return { total: 0, body: result.response, headers: result.headers };
      }

      logInfo('media probe: not a range response', {
        url: urlInfo(url),
        status: result.status,
        detail: responseText(result.response).slice(0, DETAIL_LIMIT),
      });
      return empty;
    }

    const total = parseContentRange(headerValue(result.headers, 'content-range'));
    logInfo('media probe', {
      url: urlInfo(url),
      status: 206,
      total: total || 0,
    });
    return { total: total && total > 0 ? total : 0, body: null, headers: result.headers };
  } catch (error) {
    logInfo('media probe failed', {
      url: urlInfo(url),
      status: error?.status ?? null,
      message: error?.message ?? null,
    });
    return empty;
  }
}

/**
 * Split a byte length into Range requests. Returns [] when the length is
 * unknown (caller should do a single request). The effective chunk size
 * grows when needed so the plan never exceeds maxChunks.
 */
export function planChunks(length, chunkSize = 8 * 1024 * 1024, maxChunks = 16) {
  const total = Number(length);
  if (!Number.isFinite(total) || total <= 0) return [];

  const size = Math.max(1, Math.floor(Number(chunkSize) || 1));
  const limit = Math.max(1, Math.floor(Number(maxChunks) || 1));
  const effective = Math.max(size, Math.ceil(total / limit));

  const chunks = [];
  for (let start = 0; start < total; start += effective) {
    chunks.push({ start, end: Math.min(total - 1, start + effective - 1) });
  }
  return chunks;
}

/** A short, printable excerpt of an error body for diagnostics. */
function responseText(response) {
  try {
    if (typeof response === 'string') return response;
    if (response instanceof ArrayBuffer) {
      return new TextDecoder().decode(
        new Uint8Array(response, 0, Math.min(response.byteLength, 512)),
      );
    }
    if (ArrayBuffer.isView(response)) {
      return new TextDecoder().decode(
        new Uint8Array(
          response.buffer,
          response.byteOffset,
          Math.min(response.byteLength, 512),
        ),
      );
    }
  } catch {
    // Binary or detached body: an excerpt is optional.
  }
  return '';
}

function httpError(status, body) {
  const error = makeError(ERR.NETWORK, new Error(`HTTP ${status}`));
  error.status = status;

  const detail = responseText(body).trim();
  if (detail) error.detail = detail.slice(0, DETAIL_LIMIT);

  return error;
}

function assertOk(result) {
  if (result.status < 200 || result.status >= 300) {
    throw httpError(result.status, result.response);
  }
}

/**
 * Media responses are large binary bodies. A successful HTTP status does not
 * make the body a video: googlevideo answers some requests with a tiny error
 * page or an empty SABR message and status 200. Saving such a body produces
 * a broken file of a few bytes, so media downloads validate the type and
 * size instead of trusting the status.
 */
const MIN_MEDIA_BYTES = 1024;

function headerValue(headers, name) {
  if (!headers) return '';
  if (typeof headers === 'string') {
    for (const line of headers.split(/\r?\n/)) {
      const index = line.indexOf(':');
      if (index > 0 && line.slice(0, index).trim().toLowerCase() === name) {
        return line.slice(index + 1).trim();
      }
    }
    return '';
  }
  if (typeof headers.get === 'function') return headers.get(name) || '';
  return '';
}

function isMediaContentType(type) {
  if (!type) return true; // Some managers do not expose response headers.
  return (
    /^(?:video|audio)\//i.test(type) ||
    /^(?:application|binary)\/octet-stream/i.test(type)
  );
}

function asArrayBuffer(value) {
  if (value instanceof ArrayBuffer) return value;
  if (ArrayBuffer.isView(value)) {
    return value.buffer.slice(value.byteOffset, value.byteOffset + value.byteLength);
  }
  return null;
}

function checkMediaResult({ headers, response }, minBytes = MIN_MEDIA_BYTES) {
  const buffer = asArrayBuffer(response);
  if (!buffer) {
    throw makeError(ERR.NETWORK, new Error('media response is not binary'));
  }

  const type = headerValue(headers, 'content-type').toLowerCase();
  if (!isMediaContentType(type)) {
    throw makeError(ERR.NETWORK, new Error(`unexpected media type: ${type}`));
  }

  const declared = Number(headerValue(headers, 'content-length')) || 0;
  if (declared > 0 && buffer.byteLength !== declared) {
    throw makeError(
      ERR.NETWORK,
      new Error(`media size mismatch: ${buffer.byteLength} != ${declared}`),
    );
  }

  if (buffer.byteLength < minBytes) {
    throw makeError(
      ERR.NETWORK,
      new Error(`media response too small: ${buffer.byteLength}`),
    );
  }

  return buffer;
}

async function requestRange(url, { start, end, onProgress, signal, headers, media }) {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    // Bytes that arrived before the failure separate a server-side refusal
    // (nothing, or a tiny prefix) from a flaky connection that got far.
    let received = 0;
    const progress = (event) => {
      const loaded = event?.loaded || 0;
      if (loaded > received) received = loaded;
      onProgress?.(event);
    };

    try {
      const result = await gmRequest({
        url,
        headers: { ...headers, Range: `bytes=${start}-${end}` },
        responseType: 'arraybuffer',
        signal,
        onProgress: progress,
      });
      assertOk(result);

      // A range chunk can legitimately be small; its exact size is checked
      // below, so only the type is validated here.
      const buffer = media
        ? checkMediaResult(result, 0)
        : asArrayBuffer(result.response);
      const expected = end - start + 1;
      if (!buffer || buffer.byteLength !== expected) {
        logWarn('range size mismatch', {
          url: urlInfo(url),
          range: `${start}-${end}`,
          bytes: buffer?.byteLength ?? 0,
          status: result.status,
        });
        throw makeError(
          ERR.NETWORK,
          new Error(`range size mismatch: ${buffer?.byteLength} != ${expected}`),
        );
      }
      return buffer;
    } catch (error) {
      // A cancelled request (user abort or a sibling chunk's failure) is not
      // a range failure worth journaling: its partial byte count would be
      // mistaken for the server's behaviour.
      if (signal?.aborted) throw error;

      // A refusal spends the URL's budget: asking again immediately cannot
      // help, only a freshly issued URL can.
      if (error?.status === 401 || error?.status === 403) {
        logInfo('range refused', {
          url: urlInfo(url),
          range: `${start}-${end}`,
          status: error.status,
          received,
        });
        throw error;
      }
      logInfo('range request failed', {
        url: urlInfo(url),
        range: `${start}-${end}`,
        attempt: attempt + 1,
        status: error?.status ?? null,
        message: error?.message ?? null,
        received,
      });
      if (attempt === 1) throw error;
    }
  }

  throw makeError(ERR.NETWORK, new Error('range request failed'));
}

/** A signal that aborts when either input does; `AbortSignal.any` without it. */
function combineSignals(first, second) {
  if (!first) return second;
  if (!second) return first;

  if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.any === 'function') {
    return AbortSignal.any([first, second]);
  }

  const controller = new AbortController();
  const abort = () => controller.abort();
  for (const signal of [first, second]) {
    if (signal.aborted) {
      controller.abort();
      break;
    }
    signal.addEventListener('abort', abort, { once: true });
  }
  return controller.signal;
}

/**
 * Download a whole stream by bounded Range requests. googlevideo stops
 * serving a URL after a few megabytes and answers 403, so each chunk may be
 * retried with a URL obtained from `refreshUrl`; the download then resumes
 * at the failed chunk instead of starting over. A manager that drops the
 * Range header turns the initial probe into the whole file, which is used
 * as is. Any other failure ends the attempt; an explicit abort never retries.
 */
export async function fetchArrayBuffer(
  url,
  {
    contentLength = 0,
    onProgress,
    signal: callerSignal,
    concurrency = 4,
    chunkSize = 2 * 1024 * 1024,
    headers = {},
    media = false,
    refreshUrl,
    maxRefreshes = 4,
    maxStalledRefreshes = 3,
  } = {},
) {
  // One chunk failing ends the whole attempt, so the remaining workers are
  // aborted with it: left alone they would keep asking for fresh URLs and
  // competing with the next candidate for the same URL budget.
  const stop = new AbortController();
  const signal = combineSignals(callerSignal, stop.signal);
  let total = Number(contentLength) || 0;

  if (media) {
    const probe = await probeMedia(url, { headers, signal });

    // 200 instead of 206: the Range header was dropped and the probe body is
    // the whole file. Validating it is the same check a finished download
    // gets, so a 200 error page is still rejected.
    if (probe.body !== null) {
      try {
        const buffer = checkMediaResult({ headers: probe.headers, response: probe.body });
        logInfo('media probe body accepted as the whole file', {
          url: urlInfo(url),
          bytes: buffer.byteLength,
        });
        onProgress?.(1);
        return buffer;
      } catch (error) {
        if (signal?.aborted) throw error;
        logInfo('media probe body rejected', {
          url: urlInfo(url),
          message: error?.message ?? null,
        });
        debug('media probe body rejected', error);
      }
    }

    if (probe.total > 0) {
      // The URL we are about to download is the source of truth: a refreshed
      // or reissued URL can carry another encoding whose size differs from
      // the format metadata. Planning by the stale value truncates the tail.
      if (total > 0 && total !== probe.total) {
        logInfo('media total differs from format metadata', {
          url: urlInfo(url),
          declared: total,
          actual: probe.total,
        });
      }
      total = probe.total;
    }
  }

  const maxChunks = media
    ? Math.max(1, Math.ceil(total / Math.max(1, chunkSize)))
    : 16;
  const chunks = planChunks(total, chunkSize, maxChunks);

  if (chunks.length === 0) {
    const result = await gmRequest({
      url,
      headers,
      responseType: 'arraybuffer',
      signal,
      onProgress: (event) => {
        if (event?.total > 0) onProgress?.(Math.min(1, event.loaded / event.total));
      },
    });
    assertOk(result);
    const buffer = media ? checkMediaResult(result) : asArrayBuffer(result.response);
    if (!buffer) throw makeError(ERR.NETWORK, new Error('binary response expected'));
    onProgress?.(1);
    return buffer;
  }

  const buffers = new Array(chunks.length);
  const loaded = new Array(chunks.length).fill(0);
  let cursor = 0;
  // A fresh URL is reused by the following chunks: one refresh can serve
  // several of them.
  let currentUrl = url;

  const totalLoaded = () => loaded.reduce((sum, value) => sum + value, 0);

  const report = () => {
    onProgress?.(Math.min(1, totalLoaded() / total));
  };

  // Concurrent chunks are usually refused together. Asking the player once
  // per chunk multiplies the fallback-client sweep; a shared in-flight
  // refresh keeps it to one player request per refused URL.
  const refreshes = new Map();
  let bytesAtRefresh = 0;
  let stalledRefreshes = 0;

  const refreshShared = (info) => {
    const key = typeof info?.failed === 'string' ? info.failed : '';
    const pending = refreshes.get(key);
    if (pending) return pending;

    const promise = (async () => {
      try {
        const fresh = await refreshUrl(info);

        // A URL that keeps being replaced without a single byte arriving is
        // a dead client, not a spent budget. Count those refreshes so the
        // download fails fast instead of sweeping every client again and
        // again for each chunk.
        const done = totalLoaded();
        if (done > bytesAtRefresh) {
          bytesAtRefresh = done;
          stalledRefreshes = 0;
        } else {
          stalledRefreshes += 1;
        }

        return { fresh, stalled: stalledRefreshes >= maxStalledRefreshes };
      } finally {
        refreshes.delete(key);
      }
    })();

    refreshes.set(key, promise);
    return promise;
  };

  const loadChunk = async (index, start, end) => {
    let candidate = currentUrl;

    for (let round = 0; ; round += 1) {
      try {
        return await requestRange(candidate, {
          start,
          end,
          signal,
          headers,
          media,
          onProgress: (event) => {
            const value = Math.min(event?.loaded || 0, end - start + 1);
            loaded[index] = Math.max(loaded[index], value);
            report();
          },
        });
      } catch (error) {
        if (signal?.aborted) throw error;

        const denied = error?.status === 401 || error?.status === 403;
        if (!denied || typeof refreshUrl !== 'function' || round >= maxRefreshes) {
          throw error;
        }

        const { fresh, stalled } = await refreshShared({
          // A sibling chunk's failure aborts this attempt, but not the user's
          // download: the player request must not be cancelled by it.
          signal: callerSignal,
          failed: candidate,
          start,
          end,
        });
        logInfo('chunk refresh', {
          failed: urlInfo(candidate),
          fresh: urlInfo(fresh),
          range: `${start}-${end}`,
          round: round + 1,
        });
        if (!fresh || stalled) throw error;
        candidate = fresh;
        currentUrl = fresh;
      }
    }
  };

  // The first failed chunk ends the attempt: a partially assembled file is
  // useless, and the remaining workers would only spend URLs and re-ask the
  // player. `stop` cancels their requests; `failure` keeps the real error.
  let failure = null;
  const stopAfter = (error) => {
    if (!failure) failure = error;
    stop.abort();
  };

  const worker = async () => {
    // `failure` is set by stopAfter from a sibling worker, not in this body.
    // eslint-disable-next-line no-unmodified-loop-condition
    while (!failure && cursor < chunks.length) {
      const index = cursor;
      cursor += 1;
      const { start, end } = chunks[index];

      try {
        buffers[index] = await loadChunk(index, start, end);
        loaded[index] = end - start + 1;
        report();
      } catch (error) {
        stopAfter(error);
      }
    }
  };

  const workers = Array.from(
    { length: Math.min(Math.max(1, concurrency), chunks.length) },
    () => worker(),
  );
  await Promise.all(workers);

  if (failure) {
    if (callerSignal?.aborted) throw failure;
    logWarn('media download failed', {
      url: urlInfo(url),
      status: failure?.status ?? null,
      message: failure?.message ?? null,
      chunks: chunks.length,
      bytesLoaded: totalLoaded(),
      total,
    });

    // Ranges are required, so a whole-file or plain request cannot rescue a
    // media download; the caller retries with another URL instead.
    if (media) throw failure;

    const result = await gmRequest({
      url,
      headers,
      responseType: 'arraybuffer',
      // The internal stop only guards the chunk workers; a plain request is
      // still allowed to run after they failed.
      signal: callerSignal,
      onProgress: (event) => {
        if (event?.total > 0) onProgress?.(Math.min(1, event.loaded / event.total));
      },
    });
    assertOk(result);
    const buffer = asArrayBuffer(result.response);
    if (!buffer) throw makeError(ERR.NETWORK, new Error('binary response expected'));
    onProgress?.(1);
    return buffer;
  }

  const done = buffers.reduce((sum, buffer) => sum + buffer.byteLength, 0);
  logInfo('media assembled', {
    url: urlInfo(url),
    bytes: done,
    chunks: chunks.length,
    total,
  });
  const output = new Uint8Array(done);
  let offset = 0;
  for (const buffer of buffers) {
    output.set(new Uint8Array(buffer), offset);
    offset += buffer.byteLength;
  }
  onProgress?.(1);

  return output.buffer;
}

/**
 * Single full-body GET through the page's own fetch. Used as a media
 * fallback: the request then carries the page's Origin/Referer, exactly like
 * the player's own XHR, and googlevideo answers its CORS policy. The body
 * is asked for with an explicit bounded range, like every media request.
 */
export async function fetchArrayBufferPage(
  url,
  { onProgress, signal, media = false, contentLength = 0 } = {},
) {
  let expected = Number(contentLength) || 0;

  if (expected <= 0 && media) {
    try {
      const probe = await fetch(url, {
        headers: { Range: PROBE_RANGE },
        credentials: 'include',
        signal,
      });
      if (probe.ok) {
        expected = parseContentRange(probe.headers.get('content-range')) ?? 0;
      }
      logInfo('page media probe', {
        url: urlInfo(url),
        status: probe.status,
        total: expected,
      });
      try {
        await probe.body?.cancel();
      } catch {
        // The probe body is irrelevant.
      }
    } catch (error) {
      if (signal?.aborted) throw makeError(ERR.NETWORK, error);
      logInfo('page media probe failed', {
        url: urlInfo(url),
        message: error?.message ?? null,
      });
    }
  }

  let response;
  try {
    response = await fetch(url, {
      headers: expected > 0 ? { Range: `bytes=0-${expected - 1}` } : {},
      credentials: 'include',
      signal,
    });
  } catch (error) {
    throw makeError(ERR.NETWORK, error);
  }

  if (!response.ok) {
    let detail = '';
    try {
      detail = await response.text();
    } catch {
      // The body is optional; the status is what matters.
    }
    throw httpError(response.status, detail);
  }

  const type = response.headers.get('content-type') || '';
  if (media && !isMediaContentType(type)) {
    throw makeError(ERR.NETWORK, new Error(`unexpected media type: ${type}`));
  }

  const declared = Number(response.headers.get('content-length')) || 0;
  const wanted = expected || declared;

  if (media) {
    logInfo('page media fetch', {
      url: urlInfo(url),
      status: response.status,
      expected,
      declared,
    });
  }

  const checkLength = (length) => {
    if (!media) return;
    if (wanted > 0 && length !== wanted) {
      throw makeError(
        ERR.NETWORK,
        new Error(`media size mismatch: ${length} != ${wanted}`),
      );
    }
    if (length < MIN_MEDIA_BYTES) {
      throw makeError(
        ERR.NETWORK,
        new Error(`media response too small: ${length}`),
      );
    }
  };

  if (!response.body?.getReader) {
    const buffer = await response.arrayBuffer();
    checkLength(buffer.byteLength);
    onProgress?.(1);
    return buffer;
  }

  const reader = response.body.getReader();
  const chunks = [];
  let loaded = 0;

  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      loaded += value.byteLength;
      if (wanted > 0) onProgress?.(Math.min(1, loaded / wanted));
    }
  } catch (error) {
    throw makeError(ERR.NETWORK, error);
  }

  checkLength(loaded);

  const output = new Uint8Array(loaded);
  let offset = 0;
  for (const chunk of chunks) {
    output.set(chunk, offset);
    offset += chunk.byteLength;
  }

  onProgress?.(1);
  return output.buffer;
}
