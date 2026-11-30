/**
 * "Thumbnail" menu group. Prefers the largest thumbnail from the player
 * response and falls back to the well-known i.ytimg.com names.
 */

import { ERR } from '../core/constants.js';
import { logInfo, makeError, urlInfo } from '../core/log.js';
import { fetchArrayBuffer } from '../core/http.js';
import { copyImageBlob, saveArrayBuffer } from '../core/download.js';
import { t } from '../i18n/index.js';
import { buildFileName } from '../utils/format.js';
import { pickThumbnail, thumbnailCandidates } from '../utils/formats.js';

/** Ordered URLs to try, plus the size when the player response knows it. */
export function thumbnailUrlsFor(ctx) {
  const best = pickThumbnail(ctx?.response?.videoDetails?.thumbnail?.thumbnails);
  const urls = [];

  if (best?.url) urls.push(best.url);
  for (const url of thumbnailCandidates(ctx?.videoId)) {
    if (!urls.includes(url)) urls.push(url);
  }

  return {
    urls,
    size: best && best.width > 0 ? { width: best.width, height: best.height } : null,
  };
}

export default {
  id: 'thumbnail',
  titleKey: 'section.thumbnail',

  buildItems(ctx) {
    const { urls, size } = thumbnailUrlsFor(ctx);
    const disabled = urls.length === 0;
    const disabledReason = disabled ? t('thumbnail.none') : undefined;
    const hint = size ? `${size.width}×${size.height}` : undefined;

    const tag = size
      ? t('thumbnail.tag', { width: size.width, height: size.height })
      : t('thumbnail.save');

    const fetchThumbnail = async (api) => {
      if (urls.length === 0) throw makeError(ERR.FORMATS);

      let lastError = null;
      for (const url of urls) {
        try {
          api?.onProgress?.(0.05, 'status.downloading');
          const buffer = await fetchArrayBuffer(url, {
            signal: api?.signal,
            onProgress: (ratio) =>
              api?.onProgress?.(0.05 + ratio * 0.9, 'status.downloading'),
          });
          logInfo('thumbnail fetched', {
            url: urlInfo(url),
            bytes: buffer.byteLength,
            size: hint ?? null,
          });
          return buffer;
        } catch (error) {
          lastError = error;
        }
      }

      throw makeError(ERR.NETWORK, lastError);
    };

    return [
      {
        id: 'thumbnail.save',
        kind: 'download',
        icon: 'image',
        label: t('thumbnail.save'),
        hint,
        toastKey: 'toast.thumbSaved',
        disabled,
        disabledReason,

        async run(api) {
          const buffer = await fetchThumbnail(api);
          const name = buildFileName(
            ctx.settings?.fileNameTemplate,
            { title: ctx.title, quality: tag },
            'jpg',
          );
          saveArrayBuffer(buffer, 'image/jpeg', name);
          api?.onProgress?.(1, 'status.done');
        },

        secondary: {
          id: 'thumbnail.copy',
          kind: 'copy',
          icon: 'copy',
          label: t('thumbnail.copyHint'),
          toastKey: 'toast.thumbCopied',
          disabled,
          disabledReason,

          async run(api) {
            const buffer = await fetchThumbnail(api);
            // The clipboard API only accepts PNG reliably; the converter
            // handles the JPEG the thumbnail service returns.
            await copyImageBlob(new Blob([buffer], { type: 'image/jpeg' }));
            api?.onProgress?.(1, 'status.done');
          },
        },
      },
    ];
  },
};
