/**
 * The download button in YouTube's own UI.
 *
 * Watch pages get two copies of the same launcher: one in the action bar under
 * the video (next to Share / Save) and one in the player's right control bar.
 * Both open the same menu, so the user can start a download from either place.
 * If the action bar is missing only the player-controls button is shown, and
 * when both bars are missing the button floats over the player. Shorts get a
 * button in the action rail, with a floating fallback when the rail markup
 * is not where we expect it. Re-injection is driven by the debounced "scan"
 * event, and duplicates are impossible because each slot is looked up by its
 * own `data-yd-slot` marker.
 *
 * In the watch action bar the button is built from YouTube's own spec-button
 * markup and classes, so it is pixel-identical to the native Share / Download
 * circle (background, rim light, ripple, hover and focus states) and uses the
 * native `tp-yt-paper-tooltip`. Other placements keep the player-chrome look.
 */

import { bus } from '../core/bus.js';
import {
  LAUNCHER_CLASS,
  LAUNCHER_HOST_CLASS,
  NATIVE_ACTION_BUTTON_CLASSES,
  NATIVE_SHORTS_BUTTON_CLASSES,
  NATIVE_SHORTS_ITEM_CLASSES,
  SEL,
  SHORTS_HOST_CLASS,
  SHORTS_LAUNCHER_ID,
} from '../core/constants.js';
import { logInfo } from '../core/log.js';
import { onSettingsChange } from '../core/settings.js';
import { t } from '../i18n/index.js';
import { getPageDescriptor } from '../utils/formats.js';
import { injectLauncherStyles } from '../styles/launcher.css.js';
import { iconElement } from './icons.js';
import { closeMenu, isMenuOpen, toggleMenu } from './menu.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const TOOLTIP_TAG = 'tp-yt-paper-tooltip';
const SHORTS_FLOATING_CLASS = `${SHORTS_HOST_CLASS}--floating`;
const SHORTS_LABEL_TEXT_CLASS =
  'ytAttributedStringHost ytAttributedStringWhiteSpacePreWrap ytAttributedStringTextAlignmentCenter ytAttributedStringWordWrapping';

/** One watch button per slot; the marker keeps re-injection idempotent. */
const WATCH_SLOT_ACTION = 'action';
const WATCH_SLOT_CONTROLS = 'controls';
const WATCH_SLOT_OVERLAY = 'overlay';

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

  const tooltip = button
    .closest(`.${LAUNCHER_HOST_CLASS}`)
    ?.querySelector(TOOLTIP_TAG);

  if (tooltip) {
    // The paper tooltip owns the visible label; a title would add a second,
    // browser-drawn tooltip on top of it.
    button.title = '';
    const text = tooltip.querySelector('#tooltip');
    if (text) text.textContent = label;
    else tooltip.textContent = label;
    return;
  }

  button.title = label;
}

/**
 * Shorts show a visible label under the circle, like the native like / share
 * buttons. The accessible name stays descriptive while the label is the short
 * download verb shared with the watch button.
 */
function updateShortsLabel(button) {
  if (!button) return;
  button.setAttribute('aria-label', t('tooltip.shortsDownload'));
  button.title = '';

  const label = button
    .closest(`.${SHORTS_HOST_CLASS}`)
    ?.querySelector(SEL.shortsButtonLabel);
  if (!label) return;

  const text = t('tooltip.download');
  const span = label.querySelector('span');
  if (span) span.textContent = text;
  else label.textContent = text;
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

/**
 * The icon subtree of a native spec button. The inline sizes keep it readable
 * even if YouTube's spec styles are unavailable.
 */
function createNativeIcon() {
  const icon = document.createElement('div');
  icon.setAttribute('aria-hidden', 'true');
  icon.className =
    'ytSpecButtonShapeNextIcon ytSpecButtonShapeNextElevatedContent';
  icon.style.width = '24px';
  icon.style.height = '24px';

  const wrapper = document.createElement('span');
  wrapper.className = 'ytIconWrapperHost';
  wrapper.style.display = 'inline-block';
  wrapper.style.width = '24px';
  wrapper.style.height = '24px';

  const shape = document.createElement('span');
  shape.className = 'yt-icon-shape ytSpecIconShapeHost';
  shape.style.display = 'block';
  shape.style.width = '100%';
  shape.style.height = '100%';

  const fill = document.createElement('div');
  fill.style.width = '100%';
  fill.style.height = '100%';
  fill.style.display = 'block';
  fill.style.fill = 'currentcolor';

  const svg = iconElement('downloadFilled');
  svg.setAttribute('xmlns', SVG_NS);
  svg.setAttribute('height', '24');
  svg.setAttribute('width', '24');
  svg.style.pointerEvents = 'none';
  svg.style.display = 'inherit';
  svg.style.width = '100%';
  svg.style.height = '100%';

  fill.append(svg);
  shape.append(fill);
  wrapper.append(shape);
  icon.append(wrapper);
  return icon;
}

/** Native press ripple. `yt-touch-feedback-shape` is a plain styled tag. */
function createTouchFeedback() {
  const node = document.createElement('yt-touch-feedback-shape');
  node.setAttribute('aria-hidden', 'true');
  node.className =
    'ytSpecTouchFeedbackShapeHost ytSpecTouchFeedbackShapeTouchResponse';

  const stroke = document.createElement('div');
  stroke.className = 'ytSpecTouchFeedbackShapeStroke';
  const fill = document.createElement('div');
  fill.className = 'ytSpecTouchFeedbackShapeFill';
  node.append(stroke, fill);
  return node;
}

/** Native static rim light on the tonal button. */
function createLightShape() {
  const node = document.createElement('yt-light-shape');
  node.setAttribute('aria-hidden', 'true');
  node.className =
    'contribYtLightShapeHost contribYtLightShapeStaticRimLightTonal contribYtLightShapeStaticRimLight';
  node.style.cssText =
    '--yt-light-wash-opacity: 0; --yt-light-wash-x: 0px; --yt-light-wash-y: 0px; --yt-light-wash-size: 0px;';

  const wash = document.createElement('div');
  wash.className =
    'contribYtLightShapeStaticWashLight contribYtLightShapeStaticWashLightTonal';
  node.append(wash);
  return node;
}

/** The native tooltip, or null when YouTube does not define the element. */
function createTooltip() {
  if (!document.defaultView?.customElements?.get(TOOLTIP_TAG)) return null;

  const tooltip = document.createElement(TOOLTIP_TAG);
  tooltip.setAttribute('offset', '8');
  tooltip.setAttribute('role', 'tooltip');
  tooltip.setAttribute('tabindex', '-1');
  tooltip.setAttribute('aria-label', 'tooltip');
  tooltip.textContent = t('tooltip.download');
  return tooltip;
}

/**
 * Copy the live class list from a native standalone icon button (Download,
 * then Share) so experiments and redesigns keep matching. Only an icon-button
 * class set is accepted: a text pill's classes would size ours wrong.
 */
function nativeActionClasses() {
  const sample = document.querySelector(SEL.watchNativeIconButton);
  const names =
    typeof sample?.className === 'string'
      ? sample.className
          .split(/\s+/)
          .filter((name) => name && !name.startsWith('style-scope'))
      : [];
  return names.includes('ytSpecButtonShapeNextIconButton')
    ? names
    : NATIVE_ACTION_BUTTON_CLASSES;
}

function nativeShortsClasses() {
  const sample = document.querySelector(SEL.shortsNativeIconButton);
  const names =
    typeof sample?.className === 'string'
      ? sample.className
          .split(/\s+/)
          .filter((name) => name && !name.startsWith('style-scope'))
      : [];
  return names.includes('ytSpecButtonShapeNextIconButton')
    ? names
    : NATIVE_SHORTS_BUTTON_CLASSES;
}

function removeActionClasses(button) {
  const applied = button.dataset.ydNativeClasses;
  if (applied) button.classList.remove(...applied.split(' '));
  delete button.dataset.ydNativeClasses;
}

function applyActionClasses(button) {
  removeActionClasses(button);
  const classes = nativeActionClasses();
  button.classList.add(...classes);
  button.dataset.ydNativeClasses = classes.join(' ');
}

function applyShortsClasses(button) {
  const applied = button.dataset.ydShortsClasses;
  if (applied) button.classList.remove(...applied.split(' '));

  const classes = nativeShortsClasses();
  button.classList.add(...classes);
  button.dataset.ydShortsClasses = classes.join(' ');
}

/**
 * YouTube's own wrapper for a button renderer. The button and the paper
 * tooltip are siblings inside it, which is what makes the tooltip track the
 * button on hover exactly like a native one.
 */
function ensureActionHost(button) {
  const existing = button.closest(`.${LAUNCHER_HOST_CLASS}`);
  if (existing) {
    // YouTube may define the tooltip element after the first mount.
    if (!existing.querySelector(TOOLTIP_TAG)) {
      const late = createTooltip();
      if (late) existing.append(late);
    }
    return existing;
  }

  const host = document.createElement('div');
  host.className = LAUNCHER_HOST_CLASS;
  host.append(button);

  const tooltip = createTooltip();
  if (tooltip) host.append(tooltip);

  return host;
}

function leaveActionHost(button) {
  const host = button.closest(`.${LAUNCHER_HOST_CLASS}`);
  if (!host) return;
  button.remove();
  host.remove();
}

/** Native icon, ripple and rim light; also upgrades a button from an older
 *  script version in place, without losing its click listener. */
function ensureNativeChrome(button) {
  if (button.dataset.ydNativeIcon === '1') return;
  button.dataset.ydNativeIcon = '1';
  button.setAttribute('aria-disabled', 'false');
  button.replaceChildren(
    createNativeIcon(),
    createTouchFeedback(),
    createLightShape(),
  );
}

/**
 * Player-chrome icon: a bare SVG centered by the launcher's own flex rule.
 * The spec-button wrapper above is tuned for the 40 px action bar and its
 * nested size wrappers do not center reliably inside a `.ytp-button`.
 */
function ensurePlayerChrome(button) {
  if (button.dataset.ydNativeIcon === 'simple') return;
  button.dataset.ydNativeIcon = 'simple';
  const svg = iconElement('downloadFilled');
  svg.setAttribute('xmlns', SVG_NS);
  svg.setAttribute('width', '24');
  svg.setAttribute('height', '24');
  button.replaceChildren(svg);
}

function createWatchButton(slot, placement) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = LAUNCHER_CLASS;
  button.dataset.ydKind = 'watch';
  button.dataset.ydSlot = slot;
  button.setAttribute('aria-disabled', 'false');
  button.title = '';
  if (slot === WATCH_SLOT_ACTION) ensureNativeChrome(button);
  else ensurePlayerChrome(button);
  bindOpen(button, placement);
  return button;
}

function createShortsButton() {
  const button = document.createElement('button');
  button.type = 'button';
  button.id = SHORTS_LAUNCHER_ID;
  button.dataset.ydKind = 'shorts';
  button.setAttribute('aria-disabled', 'false');
  button.title = '';
  ensureNativeChrome(button);
  bindOpen(button, 'left');
  return button;
}

/** The native action-rail item: a SizeL tonal button with a label below it. */
function createShortsHost(button) {
  const host = document.createElement('div');
  host.className = `${SHORTS_HOST_CLASS} ${NATIVE_SHORTS_ITEM_CLASSES.join(' ')}`;
  // Clicks on the label must not count as clicks outside the open menu.
  host.dataset.ydLauncherSurface = '1';

  const label = document.createElement('label');
  label.className = 'ytSpecButtonShapeWithLabelHost';

  const text = document.createElement('div');
  text.className = 'ytSpecButtonShapeWithLabelLabel';
  text.setAttribute('aria-hidden', 'false');

  const span = document.createElement('span');
  span.className = SHORTS_LABEL_TEXT_CLASS;
  span.setAttribute('role', 'text');

  text.append(span);
  label.append(button, text);
  host.append(label);
  return host;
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
function applyActionSpacing(host, bar) {
  if (host.dataset.ydSpacingFor === 'action' && host.parentElement === bar) {
    return;
  }
  host.dataset.ydSpacingFor = 'action';

  const previous = host.previousElementSibling;
  const barStyle = getComputedStyle(bar);
  const gap = parseFloat(barStyle.columnGap || barStyle.gap) || 0;
  const previousMargin = previous
    ? parseFloat(getComputedStyle(previous).marginRight) || 0
    : 0;

  host.style.marginLeft = gap > 0 || previousMargin > 0 ? '0px' : '8px';
}

function findWatchButton(slot) {
  return document.querySelector(
    `.${LAUNCHER_CLASS}[data-yd-kind='watch'][data-yd-slot='${slot}']`,
  );
}

function resetWatchButtonStyles(button) {
  button.style.position = '';
  button.style.left = '';
  button.style.top = '';
  button.style.right = '';
  button.style.marginLeft = '';
}

/** The copy in the action row under the video, painted like a native button. */
function ensureActionButton(bar) {
  let button = findWatchButton(WATCH_SLOT_ACTION);
  if (!button) {
    button = createWatchButton(WATCH_SLOT_ACTION, 'below');
    logInfo('watch launcher mounted', { placement: 'actions' });
  } else {
    ensureNativeChrome(button);
  }

  button.classList.add('yd-launcher--action');
  button.classList.remove('ytp-button', 'yd-launcher--overlay');
  resetWatchButtonStyles(button);
  button.dataset.ydPlacement = 'below';
  applyActionClasses(button);

  // YouTube's own classes paint it, and the host gives the paper tooltip a
  // parent, exactly like a native button renderer.
  const host = ensureActionHost(button);
  if (host.parentElement !== bar) bar.append(host);
  applyActionSpacing(host, bar);

  updateLabel(button, 'tooltip.download');
  return button;
}

/** The copy in the player's right control bar, reachable while watching. */
function ensureControlsButton(controls) {
  let button = findWatchButton(WATCH_SLOT_CONTROLS);
  if (!button) {
    button = createWatchButton(WATCH_SLOT_CONTROLS, 'above');
    logInfo('watch launcher mounted', { placement: 'player-controls' });
  } else {
    ensurePlayerChrome(button);
  }

  removeActionClasses(button);
  leaveActionHost(button);
  button.classList.remove('yd-launcher--action', 'yd-launcher--overlay');
  button.classList.add('ytp-button');
  resetWatchButtonStyles(button);
  button.dataset.ydPlacement = 'above';
  delete button.dataset.ydSpacingFor;
  if (button.parentElement !== controls) {
    controls.insertBefore(button, controls.firstElementChild);
  }

  updateLabel(button, 'tooltip.download');
  return button;
}

/** Last resort: float over the player when both YouTube bars are missing. */
function ensureOverlayButton(player) {
  let button = findWatchButton(WATCH_SLOT_OVERLAY);
  if (!button) {
    button = createWatchButton(WATCH_SLOT_OVERLAY, 'below');
    logInfo('watch launcher mounted', { placement: 'player-overlay' });
  } else {
    ensurePlayerChrome(button);
  }

  removeActionClasses(button);
  leaveActionHost(button);
  button.classList.remove('yd-launcher--action', 'ytp-button');
  button.classList.add('yd-launcher--overlay');
  resetWatchButtonStyles(button);
  button.dataset.ydPlacement = 'below';
  delete button.dataset.ydSpacingFor;
  if (button.parentElement !== player) player.append(button);
  placeOverlayButton(button, player);

  updateLabel(button, 'tooltip.download');
  return button;
}

/**
 * Which watch slots should be mounted. Both bars when present, the controls
 * button alone when the action bar is missing, and the floating overlay only
 * when neither bar exists. Pure so the branch matrix can be tested in Node.
 */
export function watchSlots({ actionBar = false, controls = false, player = false } = {}) {
  const slots = [];
  if (actionBar) slots.push(WATCH_SLOT_ACTION);
  if (controls) slots.push(WATCH_SLOT_CONTROLS);
  if (!actionBar && !controls && player) slots.push(WATCH_SLOT_OVERLAY);
  return slots;
}

/**
 * Every watch launcher that should be on screen: the action-bar copy and the
 * player-controls copy are independent, so one missing bar does not take the
 * other down. The floating overlay replaces them only when both are gone.
 */
function ensureWatch() {
  const bar = watchActionBar();
  const controls = watchControls();
  const player = bar || controls ? null : watchPlayer();
  const buttons = [];

  for (const slot of watchSlots({
    actionBar: Boolean(bar),
    controls: Boolean(controls),
    player: Boolean(player),
  })) {
    if (slot === WATCH_SLOT_ACTION) buttons.push(ensureActionButton(bar));
    else if (slot === WATCH_SLOT_CONTROLS) buttons.push(ensureControlsButton(controls));
    else buttons.push(ensureOverlayButton(player));
  }

  return buttons;
}

function placeShortsButton(host, container) {
  const rect = container.getBoundingClientRect();
  if (rect.width === 0 && rect.height === 0) return;

  const width = 48;
  const height = 78;
  const left = clamp(rect.right - width - 16, 12, window.innerWidth - width - 12);
  const top = clamp(rect.bottom - 148, 12, window.innerHeight - height - 12);

  host.style.left = `${Math.round(left)}px`;
  host.style.top = `${Math.round(top)}px`;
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
  if (button) {
    // Upgrades a bare button mounted by an older script in place.
    ensureNativeChrome(button);
    button.classList.remove('yd-shorts-launcher--inline');
    button.style.position = '';
    button.style.left = '';
    button.style.top = '';
  } else {
    button = createShortsButton();
  }

  let host = button.closest(`.${SHORTS_HOST_CLASS}`);
  if (!host) host = createShortsHost(button);

  applyShortsClasses(button);

  const actions = reel.querySelector(SEL.shortsActions);

  if (actions) {
    host.classList.remove(SHORTS_FLOATING_CLASS);
    host.style.left = '';
    host.style.top = '';
    if (host.parentElement !== actions) actions.append(host);
  } else {
    host.classList.add(SHORTS_FLOATING_CLASS);
    const parent = document.body || document.documentElement;
    if (parent && host.parentElement !== parent) parent.append(host);
    placeShortsButton(host, reel);
  }

  updateShortsLabel(button);
  return button;
}

/** Put exactly one launcher on screen for the current page, or none. */
function sync() {
  if (!started) return;

  const { kind } = getPageDescriptor(window.location.href);

  const watchButtons =
    kind === 'watch' || kind === 'live' ? ensureWatch() : [];
  const shortsButton = kind === 'shorts' ? ensureShorts() : null;

  for (const node of document.querySelectorAll(`.${LAUNCHER_CLASS}`)) {
    if (!watchButtons.includes(node)) node.remove();
  }

  for (const node of document.querySelectorAll(`.${LAUNCHER_HOST_CLASS}`)) {
    if (!watchButtons.some((button) => node.contains(button))) node.remove();
  }

  const shortsNode = document.getElementById(SHORTS_LAUNCHER_ID);
  if (shortsNode && shortsNode !== shortsButton) shortsNode.remove();

  for (const node of document.querySelectorAll(`.${SHORTS_HOST_CLASS}`)) {
    if (!shortsButton || !node.contains(shortsButton)) node.remove();
  }

  for (const button of watchButtons) updateLabel(button, 'tooltip.download');
  if (shortsButton) updateShortsLabel(shortsButton);
}

function scheduleSync() {
  if (positionFrame) return;
  positionFrame = requestAnimationFrame(() => {
    positionFrame = 0;
    sync();
  });
}

function updateLabels() {
  const watchButtons = document.querySelectorAll(
    `.${LAUNCHER_CLASS}[data-yd-kind='watch']`,
  );
  const shortsButton = document.getElementById(SHORTS_LAUNCHER_ID);
  for (const button of watchButtons) updateLabel(button, 'tooltip.download');
  if (shortsButton) updateShortsLabel(shortsButton);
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
    for (const node of document.querySelectorAll(`.${LAUNCHER_HOST_CLASS}`)) node.remove();
    document.getElementById(SHORTS_LAUNCHER_ID)?.remove();
    for (const node of document.querySelectorAll(`.${SHORTS_HOST_CLASS}`)) node.remove();
  };
}
