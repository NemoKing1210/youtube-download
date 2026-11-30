/**
 * Remux separate DASH tracks into one MP4 without re-encoding.
 *
 * YouTube serves H.264 video and AAC audio as two fragmented MP4 streams.
 * mp4box.js demuxes each stream into samples; a new file is then built from
 * those samples with copies of the original codec configuration boxes.
 *
 * Only avc1 + mp4a is supported (YD-5102 otherwise): other codecs would need
 * different sample entries and are better left to the direct download path.
 */

import { createFile } from 'mp4box';

import { ERR } from './constants.js';
import { debug, logInfo, makeError } from './log.js';

function toArrayBuffer(data) {
  if (data instanceof ArrayBuffer) return data;
  if (ArrayBuffer.isView(data)) {
    return data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength);
  }
  throw makeError(ERR.MUX, new Error('unsupported buffer type'));
}

function report(onProgress, value) {
  try {
    onProgress?.(Math.min(1, Math.max(0, value)));
  } catch (error) {
    debug('progress callback failed', error);
  }
}

/**
 * How many samples to extract in one batch. mp4box stops extraction after
 * this count, so an unknown count (0 for many fragmented streams) must not
 * be passed through: it would extract nothing at all.
 */
export function extractionSampleCount(track) {
  const count = Number(track?.nb_samples) || 0;
  return count > 0 ? count : Number.MAX_SAFE_INTEGER;
}

function parseTrack(data, kind) {
  return new Promise((resolve, reject) => {
    const file = createFile();
    let track = null;
    let settled = false;
    const samples = [];

    const fail = (error) => {
      if (settled) return;
      settled = true;
      reject(error?.code ? error : makeError(ERR.MUX, error));
    };

    const finish = () => {
      if (settled) return;
      if (!track) {
        fail(new Error(`no ${kind} track`));
        return;
      }
      if (samples.length === 0) {
        fail(new Error(`no ${kind} samples`));
        return;
      }

      settled = true;
      let entry = null;
      try {
        entry = file.getTrackById(track.id)?.mdia?.minf?.stbl?.stsd?.entries?.[0] ?? null;
      } catch (error) {
        debug('sample entry lookup failed', error);
      }
      resolve({ info: track, entry, samples });
    };

    file.onError = (error) => fail(error);
    file.onReady = (info) => {
      track = kind === 'video' ? info.videoTracks?.[0] : info.audioTracks?.[0];
      if (!track) {
        fail(new Error(`no ${kind} track`));
        return;
      }
      file.setExtractionOptions(track.id, null, {
        nbSamples: extractionSampleCount(track),
      });
      file.start();
    };
    file.onSamples = (id, user, batch) => {
      for (const sample of batch) samples.push(sample);
      if (track?.nb_samples && samples.length >= track.nb_samples) finish();
    };

    let buffer;
    try {
      buffer = toArrayBuffer(data);
      buffer.fileStart = 0;
      file.appendBuffer(buffer);
      file.flush();
    } catch (error) {
      fail(error);
      return;
    }

    // Extraction is synchronous during append/flush; finish on the next task
    // in case the stream did not expose an exact sample count.
    setTimeout(finish, 0);
  });
}

function copyEntryBoxes(sourceEntry, targetEntry) {
  const boxes = Array.isArray(sourceEntry?.boxes) ? sourceEntry.boxes : [];
  if (boxes.length === 0 || !targetEntry) {
    throw makeError(ERR.MUX, new Error('missing codec configuration'));
  }
  for (const box of boxes) targetEntry.addBox(box);
}

function sampleOptions(sample) {
  return {
    duration: sample.duration || 1,
    cts: sample.cts || 0,
    dts: sample.dts || 0,
    is_sync: Boolean(sample.is_sync),
  };
}

/** Top-level box types of an MP4, read from the 8-byte box headers. */
function topLevelTypes(buffer) {
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);
  const types = new Set();
  let offset = 0;

  while (offset + 8 <= bytes.byteLength) {
    let size = view.getUint32(offset);
    const type = String.fromCharCode(
      bytes[offset + 4],
      bytes[offset + 5],
      bytes[offset + 6],
      bytes[offset + 7],
    );

    if (size === 1) {
      if (offset + 16 > bytes.byteLength) break;
      size = Number(view.getBigUint64(offset + 8));
    } else if (size === 0) {
      types.add(type);
      break;
    }

    types.add(type);
    if (!Number.isFinite(size) || size < 8) break;
    offset += size;
  }

  return types;
}

const MIN_MP4_BYTES = 1024;

/**
 * @param {{ videoBuffer: ArrayBuffer|Uint8Array, audioBuffer: ArrayBuffer|Uint8Array, onProgress?: (value:number)=>void }} input
 * @returns {Promise<Blob>} a playable MP4
 */
export async function remuxToMp4({ videoBuffer, audioBuffer, onProgress } = {}) {
  if (!videoBuffer || !audioBuffer) {
    throw makeError(ERR.MUX, new Error('missing video or audio buffer'));
  }

  report(onProgress, 0.02);
  const video = await parseTrack(videoBuffer, 'video');
  report(onProgress, 0.2);
  const audio = await parseTrack(audioBuffer, 'audio');
  report(onProgress, 0.35);

  logInfo('remux tracks parsed', {
    video: {
      codec: video.info.codec ?? null,
      samples: video.samples.length,
      width: video.info.track_width ?? video.info.video?.width ?? null,
      height: video.info.track_height ?? video.info.video?.height ?? null,
    },
    audio: {
      codec: audio.info.codec ?? null,
      samples: audio.samples.length,
      samplerate: audio.entry?.samplerate ?? null,
      channels: audio.entry?.channel_count ?? null,
    },
    videoBytes: videoBuffer.byteLength ?? videoBuffer.length ?? 0,
    audioBytes: audioBuffer.byteLength ?? audioBuffer.length ?? 0,
  });

  if (!/^avc1/i.test(String(video.info.codec || ''))) {
    throw makeError(
      ERR.MUX_UNSUPPORTED,
      new Error(`unsupported video codec: ${video.info.codec}`),
    );
  }
  if (!/^mp4a/i.test(String(audio.info.codec || ''))) {
    throw makeError(
      ERR.MUX_UNSUPPORTED,
      new Error(`unsupported audio codec: ${audio.info.codec}`),
    );
  }

  const output = createFile();

  const videoId = output.addTrack({
    type: 'avc1',
    width: video.info.track_width || video.info.video?.width || 0,
    height: video.info.track_height || video.info.video?.height || 0,
    timescale: video.info.timescale,
  });
  copyEntryBoxes(
    video.entry,
    output.getTrackById(videoId).mdia.minf.stbl.stsd.entries[0],
  );

  const audioId = output.addTrack({
    type: 'mp4a',
    hdlr: 'soun',
    name: 'SoundHandler',
    timescale: audio.info.timescale,
    channel_count: audio.entry?.channel_count || 2,
    samplerate: audio.entry?.samplerate || 44100 << 16,
    samplesize: audio.entry?.samplesize || 16,
  });
  copyEntryBoxes(
    audio.entry,
    output.getTrackById(audioId).mdia.minf.stbl.stsd.entries[0],
  );

  const total = video.samples.length + audio.samples.length;
  let done = 0;

  for (const sample of video.samples) {
    output.addSample(videoId, sample.data, sampleOptions(sample));
    done += 1;
    if (done % 50 === 0) report(onProgress, 0.35 + (done / total) * 0.55);
  }

  for (const sample of audio.samples) {
    output.addSample(audioId, sample.data, sampleOptions(sample));
    done += 1;
  }

  report(onProgress, 0.92);
  output.flush();

  const stream = output.getBuffer();
  const buffer = stream?.buffer;
  if (!(buffer instanceof ArrayBuffer) || buffer.byteLength < MIN_MP4_BYTES) {
    throw makeError(ERR.MUX, new Error('empty output'));
  }

  // A header-only file (ftyp without moov/mdat) is a failed mux, not a
  // video: saving it would leave the user with a file of a few bytes.
  const boxes = topLevelTypes(buffer);
  if (!boxes.has('moov') || !boxes.has('mdat')) {
    throw makeError(ERR.MUX, new Error('incomplete output'));
  }

  logInfo('remux output ready', {
    bytes: buffer.byteLength,
    boxes: [...boxes],
  });

  report(onProgress, 1);
  return new Blob([buffer], { type: 'video/mp4' });
}
