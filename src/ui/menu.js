/**
 * The download menu.
 *
 * One shadow-DOM host holds the whole panel. The menu renders a pure model
 * built from the feature registry, runs item actions with an AbortController,
 * and reports results through toasts. Everything that survives a re-render
 * (download progress, the in-flight run) lives in module state.
 */

import { features } from '../features/index.js';
import { getContext, getPlayerResponse } from '../core/player.js';
import {
  getSettings,
  onSettingsChange,
  resetSettings,
  updateSettings,
} from '../core/settings.js';
import {
  configureLocale,
  currentLocale,
  t,
} from '../i18n/index.js';
import { LANGUAGES, languageName } from '../i18n/languages.js';
import { ERR, MENU_ID, VERSION } from '../core/constants.js';
import { getLogText, logError, logInfo } from '../core/log.js';
import { copyText } from '../core/download.js';
import { buildMenuModel, errorMessageKey } from './menu-model.js';
import { show as showToast } from './toast.js';
import { iconElement } from './icons.js';
import { menuStyles } from '../styles/menu.css.js';

const VIEWPORT_MARGIN = 8;
const RESET_SUCCESS_MS = 1100;
const RESET_ERROR_MS = 2200;
const CLOSE_MS = 120;
const MENU_WIDTH = 320;

let host = null;
let root = null;
let menuEl = null;
let anchorEl = null;
let placement = 'above';
let closingHost = null;
let closeTimer = 0;

let context = null;
let sections = [];
let loading = true;
let view = 'menu';
let running = null;
let languageMenuOpen = false;
let chooser = null;

let loadController = null;
let loadToken = 0;
let resetTimer = 0;
let positionFrame = 0;

let lastFocus = null;
let unsubscribeSettings = null;
let themeObserver = null;

let onDocPointerDown = null;
let onKeyDown = null;
let onRootClick = null;
let onViewportChange = null;

/* ------------------------------------------------------------------ helpers */

function el(tag, className) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  return node;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function keyOf(section, item) {
  return `${section.id}:${item.id}`;
}

function navList() {
  if (!root) return [];
  return [...root.querySelectorAll('[data-nav]:not([disabled])')];
}

function findNav(name) {
  if (!name || !root) return null;
  return navList().find((node) => node.dataset.nav === name) ?? null;
}

function focusNav(name) {
  findNav(name)?.focus({ preventScroll: true });
}

function focusFirst({ force = false } = {}) {
  const active = root?.activeElement;
  if (!force && !active) return;

  const bodyNav = root?.querySelector('.menu-body [data-nav]:not([disabled])');
  (bodyNav ?? navList()[0])?.focus({ preventScroll: true });
}

function isDarkTheme() {
  const html = document.documentElement;
  if (html.hasAttribute('dark')) return true;
  return Boolean(document.querySelector('ytd-app')?.hasAttribute('dark'));
}

function applyTheme() {
  if (!host) return;
  host.dataset.theme = isDarkTheme() ? 'dark' : 'light';
}

function updateLauncherState() {
  const open = Boolean(host);
  for (const launcher of document.querySelectorAll('[data-yd-launcher="1"]')) {
    launcher.setAttribute('aria-expanded', String(open));
    launcher.toggleAttribute('data-yd-open', open && launcher === anchorEl);
  }
}

/** Remove the panel of a just-closed menu at once (e.g. before reopening). */
function dropClosingHost() {
  if (closeTimer) {
    clearTimeout(closeTimer);
    closeTimer = 0;
  }
  closingHost?.remove();
  closingHost = null;
}

function percentOf(ratio) {
  const value = Math.min(1, Math.max(0, Number(ratio) || 0));
  return Math.min(99, Math.floor(value * 100));
}

function statusText() {
  if (!running) return '';
  if (running.status === 'done') return t('status.done');
  if (running.status === 'error') return t('status.failed');
  if (running.status === 'cancelled') return t('status.cancelled');
  return t(running.phaseKey, { percent: percentOf(running.progress) });
}

function viewTitle() {
  if (view === 'settings') return t('menu.settings');
  if (view === 'chooser') return chooser?.title || t('menu.title');
  return t('menu.title');
}

/* ------------------------------------------------------------------- models */

/** Build the section model for the current context. */
function rebuildSections() {
  if (!context) {
    sections = [];
    return;
  }

  const itemsByFeature = {};

  for (const feature of features) {
    // Features that need the player response appear once it settles (or fails).
    if (feature.needsResponse && !context.response && !context.responseError) continue;

    try {
      itemsByFeature[feature.id] = feature.buildItems(context) ?? [];
    } catch (error) {
      logError(ERR.FORMATS, error, { feature: feature.id });
      itemsByFeature[feature.id] = [];
    }
  }

  sections = buildMenuModel({ features, itemsByFeature });
}

async function loadMenu() {
  loadController?.abort();
  const controller = new AbortController();
  loadController = controller;
  const token = ++loadToken;

  context = {
    ...getContext(),
    settings: getSettings(),
    response: null,
    responseError: null,
  };

  logInfo('menu opened', {
    videoId: context.videoId,
    title: context.title,
    kind: context.page?.kind ?? null,
  });

  loading = true;
  rebuildSections();
  render();

  const needsResponse = features.some((feature) => feature.needsResponse);

  if (needsResponse && context.videoId) {
    try {
      const response = await getPlayerResponse(context.videoId, {
        signal: controller.signal,
      });
      if (token !== loadToken) return;
      context.response = response;
    } catch (error) {
      if (token !== loadToken || controller.signal.aborted) return;
      context.responseError = error;
      logError(error?.code ?? ERR.RESPONSE, error, { videoId: context.videoId });
    }
  }

  if (token !== loadToken) return;
  loading = false;
  rebuildSections();
  render();
  focusFirst();
}

/* ------------------------------------------------------------------- render */

function render() {
  if (!menuEl) return;

  const focused = root.activeElement?.dataset?.nav ?? null;
  const scrollTop = menuEl.querySelector('.menu-body')?.scrollTop ?? 0;
  menuEl.replaceChildren(renderHead(), renderBody(), renderFoot());
  menuEl.setAttribute('aria-label', viewTitle());

  // A re-render must not jump a scrolled list back to the top (for example
  // when the clicked quality row turns into the progress row).
  const body = menuEl.querySelector('.menu-body');
  if (body && scrollTop) body.scrollTop = scrollTop;

  if (focused) focusNav(focused);
  positionLanguageMenu();
  schedulePosition();
}

function renderHead() {
  const head = el('div', 'menu-head');

  if (view !== 'menu') {
    const back = el('button', 'icon-btn');
    back.type = 'button';
    back.append(iconElement('back'));
    back.dataset.nav = 'menu.back';
    back.title = t('menu.back');
    back.setAttribute('aria-label', t('menu.back'));
    back.addEventListener('click', showMenuView);
    head.append(back);
  }

  const text = el('div', 'head-text');
  const title = el('div', 'head-title');
  title.textContent = viewTitle();
  text.append(title);

  if (view === 'menu' && context?.title) {
    const sub = el('div', 'head-sub');
    sub.textContent = context.title;
    sub.title = context.title;
    text.append(sub);
  }
  head.append(text);

  const close = el('button', 'icon-btn');
  close.type = 'button';
  close.append(iconElement('close'));
  close.dataset.nav = 'menu.close';
  close.title = t('menu.close');
  close.setAttribute('aria-label', t('menu.close'));
  close.addEventListener('click', () => closeMenu());
  head.append(close);

  return head;
}

function renderBody() {
  const body = el('div', 'menu-body');

  if (view === 'settings') {
    body.append(renderSettings());
    return body;
  }

  if (view === 'chooser') {
    body.append(renderChooser());
    return body;
  }

  for (const [index, section] of sections.entries()) {
    body.append(renderSection(section, index));
  }

  if (loading) body.append(renderState('loading'));
  else if (sections.length === 0) body.append(renderState('error'));

  return body;
}

function renderFoot() {
  const foot = el('div', 'menu-foot');

  if (view === 'menu') {
    const settings = el('button', 'foot-btn');
    settings.type = 'button';
    settings.dataset.nav = 'menu.settings';
    settings.append(iconElement('gear'));
    const label = document.createElement('span');
    label.textContent = t('menu.settings');
    settings.append(label);
    settings.addEventListener('click', showSettingsView);
    foot.append(settings);
  }

  const version = el('span', 'foot-version');
  version.textContent = `v${VERSION}`;
  version.title = t('menu.version', { version: VERSION });
  foot.append(version);

  return foot;
}

function renderSection(section, index = 0) {
  const wrapper = el('section', 'section');
  wrapper.style.setProperty('--yd-i', String(index));
  const title = el('div', 'section-title');
  title.textContent = t(section.titleKey);

  const list = el('div', 'section-items');
  for (const item of section.items) list.append(renderItem(section, item));

  wrapper.append(title, list);
  return wrapper;
}

function renderChooser() {
  const wrapper = el('section', 'section');
  const title = el('div', 'section-title');
  title.textContent = t('video.chooseAudio');

  const list = el('div', 'section-items');
  const section = { id: chooser.sectionId };
  for (const option of chooser.options) {
    list.append(renderItem(section, option));
  }

  wrapper.append(title, list);
  return wrapper;
}

function renderState(kind) {
  const state = el('div', kind === 'error' ? 'state state--error' : 'state');

  if (kind === 'error') {
    state.append(iconElement('error'));

    const text = el('span', 'state-text');
    text.textContent = t('menu.error');
    state.append(text);

    const retry = el('button', 'state-retry');
    retry.type = 'button';
    retry.dataset.nav = 'state.retry';
    retry.textContent = t('menu.retry');
    retry.addEventListener('click', loadMenu);
    state.append(retry);
    return state;
  }

  const spin = el('span', 'spin');
  spin.append(iconElement('spinner'));
  state.append(spin);

  const text = el('span', 'state-text');
  text.textContent = t('menu.loading');
  state.append(text);
  return state;
}

function renderItem(section, item) {
  const key = keyOf(section, item);
  const active = Boolean(running) && running.baseKey === key;

  const row = el('div', 'item');
  row.dataset.key = key;
  if (item.disabled) row.classList.add('is-disabled');
  if (active) {
    row.classList.add('is-running');
    if (running.status === 'done') row.classList.add('is-done');
    row.dataset.runKey = running.key;
  }

  const iconWrap = el('span', 'item-icon');
  iconWrap.append(iconElement(item.icon || 'download'));

  if (active) {
    // A secondary action (e.g. "copy frame") shares the row with its main
    // item, so show the label of whatever is actually running.
    const activeItem = running.key === key ? item : running.item || item;
    row.append(iconWrap, renderRunningText(activeItem), renderCancelButton());
    return row;
  }

  const main = el('button', 'item-main');
  main.type = 'button';
  main.dataset.nav = key;
  main.disabled = Boolean(item.disabled || running);
  if (item.disabled) main.title = item.disabledReason || '';
  main.append(iconWrap, renderItemText(item));
  main.addEventListener('click', () => runItem(section, item, key));
  row.append(main);

  const secondary = item.secondary;
  if (secondary) {
    const side = el('button', 'item-side');
    side.type = 'button';
    side.dataset.nav = keyOf(section, secondary);
    side.disabled = Boolean(secondary.disabled || item.disabled || running);
    side.title = secondary.label || '';
    side.setAttribute('aria-label', secondary.label || '');
    side.append(iconElement(secondary.icon || 'copy'));
    side.addEventListener('click', () => runItem(section, secondary, key));
    row.append(side);
  }

  return row;
}

function renderItemText(item) {
  const text = el('span', 'item-text');

  const label = el('span', 'item-label');
  label.textContent = item.label;
  text.append(label);

  const hintText = item.disabled
    ? item.disabledReason || item.hint || ''
    : item.hint || '';

  if (hintText) {
    const hint = el('span', 'item-hint');
    hint.textContent = hintText;
    text.append(hint);
  }

  return text;
}

function renderRunningText(item) {
  const text = el('div', 'item-text');

  const label = el('div', 'item-label');
  label.textContent = item.label;
  text.append(label);

  const status = el('div', 'item-status');
  status.dataset.runStatus = '';
  status.textContent = statusText();
  text.append(status);

  const percent = running.status === 'done' ? 100 : percentOf(running.progress);
  const progress = el('div', 'progress');
  progress.dataset.runProgress = '';
  progress.setAttribute('role', 'progressbar');
  progress.setAttribute('aria-valuemin', '0');
  progress.setAttribute('aria-valuemax', '100');
  progress.setAttribute('aria-valuenow', String(percent));

  const fill = el('div', 'progress-fill');
  fill.dataset.runFill = '';
  fill.style.width = `${percent}%`;
  progress.append(fill);
  text.append(progress);

  return text;
}

function renderCancelButton() {
  const cancel = el('button', 'item-side item-cancel');
  cancel.type = 'button';
  cancel.append(iconElement('close'));
  cancel.dataset.nav = `${running.key}:cancel`;
  cancel.title = t('action.cancel');
  cancel.setAttribute('aria-label', t('action.cancel'));
  cancel.disabled = running.status === 'done';
  cancel.addEventListener('click', cancelRun);
  return cancel;
}

function renderSettings() {
  const wrapper = el('div', 'settings');

  wrapper.append(
    renderLanguageSetting(),
    renderSettingGroup(
      t('settings.imageFormat'),
      [
        { value: 'png', label: t('settings.png') },
        { value: 'jpeg', label: t('settings.jpeg') },
      ],
      getSettings().imageFormat,
      (value) => applySetting('imageFormat', value),
      'settings.imageFormat',
    ),
  );

  const reset = el('button', 'reset-btn');
  reset.type = 'button';
  reset.dataset.nav = 'settings.reset';
  reset.textContent = t('settings.reset');
  reset.addEventListener('click', () => {
    languageMenuOpen = false;
    resetSettings();
    logInfo('settings reset');
    showToast(t('settings.saved'), { type: 'info', timeout: 1500 });
  });
  wrapper.append(reset);

  const copyLogs = el('button', 'reset-btn logs-btn');
  copyLogs.type = 'button';
  copyLogs.dataset.nav = 'settings.logs';
  copyLogs.textContent = t('settings.copyLogs');
  copyLogs.addEventListener('click', async () => {
    const text = getLogText({ settings: getSettings() });
    try {
      await copyText(text);
      logInfo('diagnostic log copied', { bytes: text.length });
      showToast(t('toast.logsCopied'), { type: 'success', timeout: 1800 });
    } catch (error) {
      logError(ERR.CLIPBOARD, error, { action: 'settings.logs' });
      showToast(t('toast.logsCopyFailed'), { type: 'error', code: ERR.CLIPBOARD });
    }
  });
  wrapper.append(copyLogs);

  return wrapper;
}

function languageOptions() {
  return [
    { value: 'auto', label: t('settings.languageAuto'), lang: null },
    ...LANGUAGES.map(({ code, native }) => ({
      value: code,
      label: native,
      lang: code,
    })),
  ];
}

function languageLabel(value) {
  if (value === 'auto') {
    return `${t('settings.languageAuto')} · ${languageName(currentLocale())}`;
  }
  return languageName(value);
}

function renderLanguageSetting() {
  const group = el('div', 'set-group');

  const label = el('div', 'set-label');
  label.textContent = t('settings.language');
  group.append(label);

  const current = getSettings().language;
  const select = el('div', 'select');
  if (languageMenuOpen) select.classList.add('is-open');

  const name = languageLabel(current);
  const trigger = el('button', 'select-trigger');
  trigger.type = 'button';
  trigger.dataset.nav = 'settings.language';
  trigger.setAttribute('aria-haspopup', 'listbox');
  trigger.setAttribute('aria-expanded', String(languageMenuOpen));
  trigger.setAttribute('aria-label', `${t('settings.language')}: ${name}`);
  trigger.title = name;

  const globe = el('span', 'select-icon');
  globe.append(iconElement('globe'));

  const value = el('span', 'select-value');
  value.textContent = name;
  if (current !== 'auto') value.lang = current;

  const chevron = el('span', 'select-chevron');
  chevron.append(iconElement('chevron'));

  trigger.append(globe, value, chevron);
  trigger.addEventListener('click', toggleLanguageMenu);
  select.append(trigger);

  if (languageMenuOpen) {
    const list = el('div', 'select-menu');
    list.setAttribute('role', 'listbox');
    list.setAttribute('aria-label', t('settings.language'));

    for (const option of languageOptions()) {
      list.append(renderLanguageOption(option, current));
    }

    select.append(list);
  }

  group.append(select);
  return group;
}

function renderLanguageOption(option, current) {
  const selected = option.value === current;

  const button = el('button', 'select-option');
  button.type = 'button';
  button.dataset.nav = `settings.language.${option.value}`;
  button.setAttribute('role', 'option');
  button.setAttribute('aria-selected', String(selected));
  if (option.lang) button.lang = option.lang;

  const label = el('span', 'select-option-label');
  label.textContent = option.label;
  button.append(label);

  if (selected) {
    const check = el('span', 'select-check');
    check.append(iconElement('check'));
    button.append(check);
  }

  button.addEventListener('click', () => pickLanguage(option.value));
  return button;
}

function toggleLanguageMenu() {
  languageMenuOpen = !languageMenuOpen;
  render();
  focusNav(
    languageMenuOpen
      ? `settings.language.${getSettings().language}`
      : 'settings.language',
  );
}

function closeLanguageMenu() {
  if (!languageMenuOpen) return;
  languageMenuOpen = false;
  render();
}

function pickLanguage(value) {
  languageMenuOpen = false;
  if (getSettings().language === value) render();
  else applySetting('language', value);
  focusNav('settings.language');
}

function languageOptionNavs() {
  if (!root) return [];
  return [...root.querySelectorAll('[data-nav^="settings.language."]')];
}

function handleLanguageKeys(event) {
  const options = languageOptionNavs();
  if (options.length === 0) return false;

  if (event.key === 'Tab') {
    closeLanguageMenu();
    focusNav('settings.language');
    // Fall through to the generic navigation handler, which moves from the
    // trigger to the next (or previous) control.
    return false;
  }

  const index = options.indexOf(root.activeElement);
  let next;

  if (event.key === 'ArrowDown') next = index < 0 ? 0 : (index + 1) % options.length;
  else if (event.key === 'ArrowUp') next = index <= 0 ? options.length - 1 : index - 1;
  else if (event.key === 'Home') next = 0;
  else if (event.key === 'End') next = options.length - 1;
  else return false;

  event.preventDefault();
  options[next].focus();
  return true;
}

function renderSettingGroup(labelText, options, current, onPick, navPrefix) {
  const group = el('div', 'set-group');

  const label = el('div', 'set-label');
  label.textContent = labelText;
  group.append(label);

  const segmented = el('div', 'segmented');
  segmented.setAttribute('role', 'group');
  segmented.setAttribute('aria-label', labelText);

  for (const option of options) {
    const button = el('button', 'seg-btn');
    button.type = 'button';
    button.dataset.nav = `${navPrefix}.${option.value}`;
    button.textContent = option.label;
    button.setAttribute('aria-pressed', String(option.value === current));
    button.addEventListener('click', () => onPick(option.value));
    segmented.append(button);
  }

  group.append(segmented);
  return group;
}

function applySetting(key, value) {
  if (getSettings()[key] === value) return;
  updateSettings({ [key]: value });
  logInfo('setting changed', { key, value });
  showToast(t('settings.saved'), { type: 'info', timeout: 1400 });
}

/* ------------------------------------------------------------------ actions */

function updateProgress() {
  if (!running || !menuEl) return;

  const row = [...menuEl.querySelectorAll('[data-run-key]')].find(
    (node) => node.dataset.runKey === running.key,
  );
  if (!row) return;

  const percent = running.status === 'done' ? 100 : percentOf(running.progress);
  const fill = row.querySelector('[data-run-fill]');
  if (fill) fill.style.width = `${percent}%`;

  const bar = row.querySelector('[data-run-progress]');
  if (bar) bar.setAttribute('aria-valuenow', String(percent));

  const status = row.querySelector('[data-run-status]');
  if (status) status.textContent = statusText();

  row.classList.toggle('is-done', running.status === 'done');
}

function finishRun(key) {
  if (resetTimer) {
    clearTimeout(resetTimer);
    resetTimer = 0;
  }
  if (!running || running.key !== key) return;

  const hadFocus = document.activeElement === host;
  running = null;
  render();
  if (hadFocus) focusFirst({ force: true });
}

async function runItem(section, item, baseKey) {
  if (!item || item.disabled || running) return;

  // Several audio tracks: ask which one before downloading the merge.
  if (Array.isArray(item.choices) && item.choices.length > 0) {
    openChooser(section, item);
    return;
  }

  const key = keyOf(section, item);
  const controller = new AbortController();

  const session = {
    key,
    baseKey: baseKey || key,
    item,
    controller,
    progress: 0,
    phaseKey: 'status.preparing',
    status: 'running',
    cancelled: false,
  };
  running = session;

  logInfo('run start', {
    key,
    item: item.id,
    videoId: context?.videoId ?? null,
    title: context?.title ?? null,
  });

  render();
  focusNav(`${key}:cancel`);

  const api = {
    signal: controller.signal,
    onProgress(ratio, phaseKey) {
      if (session.cancelled) return;
      session.progress = Math.min(1, Math.max(0, Number(ratio) || 0));
      if (phaseKey) session.phaseKey = phaseKey;
      if (running === session) updateProgress();
    },
  };

  try {
    await item.run(api);

    if (session.cancelled) {
      if (!session.notified) {
        session.notified = true;
        showToast(t('toast.cancelled'), { type: 'info' });
      }
      finishRun(key);
      return;
    }

    // The menu may have been closed while the file was downloading; the
    // download still finished, so the toast is shown regardless.
    showToast(t(item.toastKey || 'status.done'), { type: 'success' });
    logInfo('run finished', { key });
    if (running !== session) return;

    session.status = 'done';
    session.progress = 1;
    session.phaseKey = 'status.done';
    updateProgress();
    resetTimer = setTimeout(() => finishRun(key), RESET_SUCCESS_MS);
  } catch (error) {
    if (session.cancelled || controller.signal.aborted) {
      if (!session.notified) {
        session.notified = true;
        showToast(t('toast.cancelled'), { type: 'info' });
      }
      finishRun(key);
      return;
    }

    logError(error?.code ?? ERR.SCAN, error, { action: item.id });
    showToast(t(errorMessageKey(error)), { type: 'error', code: error?.code });
    if (running !== session) return;

    session.status = 'error';
    updateProgress();
    resetTimer = setTimeout(() => finishRun(key), RESET_ERROR_MS);
  }
}

function cancelRun() {
  if (!running || running.cancelled) return;
  const key = running.key;
  logInfo('run cancelled', { key });
  running.cancelled = true;
  running.status = 'cancelled';
  try {
    running.controller.abort();
  } catch {
    // Nothing to abort.
  }
  updateProgress();

  // Operations that cannot observe the signal (canvas, remux) may never
  // reject; reset the row anyway so the menu cannot get stuck.
  resetTimer = setTimeout(() => finishRun(key), RESET_ERROR_MS);
}

/* --------------------------------------------------------------- positioning */

function positionMenu() {
  if (!host || !menuEl || !anchorEl) return;

  if (!anchorEl.isConnected) {
    closeMenu({ restoreFocus: false });
    return;
  }

  const anchor = anchorEl.getBoundingClientRect();
  // offsetWidth/Height ignore the open/close transform, so the panel is
  // placed where it will actually sit, not where its scale-0.98 preview is.
  const width = menuEl.offsetWidth || MENU_WIDTH;
  const height = menuEl.offsetHeight || 0;

  let left;
  let top;

  if (placement === 'left') {
    left = anchor.left - width - VIEWPORT_MARGIN;
    top = anchor.top + anchor.height / 2 - height / 2;
    if (left < VIEWPORT_MARGIN) left = anchor.right + VIEWPORT_MARGIN;
  } else if (placement === 'below') {
    left = anchor.right - width;
    top = anchor.bottom + VIEWPORT_MARGIN;
    if (top + height > window.innerHeight - VIEWPORT_MARGIN) {
      top = anchor.top - height - VIEWPORT_MARGIN;
    }
  } else {
    left = anchor.right - width;
    top = anchor.top - height - VIEWPORT_MARGIN;
    if (top < VIEWPORT_MARGIN) top = anchor.bottom + VIEWPORT_MARGIN;
  }

  const maxLeft = Math.max(VIEWPORT_MARGIN, window.innerWidth - width - VIEWPORT_MARGIN);
  const maxTop = Math.max(VIEWPORT_MARGIN, window.innerHeight - height - VIEWPORT_MARGIN);

  host.style.left = `${Math.round(clamp(left, VIEWPORT_MARGIN, maxLeft))}px`;
  host.style.top = `${Math.round(clamp(top, VIEWPORT_MARGIN, maxTop))}px`;
}

/**
 * The language list is a fixed popup: it must not change the menu's height and
 * must escape the scrollable menu body. Position it from the trigger's viewport
 * rect every time the menu or the viewport moves.
 */
function positionLanguageMenu() {
  if (!root) return;

  const trigger = root.querySelector('.select-trigger');
  const list = root.querySelector('.select-menu');
  if (!trigger || !list) return;

  const anchor = trigger.getBoundingClientRect();
  const width = Math.max(trigger.offsetWidth || 0, 180);
  const roomBelow = window.innerHeight - anchor.bottom - VIEWPORT_MARGIN;
  const roomAbove = anchor.top - VIEWPORT_MARGIN;
  const placeBelow = roomBelow >= 160 || roomBelow >= roomAbove;
  const room = placeBelow ? roomBelow : roomAbove;
  const maxHeight = Math.max(72, Math.min(264, room - 6));

  const maxLeft = Math.max(VIEWPORT_MARGIN, window.innerWidth - width - VIEWPORT_MARGIN);
  const left = clamp(anchor.left, VIEWPORT_MARGIN, maxLeft);

  list.style.width = `${Math.round(width)}px`;
  list.style.left = `${Math.round(left)}px`;
  list.style.maxHeight = `${Math.floor(maxHeight)}px`;

  if (placeBelow) {
    list.style.top = `${Math.round(anchor.bottom + 6)}px`;
    list.style.bottom = 'auto';
  } else {
    list.style.top = 'auto';
    list.style.bottom = `${Math.round(window.innerHeight - anchor.top + 6)}px`;
  }
}

function schedulePosition() {
  if (positionFrame) return;
  positionFrame = requestAnimationFrame(() => {
    positionFrame = 0;
    positionMenu();
    positionLanguageMenu();
  });
}

/* -------------------------------------------------------------------- views */

function openChooser(section, item) {
  chooser = {
    sectionId: section.id,
    itemKey: keyOf(section, item),
    title: item.label,
    options: item.choices,
  };
  view = 'chooser';
  languageMenuOpen = false;
  render();
  focusFirst({ force: true });
}

function showSettingsView() {
  view = 'settings';
  chooser = null;
  languageMenuOpen = false;
  render();
  focusNav('menu.back');
}

function showMenuView() {
  const returnKey = chooser?.itemKey;
  view = 'menu';
  chooser = null;
  languageMenuOpen = false;
  render();
  if (returnKey && findNav(returnKey)) focusNav(returnKey);
  else focusFirst({ force: true });
}

/* -------------------------------------------------------------- open / close */

function bindWindowEvents() {
  onDocPointerDown = (event) => {
    if (!host) return;
    const path = event.composedPath?.() ?? [];
    if (path.includes(host)) return;
    if (path.some((node) => node?.dataset?.ydLauncher === '1')) return;
    if (path.some((node) => node?.dataset?.ydLauncherSurface === '1')) return;
    if (path.some((node) => node?.id === 'yd-toast-host')) return;
    closeMenu();
  };

  onKeyDown = (event) => {
    if (!host) return;

    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      if (languageMenuOpen) {
        closeLanguageMenu();
        focusNav('settings.language');
      } else if (view === 'settings' || view === 'chooser') showMenuView();
      else closeMenu();
      return;
    }

    if (languageMenuOpen && handleLanguageKeys(event)) return;

    const keys = ['Tab', 'ArrowDown', 'ArrowUp', 'Home', 'End'];
    if (!keys.includes(event.key)) return;

    const navs = navList();
    if (navs.length === 0) return;

    const index = navs.indexOf(root.activeElement);
    let next;

    if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = navs.length - 1;
    else if (event.key === 'ArrowDown' || (event.key === 'Tab' && !event.shiftKey)) {
      next = index < 0 ? 0 : (index + 1) % navs.length;
    } else {
      next = index <= 0 ? navs.length - 1 : index - 1;
    }

    event.preventDefault();
    navs[next].focus();
  };

  onViewportChange = schedulePosition;

  onRootClick = (event) => {
    if (!languageMenuOpen) return;
    const path = event.composedPath?.() ?? [];
    if (path.some((node) => node?.classList?.contains('select'))) return;
    languageMenuOpen = false;
    render();
  };

  document.addEventListener('pointerdown', onDocPointerDown, true);
  root.addEventListener('keydown', onKeyDown, true);
  root.addEventListener('click', onRootClick);
  window.addEventListener('resize', onViewportChange);
  window.addEventListener('scroll', onViewportChange, true);
}

function unbindWindowEvents() {
  if (onDocPointerDown) {
    document.removeEventListener('pointerdown', onDocPointerDown, true);
    onDocPointerDown = null;
  }
  if (root && onKeyDown) {
    root.removeEventListener('keydown', onKeyDown, true);
    onKeyDown = null;
  }
  if (root && onRootClick) {
    root.removeEventListener('click', onRootClick);
    onRootClick = null;
  }
  if (onViewportChange) {
    window.removeEventListener('resize', onViewportChange);
    window.removeEventListener('scroll', onViewportChange, true);
    onViewportChange = null;
  }
  if (positionFrame) {
    cancelAnimationFrame(positionFrame);
    positionFrame = 0;
  }
}

export function isMenuOpen() {
  return Boolean(host);
}

export function openMenu(anchor, options = {}) {
  openInternal(anchor, options);
}

export function toggleMenu(anchor, options = {}) {
  if (isMenuOpen() && anchorEl === anchor) {
    closeMenu();
    return;
  }
  openInternal(anchor, options);
}

function openInternal(anchor, { placement: preferred = 'above' } = {}) {
  closeMenu({ restoreFocus: false });
  dropClosingHost();

  anchorEl = anchor || document.activeElement;
  placement = preferred;
  view = 'menu';
  chooser = null;
  languageMenuOpen = false;
  running = null;
  sections = [];
  loading = true;

  lastFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;

  host = document.createElement('div');
  host.id = MENU_ID;
  host.dataset.placement = placement;

  root = host.attachShadow({ mode: 'open' });
  const style = document.createElement('style');
  style.textContent = menuStyles;

  menuEl = document.createElement('div');
  menuEl.className = 'menu';
  menuEl.setAttribute('role', 'dialog');
  menuEl.setAttribute('aria-modal', 'false');
  menuEl.setAttribute('aria-label', t('menu.title'));
  menuEl.tabIndex = -1;

  root.append(style, menuEl);
  (document.body || document.documentElement).append(host);

  applyTheme();
  bindWindowEvents();

  unsubscribeSettings = onSettingsChange(() => {
    if (!context) return;
    configureLocale(getSettings().language);
    context.settings = getSettings();
    rebuildSections();
    render();
  });

  themeObserver = new MutationObserver(applyTheme);
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['dark', 'style'],
  });
  const app = document.querySelector('ytd-app');
  if (app) {
    themeObserver.observe(app, { attributes: true, attributeFilter: ['dark'] });
  }

  render();
  positionMenu();
  updateLauncherState();

  requestAnimationFrame(() => {
    menuEl?.classList.add('is-open');
    focusFirst({ force: true });
  });

  loadMenu().catch((error) => {
    logError(error?.code ?? ERR.SCAN, error, { stage: 'loadMenu' });
  });
}

export function closeMenu({ restoreFocus = true } = {}) {
  if (!host) return;

  loadController?.abort();
  loadController = null;
  loadToken += 1;

  if (resetTimer) {
    clearTimeout(resetTimer);
    resetTimer = 0;
  }

  unsubscribeSettings?.();
  unsubscribeSettings = null;

  themeObserver?.disconnect();
  themeObserver = null;

  unbindWindowEvents();

  const focusTarget =
    restoreFocus && lastFocus?.isConnected ? lastFocus : restoreFocus ? anchorEl : null;

  // Let the panel play its 120ms close transition; a reopen removes it at once.
  const closing = host;
  if (menuEl) {
    menuEl.classList.remove('is-open');
    menuEl.classList.add('is-closing');
  }
  dropClosingHost();
  closingHost = closing;
  closeTimer = setTimeout(() => {
    closeTimer = 0;
    closing.remove();
    if (closingHost === closing) closingHost = null;
  }, CLOSE_MS);

  host = null;
  root = null;
  menuEl = null;
  anchorEl = null;
  context = null;
  sections = [];
  loading = true;
  view = 'menu';
  chooser = null;
  languageMenuOpen = false;
  running = null;
  lastFocus = null;

  updateLauncherState();

  try {
    focusTarget?.focus?.({ preventScroll: true });
  } catch {
    // The element may have gone away with a SPA navigation.
  }
}
