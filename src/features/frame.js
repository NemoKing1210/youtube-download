/**
 * "Current frame" menu group: save the paused frame and copy it as PNG.
 */

import { ERR } from '../core/constants.js';
import { makeError } from '../core/log.js';
import { captureFrame } from '../core/capture.js';
import { copyImageBlob, saveBlob } from '../core/download.js';
import { t } from '../i18n/index.js';
import { buildFileName, formatClock, formatFileTime } from '../utils/format.js';

const DEFAULT_TEMPLATE = '{title} [{quality}]';

export function buildFrameName({ title, template, currentTime, format }) {
  const stamp = formatFileTime(currentTime);
  const quality = t('frame.tag', { time: stamp });
  const ext = format === 'jpeg' ? 'jpg' : 'png';
  return buildFileName(template || DEFAULT_TEMPLATE, { title, quality }, ext);
}

export default {
  id: 'frame',
  titleKey: 'section.frame',

  buildItems(ctx) {
    const video = ctx?.video ?? null;
    const disabled = !video;
    const disabledReason = disabled ? t('error.noVideo') : undefined;
    const format = ctx?.settings?.imageFormat === 'jpeg' ? 'jpeg' : 'png';
    const quality = ctx?.settings?.jpegQuality ?? 0.92;
    const time = formatClock(video?.currentTime ?? 0);

    const capture = async (api, imageFormat) => {
      if (!video) throw makeError(ERR.CAPTURE, new Error('no video element'));

      api?.onProgress?.(0.1, 'status.preparing');
      const blob = await captureFrame(video, { format: imageFormat, quality });
      api?.onProgress?.(0.85, 'status.saving');
      return blob;
    };

    return [
      {
        id: 'frame.save',
        kind: 'download',
        icon: 'image',
        label: t('frame.save'),
        hint: t('frame.hint', { time }),
        toastKey: 'toast.frameSaved',
        disabled,
        disabledReason,

        async run(api) {
          const blob = await capture(api, format);
          const name = buildFrameName({
            title: ctx.title,
            template: ctx.settings?.fileNameTemplate,
            currentTime: video?.currentTime ?? 0,
            format,
          });
          saveBlob(blob, name);
          api?.onProgress?.(1, 'status.done');
        },

        secondary: {
          id: 'frame.copy',
          kind: 'copy',
          icon: 'copy',
          label: t('frame.copyHint'),
          toastKey: 'toast.frameCopied',
          disabled,
          disabledReason,

          async run(api) {
            // The clipboard API only accepts PNG reliably.
            const blob = await capture(api, 'png');
            await copyImageBlob(blob);
            api?.onProgress?.(1, 'status.done');
          },
        },
      },
    ];
  },
};
