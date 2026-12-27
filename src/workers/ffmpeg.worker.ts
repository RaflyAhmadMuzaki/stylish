import { FFmpeg } from '@ffmpeg/ffmpeg';
import { toBlobURL } from '@ffmpeg/util';
import type { AudioOptions, VideoOptions } from '../types/media';

interface FfmpegWorkerRequest {
  id: string;
  kind: 'video' | 'audio';
  fileBuffer: ArrayBuffer;
  fileName: string;
  videoOptions?: VideoOptions;
  audioOptions?: AudioOptions;
}

interface FfmpegProgressMessage {
  type: 'progress';
  id: string;
  progress: number;
}

interface FfmpegResultMessage {
  type: 'result';
  id: string;
  success: boolean;
  data?: ArrayBuffer;
  outputFormat?: string;
  durationMs?: number;
  error?: string;
}

const CORE_BASE_URL = 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/esm';

let ffmpegInstance: FFmpeg | null = null;
let loadPromise: Promise<FFmpeg> | null = null;
let currentJobId: string | null = null;

async function getFFmpeg(): Promise<FFmpeg> {
  if (ffmpegInstance && ffmpegInstance.loaded) {
    return ffmpegInstance;
  }
  if (!loadPromise) {
    loadPromise = (async () => {
      const ffmpeg = new FFmpeg();
      ffmpeg.on('progress', ({ progress }) => {
        if (currentJobId) {
          const msg: FfmpegProgressMessage = {
            type: 'progress',
            id: currentJobId,
            progress: Math.max(0, Math.min(99, Math.round(progress * 100))),
          };
          self.postMessage(msg);
        }
      });

      const coreURL = await toBlobURL(`${CORE_BASE_URL}/ffmpeg-core.js`, 'text/javascript');
      const wasmURL = await toBlobURL(`${CORE_BASE_URL}/ffmpeg-core.wasm`, 'application/wasm');
      await ffmpeg.load({ coreURL, wasmURL });
      ffmpegInstance = ffmpeg;
      return ffmpeg;
    })();
  }
  return loadPromise;
}

function getExtension(name: string): string {
  const idx = name.lastIndexOf('.');
  return idx === -1 ? 'bin' : name.slice(idx + 1).toLowerCase();
}

function buildVideoArgs(
  inputPath: string,
  outputPath: string,
  opts: VideoOptions
): string[] {
  if (opts.mode === 'extract-audio') {
    const args = ['-i', inputPath, '-vn'];
    switch (opts.extractAudioFormat) {
      case 'mp3':
        args.push('-c:a', 'libmp3lame', '-b:a', '192k');
        break;
      case 'wav':
        args.push('-c:a', 'pcm_s16le');
        break;
      case 'aac':
      case 'm4a':
        args.push('-c:a', 'aac', '-b:a', '192k');
        break;
      case 'flac':
        args.push('-c:a', 'flac');
        break;
      case 'ogg':
        args.push('-c:a', 'libvorbis', '-q:a', '5');
        break;
    }
    args.push('-y', outputPath);
    return args;
  }

  const args = ['-i', inputPath];
  const filters: string[] = [];

  if (opts.resolution !== 'original') {
    const heightMap: Record<string, number> = {
      '1080p': 1080,
      '720p': 720,
      '480p': 480,
    };
    const h = heightMap[opts.resolution];
    if (h) {
      filters.push(`scale=-2:${h}`);
    }
  }

  if (opts.fps !== 'original') {
    filters.push(`fps=${opts.fps}`);
  }

  if (opts.format === 'gif') {
    if (filters.length === 0) filters.push('fps=15,scale=480:-1:flags=lanczos');
    args.push('-vf', filters.join(','), '-loop', '0', '-y', outputPath);
    return args;
  }

  if (filters.length > 0) {
    args.push('-vf', filters.join(','));
  }

  switch (opts.format) {
    case 'webm':
      args.push('-c:v', 'libvpx', '-crf', String(opts.crf), '-b:v', '0', '-c:a', 'libvorbis');
      break;
    case 'wmv':
      args.push('-c:v', 'wmv2', '-q:v', '4', '-c:a', 'wmav2');
      break;
    case 'flv':
      args.push('-c:v', 'flv1', '-q:v', '4', '-c:a', 'libmp3lame');
      break;
    case 'avi':
      args.push('-c:v', 'mpeg4', '-q:v', '4', '-c:a', 'libmp3lame');
      break;
    default:
      args.push(
        '-c:v',
        'libx264',
        '-crf',
        String(opts.crf),
        '-preset',
        'veryfast',
        '-pix_fmt',
        'yuv420p',
        '-c:a',
        'aac',
        '-b:a',
        '128k'
      );
      break;
  }

  args.push('-y', outputPath);
  return args;
}

function buildAudioArgs(
  inputPath: string,
  outputPath: string,
  opts: AudioOptions
): string[] {
  const args = ['-i', inputPath, '-ar', String(opts.sampleRate)];

  switch (opts.format) {
    case 'mp3':
      args.push('-c:a', 'libmp3lame', '-b:a', opts.bitrate);
      break;
    case 'wav':
      args.push('-c:a', 'pcm_s16le');
      break;
    case 'flac':
      args.push('-c:a', 'flac');
      break;
    case 'aac':
    case 'm4a':
      args.push('-c:a', 'aac', '-b:a', opts.bitrate);
      break;
    case 'ogg':
      args.push('-c:a', 'libvorbis', '-b:a', opts.bitrate);
      break;
    case 'opus':
      args.push('-c:a', 'libopus', '-b:a', opts.bitrate);
      break;
    case 'wma':
      args.push('-c:a', 'wmav2', '-b:a', opts.bitrate);
      break;
  }

  args.push('-y', outputPath);
  return args;
}

self.onmessage = async (event: MessageEvent<FfmpegWorkerRequest>) => {
  const { id, kind, fileBuffer, fileName, videoOptions, audioOptions } = event.data;
  const start = performance.now();
  currentJobId = id;

  const inExt = getExtension(fileName);
  const targetExt =
    kind === 'video'
      ? videoOptions?.mode === 'extract-audio'
        ? videoOptions.extractAudioFormat
        : videoOptions?.format ?? 'mp4'
      : audioOptions?.format ?? 'mp3';

  const inputPath = `input_${id}.${inExt}`;
  const outputPath = `output_${id}.${targetExt}`;

  try {
    const ffmpeg = await getFFmpeg();
    await ffmpeg.writeFile(inputPath, new Uint8Array(fileBuffer));

    const args =
      kind === 'video' && videoOptions
        ? buildVideoArgs(inputPath, outputPath, videoOptions)
        : buildAudioArgs(inputPath, outputPath, audioOptions!);

    const exitCode = await ffmpeg.exec(args);
    if (exitCode !== 0) {
      throw new Error(`FFmpeg keluar dengan kode ${exitCode}`);
    }

    const outData = await ffmpeg.readFile(outputPath);
    const bytes = outData instanceof Uint8Array ? outData : new TextEncoder().encode(outData);
    const outBuffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;

    await ffmpeg.deleteFile(inputPath).catch(() => {});
    await ffmpeg.deleteFile(outputPath).catch(() => {});

    const durationMs = performance.now() - start;
    const msg: FfmpegResultMessage = {
      type: 'result',
      id,
      success: true,
      data: outBuffer,
      outputFormat: targetExt,
      durationMs,
    };
    currentJobId = null;
    self.postMessage(msg, { transfer: [outBuffer] });
  } catch (err) {
    currentJobId = null;
    const msg: FfmpegResultMessage = {
      type: 'result',
      id,
      success: false,
      error: err instanceof Error ? err.message : String(err),
    };
    self.postMessage(msg);
  }
};
