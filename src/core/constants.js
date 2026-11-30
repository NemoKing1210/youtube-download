/**
 * Shared constants: error codes, storage keys, YouTube selectors, limits.
 * All DOM selectors live here so a YouTube markup change is a one-file fix.
 */

export const VERSION = '1.8.6';
export const MAX_HEIGHT = 720;

export const STORAGE_KEY = 'yd_settings_v1';
export const DEBUG_KEY = 'yd_debug';

export const ERR = Object.freeze({
  BUS: 'YD-1001',
  STORAGE: 'YD-1002',
  SETTINGS: 'YD-1003',
  SCAN: 'YD-1101',
  PLAYER: 'YD-2001',
  RESPONSE: 'YD-2002',
  FORMATS: 'YD-2101',
  CIPHER: 'YD-2102',
  HTTP: 'YD-3001',
  NETWORK: 'YD-3002',
  SAVE: 'YD-3003',
  DENIED: 'YD-3004',
  TRACK: 'YD-3005',
  CAPTURE: 'YD-4101',
  CLIPBOARD: 'YD-4102',
  MUX: 'YD-5101',
  MUX_UNSUPPORTED: 'YD-5102',
});

export const SEL = Object.freeze({
  moviePlayer: '#movie_player',
  shortsPlayer: '#shorts-player',
  html5Player: '.html5-video-player',
  videoInPlayer: '#movie_player video, #shorts-player video',
  videoAny: 'video',
  watchRightControls: '.ytp-right-controls',
  shortsActiveReel: 'ytd-reel-video-renderer[is-active]',
  shortsActions: '#actions, .action-buttons, reel-action-bar-view-model',
  shortsContainer: '#shorts-container, ytd-shorts',
});

export const MENU_ID = 'yd-menu-host';
export const LAUNCHER_CLASS = 'yd-launcher';
export const LAUNCHER_HOST_CLASS = 'yd-launcher-host';
export const SHORTS_LAUNCHER_ID = 'yd-shorts-launcher';

/**
 * Classes of YouTube's standalone tonal icon button (the 40 px circle used by
 * Share and Download in the watch action bar). Used as a fallback when no live
 * native button can be sampled for the current layout variant.
 */
export const NATIVE_ACTION_BUTTON_CLASSES = Object.freeze([
  'ytSpecButtonShapeNextHost',
  'ytSpecButtonShapeNextTonal',
  'ytSpecButtonShapeNextMono',
  'ytSpecButtonShapeNextSizeM',
  'ytSpecButtonShapeNextIconButton',
  'ytSpecButtonShapeNextEnableBackdropFilterExperiment',
  'ytSpecButtonShapeNextMainstageIconSize',
  'ytSpecButtonShapeNextMainstagePadding',
]);
