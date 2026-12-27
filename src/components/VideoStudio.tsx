import { Film, Music2, Play } from 'lucide-react';
import type {
  ExtractAudioFormat,
  VideoFormat,
  VideoFps,
  VideoOptions,
  VideoResolution,
} from '../types/media';
import { Dropzone } from './Dropzone';

interface VideoStudioProps {
  files: File[];
  options: VideoOptions;
  isProcessing: boolean;
  onAddFiles: (files: File[]) => void;
  onRemoveFile: (index: number) => void;
  onClearFiles: () => void;
  onChangeOptions: (next: VideoOptions) => void;
  onProcess: () => void;
}

const VIDEO_FORMATS: { value: VideoFormat; label: string }[] = [
  { value: 'mp4', label: '.MP4' },
  { value: 'mkv', label: '.MKV' },
  { value: 'mov', label: '.MOV' },
  { value: 'webm', label: '.WEBM' },
  { value: 'avi', label: '.AVI' },
  { value: 'flv', label: '.FLV' },
  { value: 'wmv', label: '.WMV' },
  { value: 'm4v', label: '.M4V' },
  { value: 'gif', label: '.GIF' },
];

const EXTRACT_FORMATS: { value: ExtractAudioFormat; label: string }[] = [
  { value: 'mp3', label: '.MP3' },
  { value: 'wav', label: '.WAV' },
  { value: 'aac', label: '.AAC' },
  { value: 'flac', label: '.FLAC' },
  { value: 'ogg', label: '.OGG' },
  { value: 'm4a', label: '.M4A' },
];

const RESOLUTIONS: { value: VideoResolution; label: string }[] = [
  { value: 'original', label: 'Original' },
  { value: '1080p', label: '1080p' },
  { value: '720p', label: '720p' },
  { value: '480p', label: '480p' },
];

const FPS_OPTIONS: { value: VideoFps; label: string }[] = [
  { value: 'original', label: 'Asli' },
  { value: 60, label: '60 FPS' },
  { value: 30, label: '30 FPS' },
  { value: 24, label: '24 FPS' },
  { value: 15, label: '15 FPS' },
];

export function VideoStudio({
  files,
  options,
  isProcessing,
  onAddFiles,
  onRemoveFile,
  onClearFiles,
  onChangeOptions,
  onProcess,
}: VideoStudioProps) {
  return (
    <div className="space-y-5">
      <Dropzone
        accept="video/*"
        title="Seret atau pilih file video"
        subtitle="Mendukung MP4, MKV, MOV, WEBM, AVI, FLV, WMV, M4V"
        files={files}
        onAddFiles={onAddFiles}
        onRemoveFile={onRemoveFile}
        onClearFiles={onClearFiles}
      />

      <div className="bg-[#E8E8E8] border border-[#132440]/30 sm:border-[1.5px] sm:border-[#132440] rounded-2xl p-4 sm:p-5 space-y-5">
        {/* Mode Selector */}
        <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#D9D9D9] border border-[#132440]/20">
          <button
            type="button"
            onClick={() => onChangeOptions({ ...options, mode: 'compress' })}
            className={`min-h-[44px] rounded-lg font-heading font-semibold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-all active:translate-y-0.5 cursor-pointer ${
              options.mode === 'compress'
                ? 'bg-[#132440] text-white shadow-sm'
                : 'text-[#132440]/75 hover:text-[#132440]'
            }`}
          >
            <Film className="w-4 h-4" />
            <span>Kompres &amp; Konversi</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeOptions({ ...options, mode: 'extract-audio' })}
            className={`min-h-[44px] rounded-lg font-heading font-semibold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-all active:translate-y-0.5 cursor-pointer ${
              options.mode === 'extract-audio'
                ? 'bg-[#132440] text-white shadow-sm'
                : 'text-[#132440]/75 hover:text-[#132440]'
            }`}
          >
            <Music2 className="w-4 h-4" />
            <span>Ekstrak Audio</span>
          </button>
        </div>

        {options.mode === 'compress' ? (
          <>
            <div>
              <label className="block font-heading text-xs font-bold uppercase tracking-wider text-[#132440] mb-2.5">
                Format Output Video
              </label>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                {VIDEO_FORMATS.map((fmt) => {
                  const active = options.format === fmt.value;
                  return (
                    <button
                      key={fmt.value}
                      type="button"
                      onClick={() => onChangeOptions({ ...options, format: fmt.value })}
                      className={`min-h-[44px] rounded-xl font-mono-num font-medium text-xs border transition-all active:translate-y-0.5 cursor-pointer ${
                        active
                          ? 'bg-[#132440] text-white border-[#132440] shadow-sm'
                          : 'bg-[#D9D9D9]/75 text-[#132440] border-[#132440]/20 hover:border-[#132440]'
                      }`}
                    >
                      {fmt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* CRF */}
            <div className="p-4 rounded-xl bg-[#D9D9D9]/70 border border-[#132440]/20 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-heading font-bold text-[#132440]">
                  Kualitas Kompresi (CRF)
                </span>
                <span className="font-mono-num font-bold text-[#BF092F]">
                  CRF {options.crf} {options.crf >= 23 && options.crf <= 26 ? '(Ideal)' : ''}
                </span>
              </div>
              <input
                type="range"
                min={18}
                max={32}
                value={options.crf}
                onChange={(e) => onChangeOptions({ ...options, crf: Number(e.target.value) })}
                className="stylish-range w-full"
              />
              <div className="flex justify-between text-[10px] font-mono-num text-[#132440]/70">
                <span>18 (Tinggi)</span>
                <span>23–26 (Seimbang)</span>
                <span>32 (Hemat)</span>
              </div>
            </div>

            {/* Resolution & FPS */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-heading text-xs font-bold uppercase tracking-wider text-[#132440] mb-2">
                  Resolusi
                </label>
                <div className="grid grid-cols-4 gap-1.5">
                  {RESOLUTIONS.map((res) => (
                    <button
                      key={res.value}
                      type="button"
                      onClick={() => onChangeOptions({ ...options, resolution: res.value })}
                      className={`min-h-[42px] rounded-lg font-mono-num font-medium text-[11px] border transition-all active:translate-y-0.5 cursor-pointer ${
                        options.resolution === res.value
                          ? 'bg-[#132440] text-white border-[#132440]'
                          : 'bg-[#D9D9D9]/75 text-[#132440] border-[#132440]/20 hover:border-[#132440]'
                      }`}
                    >
                      {res.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block font-heading text-xs font-bold uppercase tracking-wider text-[#132440] mb-2">
                  Frame Rate (FPS)
                </label>
                <div className="grid grid-cols-5 gap-1.5">
                  {FPS_OPTIONS.map((fps) => (
                    <button
                      key={String(fps.value)}
                      type="button"
                      onClick={() => onChangeOptions({ ...options, fps: fps.value })}
                      className={`min-h-[42px] rounded-lg font-mono-num font-medium text-[11px] border transition-all active:translate-y-0.5 cursor-pointer ${
                        options.fps === fps.value
                          ? 'bg-[#132440] text-white border-[#132440]'
                          : 'bg-[#D9D9D9]/75 text-[#132440] border-[#132440]/20 hover:border-[#132440]'
                      }`}
                    >
                      {fps.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </>
        ) : (
          <div>
            <label className="block font-heading text-xs font-bold uppercase tracking-wider text-[#132440] mb-2.5">
              Ekstrak Suara Video Menjadi Audio
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {EXTRACT_FORMATS.map((fmt) => {
                const active = options.extractAudioFormat === fmt.value;
                return (
                  <button
                    key={fmt.value}
                    type="button"
                    onClick={() =>
                      onChangeOptions({ ...options, extractAudioFormat: fmt.value })
                    }
                    className={`min-h-[44px] rounded-xl font-mono-num font-medium text-xs border transition-all active:translate-y-0.5 cursor-pointer ${
                      active
                        ? 'bg-[#132440] text-white border-[#132440] shadow-sm'
                        : 'bg-[#D9D9D9]/75 text-[#132440] border-[#132440]/20 hover:border-[#132440]'
                    }`}
                  >
                    {fmt.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <button
          type="button"
          disabled={files.length === 0 || isProcessing}
          onClick={onProcess}
          className="w-full min-h-[52px] rounded-xl bg-[#BF092F] hover:bg-[#a30727] disabled:bg-[#132440]/25 disabled:text-[#132440]/50 text-white font-heading font-bold text-sm sm:text-base flex items-center justify-center gap-2 shadow-sm transition-all active:translate-y-0.5 cursor-pointer disabled:cursor-not-allowed disabled:active:translate-y-0"
        >
          <Play className="w-4 h-4 fill-current" />
          <span>
            {isProcessing
              ? 'Memproses Video...'
              : options.mode === 'extract-audio'
                ? 'Ekstrak Audio Sekarang'
                : 'Proses Sekarang'}
          </span>
        </button>
      </div>
    </div>
  );
}
