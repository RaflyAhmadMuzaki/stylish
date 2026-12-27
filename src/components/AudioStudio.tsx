import { Play } from 'lucide-react';
import type {
  AudioBitrate,
  AudioFormat,
  AudioOptions,
  AudioSampleRate,
} from '../types/media';
import { Dropzone } from './Dropzone';

interface AudioStudioProps {
  files: File[];
  options: AudioOptions;
  isProcessing: boolean;
  onAddFiles: (files: File[]) => void;
  onRemoveFile: (index: number) => void;
  onClearFiles: () => void;
  onChangeOptions: (next: AudioOptions) => void;
  onProcess: () => void;
}

const AUDIO_FORMATS: { value: AudioFormat; label: string }[] = [
  { value: 'mp3', label: '.MP3' },
  { value: 'wav', label: '.WAV' },
  { value: 'flac', label: '.FLAC' },
  { value: 'aac', label: '.AAC' },
  { value: 'ogg', label: '.OGG' },
  { value: 'm4a', label: '.M4A' },
  { value: 'opus', label: '.OPUS' },
  { value: 'wma', label: '.WMA' },
];

const BITRATES: { value: AudioBitrate; label: string; note: string }[] = [
  { value: '320k', label: '320 kbps', note: 'Studio' },
  { value: '192k', label: '192 kbps', note: 'Jernih' },
  { value: '128k', label: '128 kbps', note: 'Standar' },
  { value: '64k', label: '64 kbps', note: 'Hemat' },
];

const SAMPLE_RATES: { value: AudioSampleRate; label: string }[] = [
  { value: 44100, label: '44.1 kHz' },
  { value: 48000, label: '48 kHz' },
];

export function AudioStudio({
  files,
  options,
  isProcessing,
  onAddFiles,
  onRemoveFile,
  onClearFiles,
  onChangeOptions,
  onProcess,
}: AudioStudioProps) {
  return (
    <div className="space-y-5">
      <Dropzone
        accept="audio/*"
        title="Seret atau pilih file audio"
        subtitle="Konversi WAV ↔ MP3, FLAC, AAC, OGG, M4A, OPUS, WMA"
        files={files}
        onAddFiles={onAddFiles}
        onRemoveFile={onRemoveFile}
        onClearFiles={onClearFiles}
      />

      <div className="bg-[#E8E8E8] border border-[#132440]/30 sm:border-[1.5px] sm:border-[#132440] rounded-2xl p-4 sm:p-5 space-y-5">
        <div>
          <label className="block font-heading text-xs font-bold uppercase tracking-wider text-[#132440] mb-2.5">
            Format Output Audio
          </label>
          <div className="grid grid-cols-4 gap-2">
            {AUDIO_FORMATS.map((fmt) => {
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

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-heading text-xs font-bold uppercase tracking-wider text-[#132440] mb-2">
              Bitrate Audio
            </label>
            <div className="grid grid-cols-2 gap-2">
              {BITRATES.map((br) => {
                const active = options.bitrate === br.value;
                return (
                  <button
                    key={br.value}
                    type="button"
                    onClick={() => onChangeOptions({ ...options, bitrate: br.value })}
                    className={`p-3 rounded-xl border text-left transition-all active:translate-y-0.5 cursor-pointer ${
                      active
                        ? 'bg-[#132440] text-white border-[#132440] shadow-sm'
                        : 'bg-[#D9D9D9]/75 text-[#132440] border-[#132440]/20 hover:border-[#132440]'
                    }`}
                  >
                    <p className="font-mono-num font-semibold text-xs">{br.label}</p>
                    <p
                      className={`font-mono-num text-[10px] mt-0.5 ${
                        active ? 'text-[#D9D9D9]/80' : 'text-[#132440]/70'
                      }`}
                    >
                      {br.note}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block font-heading text-xs font-bold uppercase tracking-wider text-[#132440] mb-2">
              Sample Rate
            </label>
            <div className="grid grid-cols-2 gap-2">
              {SAMPLE_RATES.map((sr) => {
                const active = options.sampleRate === sr.value;
                return (
                  <button
                    key={sr.value}
                    type="button"
                    onClick={() => onChangeOptions({ ...options, sampleRate: sr.value })}
                    className={`min-h-[60px] rounded-xl font-mono-num font-semibold text-xs border transition-all active:translate-y-0.5 cursor-pointer ${
                      active
                        ? 'bg-[#132440] text-white border-[#132440] shadow-sm'
                        : 'bg-[#D9D9D9]/75 text-[#132440] border-[#132440]/20 hover:border-[#132440]'
                    }`}
                  >
                    {sr.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <button
          type="button"
          disabled={files.length === 0 || isProcessing}
          onClick={onProcess}
          className="w-full min-h-[52px] rounded-xl bg-[#BF092F] hover:bg-[#a30727] disabled:bg-[#132440]/25 disabled:text-[#132440]/50 text-white font-heading font-bold text-sm sm:text-base flex items-center justify-center gap-2 shadow-sm transition-all active:translate-y-0.5 cursor-pointer disabled:cursor-not-allowed disabled:active:translate-y-0"
        >
          <Play className="w-4 h-4 fill-current" />
          <span>{isProcessing ? 'Memproses Audio...' : 'Proses Sekarang'}</span>
        </button>
      </div>
    </div>
  );
}
