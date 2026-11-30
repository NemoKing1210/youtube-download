/**
 * Logging with stable error codes, plus an in-memory journal.
 *
 * Every entry is kept in a small ring buffer so the settings screen can copy
 * a diagnostic report to the clipboard even on a machine where the console
 * was never opened. Console output stays opt-in for debug/info
 * (localStorage.setItem('yd_debug', '1')); warnings and errors always print.
 *
 * The journal must never carry signed URLs: `urlInfo()` reduces a media URL
 * to host/itag/mime, and only that form is logged.
 */

import { DEBUG_KEY, VERSION } from './constants.js';

/** Enough history for a menu open plus a full download attempt. */
export const MAX_LOG_ENTRIES = 400;

const CONTEXT_LIMIT = 2000;

const entries = [];

export function isDebug() {
  try {
    return localStorage.getItem(DEBUG_KEY) === '1';
  } catch {
    return false;
  }
}

/** Host, itag and mime of a media URL; the signed query never leaves here. */
export function urlInfo(input) {
  if (!input) return null;
  try {
    const url = new URL(String(input));
    const info = { host: url.host };

    const itag = url.searchParams.get('itag');
    if (itag) info.itag = itag;

    const mime = url.searchParams.get('mime');
    if (mime) info.mime = mime;

    return info;
  } catch {
    return null;
  }
}

/** A plain, bounded snapshot of an Error for the journal. */
export function describeError(error) {
  if (error === null || error === undefined) return null;
  if (typeof error !== 'object') return { message: String(error) };

  const info = {};
  for (const key of ['code', 'status', 'detail', 'message']) {
    const value = error[key];
    if (value !== undefined && value !== null && value !== '') {
      info[key] = typeof value === 'number' ? value : String(value).slice(0, 300);
    }
  }

  if (error.media && typeof error.media === 'object') info.media = error.media;

  const cause = error.cause;
  if (cause !== undefined && cause !== null) {
    info.cause =
      typeof cause === 'object' ? String(cause.message ?? cause) : String(cause);
    info.cause = info.cause.slice(0, 300);
  }

  return info;
}

function serialise(context) {
  if (context === undefined) return '';
  try {
    const text = JSON.stringify(context, (_key, value) => {
      if (value instanceof Error) return describeError(value);
      if (typeof value === 'bigint') return String(value);
      return value;
    });
    if (text === undefined) return '';
    return text.length > CONTEXT_LIMIT ? `${text.slice(0, CONTEXT_LIMIT)}…` : text;
  } catch {
    return '"[unserialisable context]"';
  }
}

function record(level, message, context) {
  entries.push({ at: Date.now(), level, message: String(message), context });
  if (entries.length > MAX_LOG_ENTRIES) {
    entries.splice(0, entries.length - MAX_LOG_ENTRIES);
  }
}

function print(level, message, context) {
  const args = context === undefined ? [message] : [message, context];
  if (level === 'error') console.error('[YouTube Download]', ...args);
  else if (level === 'warn') console.warn('[YouTube Download]', ...args);
  else console.info('[YouTube Download]', ...args);
}

export function debug(...args) {
  const [message, ...rest] = args;
  const context = rest.length === 0 ? undefined : rest.length === 1 ? rest[0] : rest;
  record('debug', message, context);
  if (isDebug()) print('debug', message, context);
}

/** A milestone that is always journaled but printed only in debug mode. */
export function logInfo(message, context) {
  record('info', message, context);
  if (isDebug()) print('info', message, context);
}

export function logError(code, error, context) {
  const merged = { ...(context || {}), error: describeError(error) };
  record('error', code, merged);
  print('error', code, merged);
}

/** A short diagnostic that is useful even without debug mode. */
export function logWarn(message, context) {
  record('warn', message, context);
  print('warn', message, context);
}

export function clearLog() {
  entries.length = 0;
}

/** An Error carrying a YD-#### code, for typed failures across modules. */
export function makeError(code, cause) {
  const error = new Error(code);
  error.code = code;
  if (cause !== undefined) error.cause = cause;
  return error;
}

function pageForLog(input) {
  try {
    const href = input ?? globalThis.location?.href;
    if (!href) return '';
    const url = new URL(href);
    const videoId = url.searchParams.get('v');
    const path = url.pathname;
    const query = videoId ? `?v=${encodeURIComponent(videoId)}` : '';
    return `${url.origin}${path}${query}`;
  } catch {
    return '';
  }
}

function managerInfo() {
  try {
    if (typeof GM_info !== 'undefined' && GM_info) {
      const name = GM_info.scriptHandler || 'userscript manager';
      const version = GM_info.version ? ` ${GM_info.version}` : '';
      return `${name}${version}`;
    }
  } catch {
    // GM_info is optional.
  }
  return 'none (GM_xmlhttpRequest missing)';
}

function pad(value, width) {
  return String(value).padStart(width, '0');
}

function stamp(at) {
  const date = new Date(at);
  return `${pad(date.getHours(), 2)}:${pad(date.getMinutes(), 2)}:${pad(
    date.getSeconds(),
    2,
  )}.${pad(date.getMilliseconds(), 3)}`;
}

/**
 * The full diagnostic report copied by the settings button.
 * `meta` exists so tests can pin the header; production calls it bare.
 */
export function getLogText(meta = {}) {
  const version = meta.version ?? VERSION;
  const page = meta.page === undefined ? pageForLog() : pageForLog(meta.page);
  const userAgent = meta.userAgent ?? globalThis.navigator?.userAgent ?? '';
  const manager = meta.manager ?? managerInfo();
  const now = meta.now instanceof Date ? meta.now : new Date();

  const header = [
    `YouTube Download ${version} — diagnostic log`,
    `time: ${now.toISOString()}`,
    `page: ${page || '(unknown)'}`,
    `user agent: ${userAgent || '(unknown)'}`,
    `manager: ${manager}`,
  ];

  if (meta.settings !== undefined) {
    header.push(`settings: ${serialise(meta.settings)}`);
  }

  const body = entries.map((entry) => {
    const context = serialise(entry.context);
    return `${stamp(entry.at)} ${entry.level.toUpperCase().padEnd(5)} ${entry.message}${
      context ? ` ${context}` : ''
    }`;
  });

  return [...header, '---', ...body, ''].join('\n');
}
