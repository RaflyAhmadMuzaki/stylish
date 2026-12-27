import type { AudioOptions, VideoOptions } from '../types/media';

export interface FfmpegProcessResult {
  blob: Blob;
  outputFormat: string;
  durationMs: number;
}

interface PendingFfmpegJob {
  resolve: (value: FfmpegProcessResult) => void;
  reject: (reason: Error) => void;
  onProgress?: (progress: number) => void;
  outputFormat: string;
}

const MIME_TYPES: Record<string, string> = {
  mp4: 'video/mp4',
  mkv: 'video/x-matroska',
  mov: 'video/quicktime',
  webm: 'video/webm',
  avi: 'video/x-msvideo',
  flv: 'video/x-flv',
  wmv: 'video/x-ms-wmv',
  m4v: 'video/x-m4v',
  gif: 'image/gif',
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
  flac: 'audio/flac',
  aac: 'audio/aac',
  ogg: 'audio/ogg',
  m4a: 'audio/mp4',
  opus: 'audio/opus',
  wma: 'audio/x-ms-wma',
};

class FfmpegService {
  private worker: Worker | null = null;
  private pending = new Map<string, PendingFfmpegJob>();
  private queue: Promise<void> = Promise.resolve();

  private getWorker(): Worker {
    if (!this.worker) {
      this.worker = new Worker(new URL('../workers/ffmpeg.worker.ts', import.meta.url), {
        type: 'module',
      });
      this.worker.onmessage = (event) => {
        const msg = event.data;
        const job = this.pending.get(msg.id);
        if (!job) return;

        if (msg.type === 'progress') {
          job.onProgress?.(msg.progress);
          return;
        }

        if (msg.type === 'result') {
          this.pending.delete(msg.id);
          if (msg.success && msg.data) {
            const mime = MIME_TYPES[job.outputFormat] ?? 'application/octet-stream';
            job.resolve({
              blob: new Blob([msg.data], { type: mime }),
              outputFormat: msg.outputFormat ?? job.outputFormat,
              durationMs: msg.durationMs ?? 0,
            });
          } else {
            job.reject(new Error(msg.error ?? 'FFmpeg.wasm gagal memproses file'));
          }
        }
      };
      this.worker.onerror = (err) => {
        for (const [, job] of this.pending) {
          job.reject(new Error(err.message || 'FFmpeg Web Worker error'));
        }
        this.pending.clear();
      };
    }
    return this.worker;
  }

  private enqueue<T>(task: () => Promise<T>): Promise<T> {
    const next = this.queue.then(task, task);
    this.queue = next.then(
      () => undefined,
      () => undefined
    );
    return next;
  }

  processVideo(
    file: File,
    options: VideoOptions,
    onProgress?: (progress: number) => void
  ): Promise<FfmpegProcessResult> {
    return this.enqueue(async () => {
      const buffer = await file.arrayBuffer();
      const id = crypto.randomUUID();
      const outputFormat =
        options.mode === 'extract-audio' ? options.extractAudioFormat : options.format;
      const worker = this.getWorker();

      return new Promise<FfmpegProcessResult>((resolve, reject) => {
        this.pending.set(id, { resolve, reject, onProgress, outputFormat });
        worker.postMessage(
          {
            id,
            kind: 'video',
            fileBuffer: buffer,
            fileName: file.name,
            videoOptions: options,
          },
          [buffer]
        );
      });
    });
  }

  processAudio(
    file: File,
    options: AudioOptions,
    onProgress?: (progress: number) => void
  ): Promise<FfmpegProcessResult> {
    return this.enqueue(async () => {
      const buffer = await file.arrayBuffer();
      const id = crypto.randomUUID();
      const worker = this.getWorker();

      return new Promise<FfmpegProcessResult>((resolve, reject) => {
        this.pending.set(id, { resolve, reject, onProgress, outputFormat: options.format });
        worker.postMessage(
          {
            id,
            kind: 'audio',
            fileBuffer: buffer,
            fileName: file.name,
            audioOptions: options,
          },
          [buffer]
        );
      });
    });
  }

  dispose(): void {
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
    this.pending.clear();
  }
}

export const ffmpegService = new FfmpegService();
