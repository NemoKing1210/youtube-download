/**
 * Settings: one schema supplies defaults and normalization; storage holds
 * the normalized object. Unknown keys are dropped on load, save and reset.
 */

import { STORAGE_KEY } from './constants.js';
import { storage } from './storage.js';
import { SUPPORTED_LOCALES } from '../i18n/languages.js';

export const DEFAULT_SETTINGS = Object.freeze({
  language: 'auto',
  imageFormat: 'png',
  jpegQuality: 0.92,
  fileNameTemplate: '{title} [{quality}]',
});

const LANGUAGES = new Set(['auto', ...SUPPORTED_LOCALES]);
const IMAGE_FORMATS = new Set(['png', 'jpeg']);

/** Pure: always returns a complete, valid settings object. */
export function normalizeSettings(raw) {
  const source = raw && typeof raw === 'object' ? raw : {};

  const language = LANGUAGES.has(source.language)
    ? source.language
    : DEFAULT_SETTINGS.language;

  const imageFormat = IMAGE_FORMATS.has(source.imageFormat)
    ? source.imageFormat
    : DEFAULT_SETTINGS.imageFormat;

  const quality = Number(source.jpegQuality);
  const jpegQuality = Number.isFinite(quality)
    ? Math.min(1, Math.max(0.5, quality))
    : DEFAULT_SETTINGS.jpegQuality;

  const template =
    typeof source.fileNameTemplate === 'string' ? source.fileNameTemplate.trim() : '';
  const fileNameTemplate = template
    ? template.slice(0, 120)
    : DEFAULT_SETTINGS.fileNameTemplate;

  return { language, imageFormat, jpegQuality, fileNameTemplate };
}

let settings = { ...DEFAULT_SETTINGS };
const listeners = new Set();

export function getSettings() {
  return settings;
}

export function loadSettings() {
  settings = normalizeSettings(storage.get(STORAGE_KEY, null));
  return settings;
}

export function updateSettings(patch) {
  settings = normalizeSettings({ ...settings, ...patch });
  storage.set(STORAGE_KEY, settings);

  for (const listener of [...listeners]) {
    try {
      listener(settings);
    } catch {
      // A broken UI subscriber must not block the write.
    }
  }

  return settings;
}

export function resetSettings() {
  return updateSettings({ ...DEFAULT_SETTINGS });
}

export function onSettingsChange(handler) {
  listeners.add(handler);
  return () => listeners.delete(handler);
}
