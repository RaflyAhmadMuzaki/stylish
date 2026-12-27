import type { PhotoFormat, PhotoOptions } from '../types/media';

export interface PhotoProcessResult {
  blob: Blob;
  width: number;
  height: number;
  originalWidth: number;
  originalHeight: number;
  format: PhotoFormat;
  durationMs: number;
  engineUsed: 'rust-wasm' | 'canvas-fallback';
}

interface PendingJob {
  resolve: (value: PhotoProcessResult) => void;
  reject: (reason: Error) => void;
  targetFormat: PhotoFormat;
}

const MIME_MAP: Record<PhotoFormat, string> = {
  jpg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  avif: 'image/avif',
  bmp: 'image/bmp',
  tiff: 'image/tiff',
  ico: 'image/x-icon',
};

class WasmPhotoService {
  private worker: Worker | null = null;
  private pending = new Map<string, PendingJob>();

  private getWorker(): Worker {
    if (!this.worker) {
      this.worker = new Worker(new URL('../workers/photo.worker.ts', import.meta.url), {
        type: 'module',
      });
      this.worker.onmessage = (event) => {
        const msg = event.data;
        const job = this.pending.get(msg.id);
        if (!job) return;
        this.pending.delete(msg.id);

        if (msg.success && msg.data) {
          const mime = MIME_MAP[job.targetFormat] ?? 'application/octet-stream';
          job.resolve({
            blob: new Blob([msg.data], { type: mime }),
            width: msg.width,
            height: msg.height,
            originalWidth: msg.originalWidth,
            originalHeight: msg.originalHeight,
            format: job.targetFormat,
            durationMs: msg.durationMs,
            engineUsed: msg.engineUsed ?? 'rust-wasm',
          });
        } else {
          job.reject(new Error(msg.error ?? 'Gagal memproses gambar di Rust Wasm'));
        }
      };
      this.worker.onerror = (err) => {
        for (const [, job] of this.pending) {
          job.reject(new Error(err.message || 'Photo Web Worker error'));
        }
        this.pending.clear();
      };
    }
    return this.worker;
  }

  async processPhoto(file: File, options: PhotoOptions): Promise<PhotoProcessResult> {
    const buffer = await file.arrayBuffer();
    const id = crypto.randomUUID();
    const worker = this.getWorker();

    return new Promise<PhotoProcessResult>((resolve, reject) => {
      this.pending.set(id, { resolve, reject, targetFormat: options.format });
      worker.postMessage(
        {
          id,
          fileBuffer: buffer,
          fileName: file.name,
          mimeType: file.type,
          options,
        },
        [buffer]
      );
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

export const wasmPhotoService = new WasmPhotoService();
