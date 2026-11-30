/**
 * YouTube is a SPA. This module turns its navigation events plus DOM
 * mutations into two stable bus events:
 *   - "navigate" when the page kind or video id changes
 *   - "scan" after DOM churn (debounced) so launchers can re-inject
 */

import { bus } from './bus.js';
import { ERR } from './constants.js';
import { logError } from './log.js';
import { getPageDescriptor } from '../utils/formats.js';

const SCAN_DEBOUNCE_MS = 250;

let started = false;
let lastKey = '';
let timer = 0;

function currentPage() {
  return getPageDescriptor(window.location.href);
}

function emitNavigate(force) {
  const page = currentPage();
  const key = `${page.kind}:${page.videoId ?? ''}`;

  if (!force && key === lastKey) return;
  lastKey = key;
  bus.emit('navigate', page);
}

function scheduleCheck(delay = SCAN_DEBOUNCE_MS) {
  // YouTube mutates the DOM continuously. A pure debounce would keep
  // postponing the scan forever, so an already scheduled run is kept and
  // only navigation may force an earlier one.
  if (timer) {
    if (delay > 0) return;
    clearTimeout(timer);
  }

  timer = setTimeout(() => {
    timer = 0;
    try {
      emitNavigate(false);
      bus.emit('scan', currentPage());
    } catch (error) {
      logError(ERR.SCAN, error);
    }
  }, delay);
}

export function getCurrentPage() {
  return currentPage();
}

/** Start watching. Returns a stop function (useful in tests and teardown). */
export function startScanning() {
  if (started) return () => {};
  started = true;

  emitNavigate(true);
  bus.emit('scan', currentPage());

  const onNavigation = () => scheduleCheck(0);

  window.addEventListener('yt-navigate-finish', onNavigation);
  window.addEventListener('yt-page-data-updated', onNavigation);
  window.addEventListener('popstate', onNavigation);
  window.addEventListener('hashchange', onNavigation);

  const observer = new MutationObserver(() => scheduleCheck());
  const root = document.documentElement || document.body;
  if (root) {
    observer.observe(root, { childList: true, subtree: true });
  }

  return () => {
    started = false;
    lastKey = '';
    if (timer) clearTimeout(timer);
    timer = 0;
    window.removeEventListener('yt-navigate-finish', onNavigation);
    window.removeEventListener('yt-page-data-updated', onNavigation);
    window.removeEventListener('popstate', onNavigation);
    window.removeEventListener('hashchange', onNavigation);
    observer.disconnect();
  };
}
