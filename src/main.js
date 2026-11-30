/**
 * Boot entry point.
 *
 * Loads settings, applies the locale, starts watching YouTube's SPA
 * navigation, and mounts the launcher. Everything else lives in focused
 * modules; this file only wires them together and guards against a double
 * boot.
 */

import { VERSION } from './core/constants.js';
import { bus } from './core/bus.js';
import { clearMediaUrls, startMediaCapture } from './core/media.js';
import { clearPlayerCache } from './core/player.js';
import { loadSettings, onSettingsChange } from './core/settings.js';
import { startScanning } from './core/scan.js';
import { logInfo } from './core/log.js';
import { configureLocale } from './i18n/index.js';
import { closeMenu } from './ui/menu.js';
import { startLauncher } from './ui/launcher.js';
import { hideAll } from './ui/toast.js';

const ROOT_FLAG = 'ydRoot';

let booted = false;

function boot() {
  if (booted || document.documentElement.dataset[ROOT_FLAG]) return;
  booted = true;
  document.documentElement.dataset[ROOT_FLAG] = '1';

  // The locale must be applied before any UI is built, and before the
  // launcher's own settings listener runs.
  const settings = loadSettings();
  configureLocale(settings.language);
  onSettingsChange((next) => configureLocale(next.language));

  startScanning();
  startMediaCapture();

  logInfo('started', {
    version: VERSION,
    language: settings.language,
    href: location.pathname,
  });

  bus.on('navigate', () => {
    logInfo('navigation', { href: location.pathname });
    closeMenu({ restoreFocus: false });
    hideAll();
    clearPlayerCache();
    clearMediaUrls();
  });

  startLauncher();

  console.info(`[YouTube Download] ${VERSION} ready`);
}

if (document.documentElement) {
  boot();
} else {
  const observer = new MutationObserver(() => {
    if (document.documentElement) {
      observer.disconnect();
      boot();
    }
  });
  observer.observe(document, { childList: true });
}
