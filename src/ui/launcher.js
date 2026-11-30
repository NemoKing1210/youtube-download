/**
 * The download button in YouTube's own UI.
 *
 * Watch pages get a `.ytp-button` inside the right control bar. Shorts get a
 * button in the action rail, with a floating fallback when the rail markup
 * is not where we expect it. Re-injection is driven by the debounced "scan"
 * event, and duplicates are impossible because there is exactly one slot per
 * kind and it is looked up by class / id.
 */

import { bus } from '../core/bus.js';
import { LAUNCHER_CLASS, SEL, SHORTS_LAUNCHER_ID } from '../core/constants.js';
import { logInfo } from '../core/log.js';
import { onSettingsChange } from '../core/settings.js';
import { t } from '../i18n/index.js';
import { getPageDescriptor } from '../utils/formats.js';
import { injectLauncherStyles } from '../styles/launcher.css.js';
import { iconElement } from './icons.js';
import { closeMenu, isMenuOpen, toggleMenu } from './menu.js';

let started = false;
let positionFrame = 0;
let unlisten = [];

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function updateLabel(button, key) {
  if (!button) return;
  const label = t(key);
  button.setAttribute('aria-label', label);
  button.title = label;
}

function bindOpen(button, placement) {
  button.dataset.ydLauncher = '1';
  button.setAttribute('aria-haspopup', 'dialog');
  button.setAttribute('aria-expanded', String(isMenuOpen()));

  button.addEventListener('pointerdown', (event) => event.stopPropagation());
  button.addEventListener('click', (event) => {
    event.preventDefault();
    event.stopPropagation();
    toggleMenu(button, { placement: button.dataset.ydPlacement || placement });
  });
}

function createWatchButton() {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = LAUNCHER_CLASS;
  button.dataset.ydKind = 'watch';
  button.append(iconElement('downloadFilled'));
  bindOpen(button, 'above');
  return button;
}

function createShortsButton() {
  const button = document.createElement('button');
  button.type = 'button';
  button.id = SHORTS_LAUNCHER_ID;
  button.dataset.ydKind = 'shorts';
  button.append(iconElement('downloadFilled'));
  bindOpen(button, 'left');
  return button;
}

function watchControls() {
  return (
    document.querySelector(`#movie_player ${SEL.watchRightControls}`) ||
    document.querySelector(SEL.watchRightControls)
  );
}

/** The like / share / save / download row under the video. */
function watchActionBar() {
  const bar = document.querySelector(
    'ytd-watch-metadata #top-level-buttons-computed',
  );
  return bar?.isConnected ? bar : null;
}

/** Player element for watch/live pages, even if YouTube renames its bars. */
function watchPlayer() {
  return (
    document.querySelector(SEL.moviePlayer) ||
    document.querySelector(SEL.html5Player) ||
    document.querySelector(SEL.videoAny)?.parentElement ||
    null
  );
}

/**
 * Anchor the overlay to the viewport when the player itself is not a
 * positioning context; otherwise the CSS `top`/`right` do the work.
 */
function placeOverlayButton(button, player) {
  if (getComputedStyle(player).position !== 'static') {
    button.style.position = '';
    button.style.left = '';
    button.style.top = '';
    button.style.right = '';
    return;
  }

  const rect = player.getBoundingClientRect();
  const size = 40;
  const left = clamp(rect.right - size - 12, 8, window.innerWidth - size - 8);
  const top = clamp(rect.top + 12, 8, window.innerHeight - size - 8);

  button.style.position = 'fixed';
  button.style.left = `${Math.round(left)}px`;
  button.style.top = `${Math.round(top)}px`;
  button.style.right = 'auto';
}

/** Match the gap YouTube uses between its own action-bar buttons. */
function applyActionSpacing(button, bar) {
  if (button.dataset.ydSpacingFor === 'action' && button.parentElement === bar) {
    return;
  }
  button.dataset.ydSpacingFor = 'action';

  const previous = button.previousElementSibling;
  const barStyle = getComputedStyle(bar);
  const gap = parseFloat(barStyle.columnGap || barStyle.gap) || 0;
  const previousMargin = previous
    ? parseFloat(getComputedStyle(previous).marginRight) || 0
    : 0;

  button.style.marginLeft = gap > 0 || previousMargin > 0 ? '0px' : '8px';
}

function ensureWatch() {
  const bar = watchActionBar();
  const controls = bar ? null : watchControls();
  // Last resort: neither the action bar nor the player controls exist, so
  // float the button over the player itself instead of disappearing.
  const player = bar || controls ? null : watchPlayer();
  const target = bar || controls || player;
  if (!target) return null;

  let button =
    target.querySelector(`.${LAUNCHER_CLASS}`) ||
    document.querySelector(`.${LAUNCHER_CLASS}[data-yd-kind='watch']`);

  if (!button) {
    button = createWatchButton();
    logInfo('watch launcher mounted', {
      placement: bar ? 'actions' : controls ? 'player-controls' : 'player-overlay',
    });
  }

  if (bar) {
    // Sit in the action row, with the same tonal circle as YouTube's buttons.
    button.classList.add('yd-launcher--action');
    button.classList.remove('ytp-button', 'yd-launcher--overlay');
    button.style.position = '';
    button.style.left = '';
    button.style.top = '';
    button.style.right = '';
    button.dataset.ydPlacement = 'below';
    if (button.parentElement !== bar) bar.append(button);
    applyActionSpacing(button, bar);
  } else if (controls) {
    button.classList.remove('yd-launcher--action', 'yd-launcher--overlay');
    button.classList.add('ytp-button');
    button.style.position = '';
    button.style.left = '';
    button.style.top = '';
    button.style.right = '';
    button.dataset.ydPlacement = 'above';
    delete button.dataset.ydSpacingFor;
    button.style.marginLeft = '';
    if (button.parentElement !== controls) {
      controls.insertBefore(button, controls.firstElementChild);
    }
  } else {
    button.classList.remove('yd-launcher--action', 'ytp-button');
    button.classList.add('yd-launcher--overlay');
    button.dataset.ydPlacement = 'below';
    delete button.dataset.ydSpacingFor;
    button.style.marginLeft = '';
    if (button.parentElement !== player) player.append(button);
    placeOverlayButton(button, player);
  }

  updateLabel(button, 'tooltip.download');
  return button;
}

function placeShortsButton(button, container) {
  const rect = container.getBoundingClientRect();
  if (rect.width === 0 && rect.height === 0) return;

  const size = 44;
  const left = clamp(rect.right - size - 16, 12, window.innerWidth - size - 12);
  const top = clamp(rect.bottom - 148, 12, window.innerHeight - size - 12);

  button.style.left = `${Math.round(left)}px`;
  button.style.top = `${Math.round(top)}px`;
}

function ensureShorts() {
  const reel =
    document.querySelector(SEL.shortsActiveReel) ||
    document.querySelector(SEL.shortsContainer) ||
    document.querySelector(SEL.shortsPlayer) ||
    document.querySelector(SEL.html5Player) ||
    document.querySelector(SEL.videoAny)?.parentElement;
  if (!reel) return null;

  let button = document.getElementById(SHORTS_LAUNCHER_ID);
  if (!button) button = createShortsButton();

  const actions = reel.querySelector(SEL.shortsActions);

  if (actions) {
    button.classList.add('yd-shorts-launcher--inline');
    button.style.left = '';
    button.style.top = '';
    if (button.parentElement !== actions) actions.append(button);
  } else {
    button.classList.remove('yd-shorts-launcher--inline');
    const parent = document.body || document.documentElement;
    if (parent && button.parentElement !== parent) parent.append(button);
    placeShortsButton(button, reel);
  }

  updateLabel(button, 'tooltip.shortsDownload');
  return button;
}

/** Put exactly one launcher on screen for the current page, or none. */
function sync() {
  if (!started) return;

  const { kind } = getPageDescriptor(window.location.href);

  const watchButton =
    kind === 'watch' || kind === 'live' ? ensureWatch() : null;
  const shortsButton = kind === 'shorts' ? ensureShorts() : null;

  for (const node of document.querySelectorAll(`.${LAUNCHER_CLASS}`)) {
    if (node !== watchButton) node.remove();
  }

  const shortsNode = document.getElementById(SHORTS_LAUNCHER_ID);
  if (shortsNode && shortsNode !== shortsButton) shortsNode.remove();

  if (watchButton) updateLabel(watchButton, 'tooltip.download');
  if (shortsButton) updateLabel(shortsButton, 'tooltip.shortsDownload');
}

function scheduleSync() {
  if (positionFrame) return;
  positionFrame = requestAnimationFrame(() => {
    positionFrame = 0;
    sync();
  });
}

function updateLabels() {
  const watchButton = document.querySelector(`.${LAUNCHER_CLASS}[data-yd-kind='watch']`);
  const shortsButton = document.getElementById(SHORTS_LAUNCHER_ID);
  if (watchButton) updateLabel(watchButton, 'tooltip.download');
  if (shortsButton) updateLabel(shortsButton, 'tooltip.shortsDownload');
}

/** Start injecting launchers. Returns a stop function. */
export function startLauncher() {
  if (started) return () => {};
  started = true;

  injectLauncherStyles();

  unlisten = [
    bus.on('scan', sync),
    bus.on('navigate', () => {
      closeMenu({ restoreFocus: false });
      sync();
    }),
    onSettingsChange(updateLabels),
  ];

  window.addEventListener('resize', scheduleSync);
  window.addEventListener('scroll', scheduleSync, true);
  document.addEventListener('fullscreenchange', scheduleSync);

  sync();

  return () => {
    started = false;

    for (const off of unlisten) off();
    unlisten = [];

    window.removeEventListener('resize', scheduleSync);
    window.removeEventListener('scroll', scheduleSync, true);
    document.removeEventListener('fullscreenchange', scheduleSync);

    if (positionFrame) {
      cancelAnimationFrame(positionFrame);
      positionFrame = 0;
    }

    closeMenu({ restoreFocus: false });
    for (const node of document.querySelectorAll(`.${LAUNCHER_CLASS}`)) node.remove();
    document.getElementById(SHORTS_LAUNCHER_ID)?.remove();
  };
}
