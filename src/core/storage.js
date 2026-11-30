/**
 * JSON storage on top of localStorage. Corrupt or unavailable storage
 * degrades to the supplied fallback instead of breaking the script.
 */

import { ERR } from './constants.js';
import { logError } from './log.js';

export function get(key, fallback = null) {
  try {
    const raw = localStorage.getItem(key);
    return raw == null ? fallback : JSON.parse(raw);
  } catch (error) {
    logError(ERR.STORAGE, error, { key });
    return fallback;
  }
}

export function set(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    logError(ERR.STORAGE, error, { key });
    return false;
  }
}

export function remove(key) {
  try {
    localStorage.removeItem(key);
  } catch (error) {
    logError(ERR.STORAGE, error, { key });
  }
}

export const storage = { get, set, remove };
