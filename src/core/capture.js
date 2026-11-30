/**
 * Capture the currently displayed video frame into an image Blob.
 *
 * YouTube feeds the player through a same-origin `blob:` URL, so the canvas
 * is not tainted. A SecurityError (or a null blob) is surfaced as YD-4101
 * rather than a silently empty download.
 */

import { ERR } from './constants.js';
import { logInfo, makeError } from './log.js';

export async function captureFrame(video, { format = 'png', quality = 0.92 } = {}) {
  if (!video) {
    throw makeError(ERR.CAPTURE, new Error('no video element'));
  }

  const width = Number(video.videoWidth) || 0;
  const height = Number(video.videoHeight) || 0;
  if (width <= 0 || height <= 0) {
    throw makeError(ERR.CAPTURE, new Error('video has no dimensions yet'));
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext('2d');
  if (!context) {
    throw makeError(ERR.CAPTURE, new Error('2d context unavailable'));
  }

  try {
    context.drawImage(video, 0, 0, width, height);
  } catch (error) {
    throw makeError(ERR.CAPTURE, error);
  }

  const mime = format === 'jpeg' ? 'image/jpeg' : 'image/png';

  return new Promise((resolve, reject) => {
    try {
      canvas.toBlob(
        (blob) => {
          if (blob) {
            logInfo('frame captured', { width, height, mime, bytes: blob.size });
            resolve(blob);
            return;
          }
          reject(makeError(ERR.CAPTURE, new Error('empty image blob')));
        },
        mime,
        format === 'jpeg' ? quality : undefined,
      );
    } catch (error) {
      reject(makeError(ERR.CAPTURE, error));
    }
  });
}
