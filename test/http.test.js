import test from 'node:test';
import assert from 'node:assert/strict';

import {
  fetchArrayBuffer,
  fetchArrayBufferPage,
  parseContentRange,
  planChunks,
} from '../src/core/http.js';

function stubGM({ status = 200, responseHeaders = '', response }) {
  globalThis.GM_xmlhttpRequest = (options) => {
    setTimeout(() => options.onload({ status, responseHeaders, response }), 0);
    return { abort() {} };
  };
}

function restoreGM(original) {
  if (original === undefined) delete globalThis.GM_xmlhttpRequest;
  else globalThis.GM_xmlhttpRequest = original;
}

test('planChunks returns an empty plan for unknown or empty lengths', () => {
  assert.deepEqual(planChunks(0, 100, 16), []);
  assert.deepEqual(planChunks(-5, 100, 16), []);
  assert.deepEqual(planChunks(NaN, 100, 16), []);
  assert.deepEqual(planChunks(undefined, 100, 16), []);
});

test('planChunks keeps a small file in one chunk', () => {
  assert.deepEqual(planChunks(50, 100, 16), [{ start: 0, end: 49 }]);
});

test('planChunks covers the whole range without gaps or overlaps', () => {
  const chunks = planChunks(1000, 300, 16);
  assert.deepEqual(chunks, [
    { start: 0, end: 299 },
    { start: 300, end: 599 },
    { start: 600, end: 899 },
    { start: 900, end: 999 },
  ]);
  assert.equal(chunks[0].start, 0);
  assert.equal(chunks.at(-1).end, 999);
  for (let index = 1; index < chunks.length; index += 1) {
    assert.equal(chunks[index].start, chunks[index - 1].end + 1);
  }
});

test('planChunks grows the chunk size to respect maxChunks', () => {
  const chunks = planChunks(1000, 100, 3);
  assert.equal(chunks.length, 3);
  assert.equal(chunks[0].start, 0);
  assert.equal(chunks.at(-1).end, 999);
  for (let index = 1; index < chunks.length; index += 1) {
    assert.equal(chunks[index].start, chunks[index - 1].end + 1);
  }
});

test('parseContentRange reads the total size of a 206 response', () => {
  assert.equal(parseContentRange('bytes 0-1/26455880'), 26455880);
  assert.equal(parseContentRange('bytes 0-1023/3449447'), 3449447);
  assert.equal(parseContentRange('bytes 0-1/*'), null);
  assert.equal(parseContentRange(''), null);
  assert.equal(parseContentRange(undefined), null);
});

test('media of a known length is fetched with bounded ranges only', async () => {
  const original = globalThis.GM_xmlhttpRequest;
  const file = new Uint8Array(3000).map((_, index) => index % 251);
  const ranges = [];

  globalThis.GM_xmlhttpRequest = (options) => {
    const range = options.headers?.Range;
    ranges.push(range);
    const [start, end] = range.slice('bytes='.length).split('-').map(Number);
    const slice = file.slice(start, end + 1);
    setTimeout(
      () =>
        options.onload({
          status: 206,
          responseHeaders: `content-type: video/mp4\r\ncontent-length: ${slice.length}\r\ncontent-range: bytes ${start}-${end}/${file.length}`,
          response: slice.buffer,
        }),
      0,
    );
    return { abort() {} };
  };

  try {
    const buffer = await fetchArrayBuffer('https://example.test/videoplayback', {
      contentLength: file.length,
      media: true,
      chunkSize: 1000,
      concurrency: 2,
    });

    assert.deepEqual(new Uint8Array(buffer), file);
    assert.ok(ranges.length >= 3);
    // googlevideo refuses a body without an explicit bounded range, so not
    // one request may be sent without one.
    for (const range of ranges) assert.match(range, /^bytes=\d+-\d+$/);
  } finally {
    restoreGM(original);
  }
});

test('an unknown media length is learned from a one-byte range probe', async () => {
  const original = globalThis.GM_xmlhttpRequest;
  const file = new Uint8Array(2500).fill(7);
  const ranges = [];

  globalThis.GM_xmlhttpRequest = (options) => {
    const range = options.headers?.Range;
    ranges.push(range);
    const [start, end] = range.slice('bytes='.length).split('-').map(Number);
    const slice = file.slice(start, end + 1);
    setTimeout(
      () =>
        options.onload({
          status: 206,
          responseHeaders: `content-type: video/mp4\r\ncontent-length: ${slice.length}\r\ncontent-range: bytes ${start}-${end}/${file.length}`,
          response: slice.buffer,
        }),
      0,
    );
    return { abort() {} };
  };

  try {
    const buffer = await fetchArrayBuffer('https://example.test/videoplayback', {
      contentLength: 0,
      media: true,
      chunkSize: 1000,
    });

    assert.equal(ranges[0], 'bytes=0-1');
    assert.equal(buffer.byteLength, file.length);
    for (const range of ranges) assert.match(range, /^bytes=\d+-\d+$/);
  } finally {
    restoreGM(original);
  }
});

test('the page media fallback sends a bounded range', async () => {
  const original = globalThis.fetch;
  let seen = null;

  globalThis.fetch = async (url, init) => {
    seen = init?.headers?.Range ?? null;
    return new Response(new Uint8Array(2048), {
      status: 206,
      headers: { 'content-type': 'video/mp4', 'content-length': '2048' },
    });
  };

  try {
    const buffer = await fetchArrayBufferPage('https://example.test/videoplayback', {
      media: true,
      contentLength: 2048,
    });
    assert.equal(seen, 'bytes=0-2047');
    assert.equal(buffer.byteLength, 2048);
  } finally {
    globalThis.fetch = original;
  }
});

function stubGMHandler(handler) {
  globalThis.GM_xmlhttpRequest = (options) => {
    setTimeout(() => {
      const result = handler(options);
      options.onload(result);
    }, 0);
    return { abort() {} };
  };
}

function rangeOf(options) {
  const range = options.headers?.Range;
  if (!range) return null;
  const [start, end] = range.slice('bytes='.length).split('-').map(Number);
  return { start, end };
}

test('gmRequest can be asked to leave cookies out', async () => {
  const original = globalThis.GM_xmlhttpRequest;
  let seen = null;

  globalThis.GM_xmlhttpRequest = (options) => {
    seen = options.anonymous;
    setTimeout(
      () => options.onload({ status: 200, responseHeaders: '', response: '{}' }),
      0,
    );
    return { abort() {} };
  };

  try {
    const { fetchText } = await import('../src/core/http.js');
    await fetchText('https://www.youtube.com/youtubei/v1/player', { anonymous: true });
    assert.equal(seen, true);
  } finally {
    restoreGM(original);
  }
});

test('a server that ignores Range is downloaded in one request', async () => {
  const original = globalThis.GM_xmlhttpRequest;
  const file = new Uint8Array(5000).fill(9);
  let requests = 0;

  // Some userscript managers drop the Range header. The server then answers
  // 200 with the whole file. Asking for chunks downloads the file again for
  // every chunk while each one fails its size check, and the caller restarts
  // the whole attempt — the progress bar runs to 100% and starts over.
  globalThis.GM_xmlhttpRequest = (options) => {
    requests += 1;
    setTimeout(
      () =>
        options.onload({
          status: 200,
          responseHeaders: `content-type: video/mp4\r\ncontent-length: ${file.length}`,
          response: file.buffer,
        }),
      0,
    );
    return { abort() {} };
  };

  try {
    const buffer = await fetchArrayBuffer('https://example.test/videoplayback', {
      contentLength: file.length,
      chunkSize: 1000,
      concurrency: 2,
      media: true,
    });
    assert.deepEqual(new Uint8Array(buffer), file);
    assert.equal(requests, 1);
  } finally {
    restoreGM(original);
  }
});

test('a 200 probe that is not a media file falls through to ranges', async () => {
  const original = globalThis.GM_xmlhttpRequest;
  const file = new Uint8Array(3000).map((_, index) => index % 251);
  const ranges = [];

  globalThis.GM_xmlhttpRequest = (options) => {
    const range = options.headers?.Range;
    ranges.push(range);

    if (range === 'bytes=0-1') {
      setTimeout(
        () =>
          options.onload({
            status: 200,
            responseHeaders: 'content-type: text/html\r\ncontent-length: 20',
            response: new TextEncoder().encode('<html>error page</html>').buffer,
          }),
        0,
      );
      return { abort() {} };
    }

    const [start, end] = range.slice('bytes='.length).split('-').map(Number);
    const slice = file.slice(start, end + 1);
    setTimeout(
      () =>
        options.onload({
          status: 206,
          responseHeaders: `content-type: video/mp4\r\ncontent-length: ${slice.length}\r\ncontent-range: bytes ${start}-${end}/${file.length}`,
          response: slice.buffer,
        }),
      0,
    );
    return { abort() {} };
  };

  try {
    const buffer = await fetchArrayBuffer('https://example.test/videoplayback', {
      contentLength: file.length,
      chunkSize: 1000,
      concurrency: 1,
      media: true,
    });
    assert.deepEqual(new Uint8Array(buffer), file);
    assert.ok(ranges.length > 1);
  } finally {
    restoreGM(original);
  }
});

test('a media URL with another total overrides a stale format length', async () => {
  const original = globalThis.GM_xmlhttpRequest;
  const file = new Uint8Array(5000).fill(3);

  // The player response declares 3000 bytes, but the freshly issued URL
  // serves 5000. Planning by the stale value truncates the last 2 KB of a
  // long audio track and hands mp4box a cut fragment.
  globalThis.GM_xmlhttpRequest = (options) => {
    const range = options.headers?.Range;
    const [start, end] = range.slice('bytes='.length).split('-').map(Number);
    const slice = file.slice(start, Math.min(end, file.length - 1) + 1);
    setTimeout(
      () =>
        options.onload({
          status: 206,
          responseHeaders: `content-type: video/mp4\r\ncontent-length: ${slice.length}\r\ncontent-range: bytes ${start}-${start + slice.length - 1}/${file.length}`,
          response: slice.buffer,
        }),
      0,
    );
    return { abort() {} };
  };

  try {
    const buffer = await fetchArrayBuffer('https://example.test/videoplayback', {
      contentLength: 3000,
      chunkSize: 1000,
      concurrency: 1,
      media: true,
    });
    assert.equal(buffer.byteLength, file.length);
  } finally {
    restoreGM(original);
  }
});

test('a denied range is not retried on the same URL', async () => {
  const original = globalThis.GM_xmlhttpRequest;
  const ranges = [];

  globalThis.GM_xmlhttpRequest = (options) => {
    ranges.push(options.headers?.Range);
    setTimeout(() => options.onload({ status: 403, responseHeaders: '', response: '' }), 0);
    return { abort() {} };
  };

  try {
    await assert.rejects(
      () =>
        fetchArrayBuffer('https://example.test/videoplayback', {
          contentLength: 1000,
          chunkSize: 10000,
          media: true,
        }),
      (error) => error.status === 403,
    );
    // A 403 spends the URL's budget; repeating it immediately is useless.
    assert.deepEqual(ranges, ['bytes=0-1', 'bytes=0-999']);
  } finally {
    restoreGM(original);
  }
});

test('a denied chunk resumes with a freshly refreshed URL', async () => {
  const original = globalThis.GM_xmlhttpRequest;
  const file = new Uint8Array(3000).map((_, index) => index % 251);
  const oldUrl = 'https://example.test/old';
  const newUrl = 'https://example.test/new';
  const refreshed = [];

  stubGMHandler((options) => {
    if (options.url === oldUrl) {
      return { status: 403, responseHeaders: '', response: '' };
    }
    const range = rangeOf(options);
    const slice = file.slice(range.start, range.end + 1);
    return {
      status: 206,
      responseHeaders: `content-type: video/mp4\r\ncontent-length: ${slice.length}\r\ncontent-range: bytes ${range.start}-${range.end}/${file.length}`,
      response: slice.buffer,
    };
  });

  try {
    const buffer = await fetchArrayBuffer(oldUrl, {
      contentLength: file.length,
      chunkSize: 1000,
      concurrency: 1,
      media: true,
      refreshUrl: async ({ failed }) => {
        refreshed.push(failed);
        return newUrl;
      },
    });

    assert.deepEqual(new Uint8Array(buffer), file);
    assert.deepEqual(refreshed, [oldUrl]);
  } finally {
    restoreGM(original);
  }
});

test('a chunk that cannot be refreshed fails the media download', async () => {
  const original = globalThis.GM_xmlhttpRequest;

  globalThis.GM_xmlhttpRequest = (options) => {
    setTimeout(() => options.onload({ status: 403, responseHeaders: '', response: '' }), 0);
    return { abort() {} };
  };

  try {
    await assert.rejects(
      () =>
        fetchArrayBuffer('https://example.test/videoplayback', {
          contentLength: 3000,
          chunkSize: 1000,
          media: true,
          refreshUrl: async () => null,
        }),
      (error) => error.status === 403,
    );
  } finally {
    restoreGM(original);
  }
});

test('fetchArrayBufferPage keeps the HTTP status so callers can retry 403s', async () => {
  const original = globalThis.fetch;
  globalThis.fetch = async () => new Response('forbidden', { status: 403 });

  try {
    await assert.rejects(
      () => fetchArrayBufferPage('https://example.test/videoplayback'),
      (error) =>
        error.code === 'YD-3002' &&
        error.status === 403 &&
        error.detail === 'forbidden',
    );
  } finally {
    globalThis.fetch = original;
  }
});

test('fetchArrayBufferPage concatenates a streamed body', async () => {
  const original = globalThis.fetch;
  globalThis.fetch = async () =>
    new Response(new Uint8Array([1, 2, 3, 4]), {
      status: 200,
      headers: { 'content-length': '4' },
    });

  try {
    const buffer = await fetchArrayBufferPage('https://example.test/videoplayback');
    assert.deepEqual([...new Uint8Array(buffer)], [1, 2, 3, 4]);
  } finally {
    globalThis.fetch = original;
  }
});

test('fetchArrayBuffer rejects a tiny non-media body served with 200', async () => {
  const original = globalThis.GM_xmlhttpRequest;
  const body = new TextEncoder().encode('{"error":"not available"}').buffer;
  stubGM({
    responseHeaders: 'content-type: application/json\r\ncontent-length: 26',
    response: body,
  });

  try {
    await assert.rejects(
      () =>
        fetchArrayBuffer('https://example.test/videoplayback', {
          contentLength: 0,
          media: true,
        }),
      (error) => error.code === 'YD-3002',
    );
  } finally {
    restoreGM(original);
  }
});

test('fetchArrayBuffer rejects a body shorter than its Content-Length', async () => {
  const original = globalThis.GM_xmlhttpRequest;
  stubGM({
    responseHeaders: 'content-type: video/mp4\r\ncontent-length: 2000',
    response: new ArrayBuffer(1024),
  });

  try {
    await assert.rejects(
      () =>
        fetchArrayBuffer('https://example.test/videoplayback', {
          contentLength: 0,
          media: true,
        }),
      (error) => error.code === 'YD-3002',
    );
  } finally {
    restoreGM(original);
  }
});

test('fetchArrayBuffer accepts a complete media body', async () => {
  const original = globalThis.GM_xmlhttpRequest;
  stubGM({
    responseHeaders: 'content-type: video/mp4\r\ncontent-length: 2048',
    response: new ArrayBuffer(2048),
  });

  try {
    const buffer = await fetchArrayBuffer('https://example.test/videoplayback', {
      contentLength: 0,
      media: true,
    });
    assert.equal(buffer.byteLength, 2048);
  } finally {
    restoreGM(original);
  }
});

test('fetchArrayBufferPage rejects an error page served with 200', async () => {
  const original = globalThis.fetch;
  globalThis.fetch = async () =>
    new Response('{"error":"not available"}', {
      status: 200,
      headers: { 'content-type': 'application/json' },
    });

  try {
    await assert.rejects(
      () =>
        fetchArrayBufferPage('https://example.test/videoplayback', { media: true }),
      (error) => error.code === 'YD-3002',
    );
  } finally {
    globalThis.fetch = original;
  }
});

test('fetchArrayBufferPage rejects a stream cut short of Content-Length', async () => {
  const original = globalThis.fetch;
  globalThis.fetch = async () =>
    new Response(new Uint8Array(100), {
      status: 200,
      headers: { 'content-type': 'video/mp4', 'content-length': '1000' },
    });

  try {
    await assert.rejects(
      () =>
        fetchArrayBufferPage('https://example.test/videoplayback', { media: true }),
      (error) => error.code === 'YD-3002',
    );
  } finally {
    globalThis.fetch = original;
  }
});

/** A 206 response for the range in `options`, carrying `body`. */
function replyRange(options, status, body, total) {
  const [start] = options.headers.Range.slice('bytes='.length)
    .split('-')
    .map(Number);
  options.onload({
    status,
    responseHeaders:
      status === 206
        ? `content-type: audio/mp4\r\ncontent-length: ${body.byteLength}\r\ncontent-range: bytes ${start}-${start + body.byteLength - 1}/${total}`
        : '',
    response: body,
  });
}

test('a failed chunk stops the sibling workers instead of leaving them downloading', async () => {
  const original = globalThis.GM_xmlhttpRequest;
  const total = 4000;
  const requests = [];
  let refreshes = 0;

  globalThis.GM_xmlhttpRequest = (options) => {
    const range = options.headers?.Range;
    requests.push(range);
    const [start] = range.slice('bytes='.length).split('-').map(Number);

    setTimeout(
      () => {
        if (range === 'bytes=0-1') {
          replyRange(options, 206, new Uint8Array(2), total);
        } else if (start === 0) {
          // The first chunk fails for good: a network error is not refreshed.
          options.onerror();
        } else {
          // Every other chunk is refused, and so is every fresh URL.
          replyRange(options, 403, new Uint8Array(0), total);
        }
      },
      5,
    );

    return { abort() {} };
  };

  try {
    await assert.rejects(() =>
      fetchArrayBuffer('https://example.test/videoplayback', {
        contentLength: total,
        chunkSize: 1000,
        concurrency: 4,
        media: true,
        refreshUrl: async () => {
          refreshes += 1;
          return `https://example.test/fresh-${refreshes}`;
        },
      }),
    );

    // Workers that were not the failing one used to keep refreshing and
    // requesting ranges after the attempt had already failed.
    const issued = requests.length;
    await new Promise((resolve) => {
      setTimeout(resolve, 150);
    });
    assert.equal(
      requests.length,
      issued,
      `requests continued after the failure: ${requests.slice(issued).join(', ')}`,
    );
    assert.ok(refreshes <= 4, `refreshed ${refreshes} times after one failed chunk`);
  } finally {
    restoreGM(original);
  }
});

test('a non-media download still falls back to a plain request after a failed chunk', async () => {
  const original = globalThis.GM_xmlhttpRequest;
  const file = new Uint8Array(3000).map((_, index) => index % 251);
  let plainRequests = 0;

  globalThis.GM_xmlhttpRequest = (options) => {
    if (!options.headers?.Range) {
      plainRequests += 1;
      const body = file.slice().buffer;
      setTimeout(
        () => options.onload({ status: 200, responseHeaders: '', response: body }),
        0,
      );
      return { abort() {} };
    }

    setTimeout(
      () =>
        options.onload({
          status: 403,
          responseHeaders: '',
          response: new Uint8Array(0),
        }),
      0,
    );
    return { abort() {} };
  };

  try {
    const buffer = await fetchArrayBuffer('https://example.test/file', {
      contentLength: file.length,
      chunkSize: 1000,
    });

    assert.deepEqual(new Uint8Array(buffer), file);
    assert.equal(plainRequests, 1);
  } finally {
    restoreGM(original);
  }
});

test('fresh URLs that never serve a byte fail fast instead of refreshing forever', async () => {
  const original = globalThis.GM_xmlhttpRequest;
  const total = 3000;
  let refreshes = 0;

  globalThis.GM_xmlhttpRequest = (options) => {
    const range = options.headers?.Range;
    setTimeout(() => {
      if (range === 'bytes=0-1') replyRange(options, 206, new Uint8Array(2), total);
      else replyRange(options, 403, new Uint8Array(0), total);
    }, 0);
    return { abort() {} };
  };

  try {
    await assert.rejects(
      () =>
        fetchArrayBuffer('https://example.test/videoplayback', {
          contentLength: total,
          chunkSize: 10000,
          concurrency: 1,
          media: true,
          refreshUrl: async () => {
            refreshes += 1;
            return `https://example.test/fresh-${refreshes}`;
          },
        }),
      (error) => error.status === 403,
    );
    // maxRefreshes alone would allow four sweeps of every fallback client;
    // none of them can ever work if no range served a byte.
    assert.ok(refreshes <= 3, `refreshed ${refreshes} times without any progress`);
  } finally {
    restoreGM(original);
  }
});

test('chunks refused at the same time share one refresh', async () => {
  const original = globalThis.GM_xmlhttpRequest;
  const file = new Uint8Array(3000).map((_, index) => index % 251);
  const oldUrl = 'https://example.test/old';
  const newUrl = 'https://example.test/new';
  let refreshes = 0;
  let refused = [];

  globalThis.GM_xmlhttpRequest = (options) => {
    const range = options.headers?.Range;

    if (range === 'bytes=0-1') {
      setTimeout(() => replyRange(options, 206, new Uint8Array(2), file.length), 0);
      return { abort() {} };
    }

    if (options.url === oldUrl) {
      refused.push(() => replyRange(options, 403, new Uint8Array(0), file.length));
      // Answer only once every chunk is waiting, so the refusals coincide.
      if (refused.length === 3) {
        const all = refused;
        refused = [];
        setTimeout(() => {
          for (const reply of all) reply();
        }, 0);
      }
      return { abort() {} };
    }

    const [start, end] = range.slice('bytes='.length).split('-').map(Number);
    const slice = file.slice(start, end + 1);
    setTimeout(() => replyRange(options, 206, slice, file.length), 0);
    return { abort() {} };
  };

  try {
    const buffer = await fetchArrayBuffer(oldUrl, {
      contentLength: file.length,
      chunkSize: 1000,
      concurrency: 3,
      media: true,
      refreshUrl: async () => {
        refreshes += 1;
        await new Promise((resolve) => {
          setTimeout(resolve, 5);
        });
        return newUrl;
      },
    });

    assert.deepEqual(new Uint8Array(buffer), file);
    assert.equal(refreshes, 1);
  } finally {
    restoreGM(original);
  }
});

test('a chunk refresh keeps the caller signal, not the aborted attempt signal', async () => {
  const original = globalThis.GM_xmlhttpRequest;
  const controller = new AbortController();
  let seenSignal;
  const total = 3000;

  globalThis.GM_xmlhttpRequest = (options) => {
    const range = options.headers?.Range ?? '';
    if (range === 'bytes=0-1') {
      setTimeout(
        () =>
          options.onload({
            status: 206,
            responseHeaders: `content-type: video/mp4\r\ncontent-length: 2\r\ncontent-range: bytes 0-1/${total}`,
            response: new ArrayBuffer(2),
          }),
        0,
      );
    } else {
      setTimeout(
        () =>
          options.onload({
            status: 403,
            responseHeaders: '',
            response: new ArrayBuffer(0),
          }),
        0,
      );
    }
    return { abort() {} };
  };

  try {
    await assert.rejects(
      fetchArrayBuffer('https://example.test/videoplayback', {
        contentLength: total,
        chunkSize: 2000,
        concurrency: 2,
        media: true,
        signal: controller.signal,
        refreshUrl: (info) => {
          seenSignal = info.signal;
          return null;
        },
      }),
    );
  } finally {
    restoreGM(original);
  }

  // The attempt aborts its own workers when a chunk fails; that signal must
  // not cancel the player request, which is shared and outlives the attempt.
  assert.equal(seenSignal, controller.signal);
});
