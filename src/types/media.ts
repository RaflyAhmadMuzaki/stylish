export type MediaTab = 'photo' | 'video' | 'audio';

export type PhotoFormat = 'jpg' | 'png' | 'webp' | 'avif' | 'bmp' | 'tiff' | 'ico';
export type PhotoPreset = 'visually-lossless' | 'balanced' | 'custom';

export interface PhotoOptions {
  format: PhotoFormat;
  preset: PhotoPreset;
  quality: number;
  maxWidth: number;
  maxHeight: number;
  stripExif: boolean;
}

export type VideoFormat = 'mp4' | 'mkv' | 'mov' | 'webm' | 'avi' | 'flv' | 'wmv' | 'm4v' | 'gif';
export type VideoResolution = 'original' | '1080p' | '720p' | '480p';
export type VideoFps = 'original' | 60 | 30 | 24 | 15;
export type VideoMode = 'compress' | 'extract-audio';

export interface VideoOptions {
  mode: VideoMode;
  format: VideoFormat;
  extractAudioFormat: ExtractAudioFormat;
  crf: number;
  resolution: VideoResolution;
  fps: VideoFps;
  useRemoteForLargeFiles: boolean;
}

export type ExtractAudioFormat = 'mp3' | 'wav' | 'aac' | 'flac' | 'ogg' | 'm4a';
export type AudioFormat = 'wav' | 'mp3' | 'flac' | 'aac' | 'ogg' | 'm4a' | 'opus' | 'wma';
export type AudioBitrate = '320k' | '192k' | '128k' | '64k';
export type AudioSampleRate = 44100 | 48000;

export interface AudioOptions {
  format: AudioFormat;
  bitrate: AudioBitrate;
  sampleRate: AudioSampleRate;
  useRemoteForLargeFiles: boolean;
}

export type JobStatus = 'pending' | 'processing' | 'done' | 'error';

export interface ProcessedResultItem {
  id: string;
  tab: MediaTab;
  originalName: string;
  outputName: string;
  originalFormat: string;
  outputFormat: string;
  originalSize: number;
  outputSize: number;
  durationMs: number;
  status: JobStatus;
  progress: number;
  error?: string;
  outputBlob?: Blob;
  outputUrl?: string;
  originalUrl?: string;
  width?: number;
  height?: number;
  originalWidth?: number;
  originalHeight?: number;
  engineUsed?: 'rust-wasm' | 'canvas-fallback' | 'ffmpeg-wasm' | 'axum-backend';
}

export const LARGE_FILE_THRESHOLD_BYTES = 100 * 1024 * 1024; // 100 MB
