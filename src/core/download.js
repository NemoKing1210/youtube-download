/**
 * Saving files and copying images to the clipboard.
 * Everything here touches browser APIs and is therefore exercised manually.
 */

import { ERR } from './constants.js';
import { debug, logInfo, makeError } from './log.js';

function revokeLater(url) {
  setTimeout(() => {
    try {
      URL.revokeObjectURL(url);
    } catch {
      // The page may already be gone.
    }
  }, 60000);
}

/** Save a Blob through an anchor download, with GM_download as a fallback. */
export function saveBlob(blob, filename) {
  logInfo('saving file', { name: filename, bytes: blob?.size ?? 0 });

  try {
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    anchor.rel = 'noopener';
    anchor.style.display = 'none';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    revokeLater(url);
    logInfo('file saved', { name: filename, via: 'anchor' });
    return;
  } catch (error) {
    debug('anchor download failed', error);
  }

  if (typeof GM_download === 'function') {
    try {
      const url = URL.createObjectURL(blob);
      GM_download({ url, name: filename, saveAs: false });
      revokeLater(url);
      logInfo('file saved', { name: filename, via: 'GM_download' });
      return;
    } catch (error) {
      throw makeError(ERR.SAVE, error);
    }
  }

  throw makeError(ERR.SAVE);
}

export function saveArrayBuffer(buffer, mime, filename) {
  saveBlob(new Blob([buffer], { type: mime }), filename);
}

/** Copy plain text (the diagnostic log) to the clipboard. */
export async function copyText(text) {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return;
    } catch (error) {
      debug('async text clipboard failed', error);
    }
  }

  if (typeof GM_setClipboard === 'function') {
    try {
      GM_setClipboard(text, 'text');
      return;
    } catch (error) {
      debug('GM_setClipboard text failed', error);
    }
  }

  throw makeError(ERR.CLIPBOARD, new Error('text clipboard unavailable'));
}

async function ensurePng(blob) {
  if (blob.type === 'image/png') return blob;

  const bitmap = await createImageBitmap(blob);
  try {
    const canvas = document.createElement('canvas');
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const context = canvas.getContext('2d');
    context.drawImage(bitmap, 0, 0);

    return await new Promise((resolve, reject) => {
      canvas.toBlob((png) => {
        if (png) resolve(png);
        else reject(makeError(ERR.CLIPBOARD, new Error('toBlob returned null')));
      }, 'image/png');
    });
  } finally {
    bitmap.close?.();
  }
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

/**
 * Copy an image to the clipboard. Chromium only accepts PNG through the
 * async clipboard API; older managers get an HTML image through GM_setClipboard.
 */
export async function copyImageBlob(blob) {
  let png;
  try {
    png = await ensurePng(blob);
  } catch (error) {
    throw makeError(ERR.CLIPBOARD, error);
  }

  if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': png })]);
      return;
    } catch (error) {
      debug('async clipboard failed, trying GM_setClipboard', error);
    }
  }

  if (typeof GM_setClipboard === 'function') {
    try {
      const dataUrl = await blobToDataUrl(png);
      GM_setClipboard(`<img src="${dataUrl}" alt="">`, 'html');
      return;
    } catch (error) {
      debug('GM_setClipboard failed', error);
    }
  }

  throw makeError(ERR.CLIPBOARD);
}
