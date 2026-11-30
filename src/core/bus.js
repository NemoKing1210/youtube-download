/**
 * Tiny event bus. A throwing listener never blocks the rest or the caller.
 */

import { ERR } from './constants.js';
import { logError } from './log.js';

const listeners = new Map();

export function on(event, handler) {
  if (!listeners.has(event)) listeners.set(event, new Set());
  listeners.get(event).add(handler);
  return () => off(event, handler);
}

export function off(event, handler) {
  listeners.get(event)?.delete(handler);
}

export function emit(event, payload) {
  const handlers = listeners.get(event);
  if (!handlers) return;

  for (const handler of [...handlers]) {
    try {
      handler(payload);
    } catch (error) {
      logError(ERR.BUS, error, { event });
    }
  }
}

export const bus = { on, off, emit };
