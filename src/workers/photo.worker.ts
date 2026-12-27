import init, {
  init_panic_hook,
  process_image,
  process_raw_rgba,
} from '../wasm-pkg/wasm_compressor.js';
import type { PhotoOptions } from '../types/media';

interface PhotoWorkerRequest {
  id: string;
  fileBuffer: ArrayBuffer;
  fileName: string;
  mimeType: string;
  options: PhotoOptions;
}

interface PhotoWorkerResponse {
  id: string;
  success: boolean;
  data?: ArrayBuffer;
  width?: number;
  height?: number;
  originalWidth?: number;
  originalHeight?: number;
  format?: string;
  durationMs?: number;
  engineUsed?: 'rust-wasm' | 'canvas-fallback';
  error?: string;
}

let wasmReady: Promise<void> | null = null;

function ensureWasmInit(): Promise<void> {
  if (!wasmReady) {
    wasmReady = init().then(() => {
      init_panic_hook();
    });
  }
  return wasmReady;
}

function getEffectiveQuality(options: PhotoOptions): number {
  switch (options.preset) {
    case 'visually-lossless':
      return 90;
    case 'balanced':
      return 80;
    case 'custom':
      return options.quality;
  }
}

async function decodeViaBrowserToRgba(
  buffer: ArrayBuffer,
  mimeType: string
): Promise<{ rgba: Uint8Array; width: number; height: number }> {
  const blob = new Blob([buffer], { type: mimeType || 'application/octet-stream' });
  const bitmap = await createImageBitmap(blob);
  const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    bitmap.close();
    throw new Error('Gagal membuat 2D context pada OffscreenCanvas');
  }
  ctx.drawImage(bitmap, 0, 0);
  const imageData = ctx.getImageData(0, 0, bitmap.width, bitmap.height);
  bitmap.close();
  return {
    rgba: new Uint8Array(imageData.data.buffer),
    width: imageData.width,
    height: imageData.height,
  };
}

async function encodeLossyWebpViaCanvas(
  rgba: Uint8Array,
  width: number,
  height: number,
  quality: number
): Promise<ArrayBuffer> {
  const canvas = new OffscreenCanvas(width, height);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('OffscreenCanvas 2D context unavailable');
  const clamped = new Uint8ClampedArray(rgba.buffer, rgba.byteOffset, rgba.byteLength);
  const imgData = new ImageData(clamped, width, height);
  ctx.putImageData(imgData, 0, 0);
  const blob = await canvas.convertToBlob({
    type: 'image/webp',
    quality: Math.max(0.01, Math.min(1, quality / 100)),
  });
  return blob.arrayBuffer();
}

self.onmessage = async (event: MessageEvent<PhotoWorkerRequest>) => {
  const { id, fileBuffer, mimeType, options } = event.data;
  const start = performance.now();

  try {
    await ensureWasmInit();
    const quality = getEffectiveQuality(options);
    const inputBytes = new Uint8Array(fileBuffer);

    let result;
    try {
      result = process_image(
        inputBytes,
        options.format,
        quality,
        options.maxWidth,
        options.maxHeight,
        options.stripExif
      );
    } catch {
      const decoded = await decodeViaBrowserToRgba(fileBuffer, mimeType);
      result = process_raw_rgba(
        decoded.rgba,
        decoded.width,
        decoded.height,
        options.format,
        quality,
        options.maxWidth,
        options.maxHeight
      );
    }

    let outputBuffer: ArrayBuffer;
    let engineUsed: 'rust-wasm' | 'canvas-fallback' = 'rust-wasm';

    // For lossy WebP (< 100 quality), compare/use OffscreenCanvas lossy WebP if smaller
    if (options.format === 'webp' && quality < 100) {
      try {
        const rustBytes = result.data;
        const decoded = await decodeViaBrowserToRgba(rustBytes.buffer.slice(0) as ArrayBuffer, 'image/webp');
        const lossyBuf = await encodeLossyWebpViaCanvas(decoded.rgba, decoded.width, decoded.height, quality);
        if (lossyBuf.byteLength < rustBytes.byteLength) {
          outputBuffer = lossyBuf;
        } else {
          outputBuffer = rustBytes.buffer.slice(0) as ArrayBuffer;
        }
      } catch {
        outputBuffer = result.data.buffer.slice(0) as ArrayBuffer;
      }
    } else {
      outputBuffer = result.data.buffer.slice(0) as ArrayBuffer;
    }

    const durationMs = performance.now() - start;
    const response: PhotoWorkerResponse = {
      id,
      success: true,
      data: outputBuffer,
      width: result.width,
      height: result.height,
      originalWidth: result.original_width,
      originalHeight: result.original_height,
      format: result.format,
      durationMs,
      engineUsed,
    };

    result.free();
    self.postMessage(response, { transfer: [outputBuffer] });
  } catch (err) {
    const response: PhotoWorkerResponse = {
      id,
      success: false,
      error: err instanceof Error ? err.message : String(err),
    };
    self.postMessage(response);
  }
};
