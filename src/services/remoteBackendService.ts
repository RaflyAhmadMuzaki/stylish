import type { AudioOptions, VideoOptions } from '../types/media';

export interface RemoteBackendConfig {
  baseUrl: string;
  apiKey?: string;
}

export interface RemoteJobResponse {
  blob: Blob;
  outputFormat: string;
  durationMs: number;
}

const DEFAULT_CONFIG: RemoteBackendConfig = {
  baseUrl: import.meta.env.VITE_AXUM_BACKEND_URL || 'http://localhost:8080',
};

/**
 * Modular client for optional Rust (Axum + FFmpeg) backend.
 * Intended for very large media files (>100MB) where client-side WASM memory
 * on mobile devices should be protected.
 */
export class RemoteAxumBackendService {
  private config: RemoteBackendConfig;

  constructor(config: RemoteBackendConfig = DEFAULT_CONFIG) {
    this.config = config;
  }

  setBaseUrl(url: string): void {
    this.config = { ...this.config, baseUrl: url.replace(/\/+$/, '') };
  }

  getBaseUrl(): string {
    return this.config.baseUrl;
  }

  async checkHealth(): Promise<boolean> {
    try {
      const res = await fetch(`${this.config.baseUrl}/api/v1/health`, {
        method: 'GET',
        signal: AbortSignal.timeout(3000),
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  async processVideo(
    file: File,
    options: VideoOptions,
    onProgress?: (progress: number) => void
  ): Promise<RemoteJobResponse> {
    const start = performance.now();
    const form = new FormData();
    form.append('file', file);
    form.append('options', JSON.stringify(options));

    onProgress?.(15);
    const res = await fetch(`${this.config.baseUrl}/api/v1/video/process`, {
      method: 'POST',
      headers: this.config.apiKey ? { Authorization: `Bearer ${this.config.apiKey}` } : undefined,
      body: form,
    });

    if (!res.ok) {
      throw new Error(`Axum backend error (${res.status}): ${await res.text()}`);
    }

    onProgress?.(90);
    const blob = await res.blob();
    const outputFormat =
      options.mode === 'extract-audio' ? options.extractAudioFormat : options.format;

    return {
      blob,
      outputFormat,
      durationMs: performance.now() - start,
    };
  }

  async processAudio(
    file: File,
    options: AudioOptions,
    onProgress?: (progress: number) => void
  ): Promise<RemoteJobResponse> {
    const start = performance.now();
    const form = new FormData();
    form.append('file', file);
    form.append('options', JSON.stringify(options));

    onProgress?.(15);
    const res = await fetch(`${this.config.baseUrl}/api/v1/audio/process`, {
      method: 'POST',
      headers: this.config.apiKey ? { Authorization: `Bearer ${this.config.apiKey}` } : undefined,
      body: form,
    });

    if (!res.ok) {
      throw new Error(`Axum backend error (${res.status}): ${await res.text()}`);
    }

    onProgress?.(90);
    const blob = await res.blob();

    return {
      blob,
      outputFormat: options.format,
      durationMs: performance.now() - start,
    };
  }
}

export const remoteBackendService = new RemoteAxumBackendService();
