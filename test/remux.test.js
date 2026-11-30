import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { extractionSampleCount, remuxToMp4 } from '../src/core/remux.js';

function commandExists(command) {
  try {
    execFileSync(command, ['-version'], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

const canRemux = commandExists('ffmpeg') && commandExists('ffprobe');
const skip = canRemux ? false : 'ffmpeg/ffprobe are not installed';

let fixturesPromise = null;
let fixtureDir = null;

async function fixtures() {
  if (!fixturesPromise) {
    fixturesPromise = (async () => {
      fixtureDir = mkdtempSync(join(tmpdir(), 'yd-remux-'));
      const videoPath = join(fixtureDir, 'video.mp4');
      const audioPath = join(fixtureDir, 'audio.m4a');

      execFileSync(
        'ffmpeg',
        [
          '-hide_banner', '-loglevel', 'error', '-y',
          '-f', 'lavfi', '-i', 'testsrc2=size=1280x720:rate=25', '-t', '2',
          '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p',
          '-movflags', '+frag_keyframe+empty_moov+default_base_moof', '-an',
          videoPath,
        ],
        { stdio: 'ignore' },
      );

      execFileSync(
        'ffmpeg',
        [
          '-hide_banner', '-loglevel', 'error', '-y',
          '-f', 'lavfi', '-i', 'sine=frequency=440:sample_rate=44100', '-t', '2',
          '-c:a', 'aac', '-b:a', '128k',
          '-movflags', '+frag_keyframe+empty_moov+default_base_moof', '-vn',
          audioPath,
        ],
        { stdio: 'ignore' },
      );

      return { videoBuffer: readFileSync(videoPath), audioBuffer: readFileSync(audioPath) };
    })();
  }

  return fixturesPromise;
}

after(() => {
  if (fixtureDir) rmSync(fixtureDir, { recursive: true, force: true });
});

test('extraction asks for every sample when the track count is unknown', () => {
  // mp4box treats nbSamples as the batch size it stops at. A fragmented
  // stream often reports 0 samples in its moov; passing that 0 through made
  // extraction emit nothing and the remux fail with "no audio samples".
  assert.equal(extractionSampleCount({ nb_samples: 1234 }), 1234);
  assert.equal(extractionSampleCount({ nb_samples: 0 }), Number.MAX_SAFE_INTEGER);
  assert.equal(extractionSampleCount({}), Number.MAX_SAFE_INTEGER);
  assert.equal(extractionSampleCount(null), Number.MAX_SAFE_INTEGER);
});

test('remuxToMp4 merges fragmented H.264 video and AAC audio', { skip }, async () => {
  const { videoBuffer, audioBuffer } = await fixtures();

  const blob = await remuxToMp4({ videoBuffer, audioBuffer });
  assert.equal(blob.type, 'video/mp4');

  const outputPath = join(fixtureDir, 'out.mp4');
  writeFileSync(outputPath, Buffer.from(await blob.arrayBuffer()));

  const probe = JSON.parse(
    execFileSync(
      'ffprobe',
      [
        '-v', 'error',
        '-show_entries',
        'format=duration:stream=codec_name,codec_type,width,height,sample_rate,channels',
        '-of', 'json',
        outputPath,
      ],
      { encoding: 'utf8' },
    ),
  );

  const video = probe.streams.find((stream) => stream.codec_type === 'video');
  const audio = probe.streams.find((stream) => stream.codec_type === 'audio');

  assert.equal(video?.codec_name, 'h264');
  assert.equal(video?.width, 1280);
  assert.equal(video?.height, 720);
  assert.equal(audio?.codec_name, 'aac');
  assert.equal(audio?.sample_rate, '44100');

  const duration = Number(probe.format.duration);
  assert.ok(duration > 1.8 && duration < 2.3, `unexpected duration: ${duration}`);

  // The output must actually decode, not just probe.
  execFileSync('ffmpeg', ['-v', 'error', '-i', outputPath, '-f', 'null', '-'], {
    stdio: 'ignore',
  });
});

test('remuxToMp4 rejects with YD-5101 when the audio track is missing', { skip }, async () => {
  const { videoBuffer } = await fixtures();

  await assert.rejects(
    () => remuxToMp4({ videoBuffer, audioBuffer: videoBuffer }),
    (error) => error.code === 'YD-5101',
  );
});
