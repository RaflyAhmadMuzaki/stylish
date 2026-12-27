import { Play, SlidersHorizontal } from 'lucide-react';
import type { PhotoFormat, PhotoOptions, PhotoPreset } from '../types/media';
import { Dropzone } from './Dropzone';

interface PhotoStudioProps {
  files: File[];
  options: PhotoOptions;
  isProcessing: boolean;
  onAddFiles: (files: File[]) => void;
  onRemoveFile: (index: number) => void;
  onClearFiles: () => void;
  onChangeOptions: (next: PhotoOptions) => void;
  onProcess: () => void;
}

const PHOTO_FORMATS: { value: PhotoFormat; label: string }[] = [
  { value: 'webp', label: '.WEBP' },
  { value: 'jpg', label: '.JPG' },
  { value: 'png', label: '.PNG' },
  { value: 'avif', label: '.AVIF' },
  { value: 'bmp', label: '.BMP' },
  { value: 'tiff', label: '.TIFF' },
  { value: 'ico', label: '.ICO' },
];

const PRESETS: { id: PhotoPreset; title: string; desc: string }[] = [
  {
    id: 'visually-lossless',
    title: 'Visually Lossless',
    desc: 'Ketajaman maksimal, ukuran turun drastis',
  },
  {
    id: 'balanced',
    title: 'Balanced (Sosmed)',
    desc: 'Optimasi otomatis (kualitas 80)',
  },
  {
    id: 'custom',
    title: 'Custom',
    desc: 'Atur kualitas & resolusi manual',
  },
];

export function PhotoStudio({
  files,
  options,
  isProcessing,
  onAddFiles,
  onRemoveFile,
  onClearFiles,
  onChangeOptions,
  onProcess,
}: PhotoStudioProps) {
  return (
    <div className="space-y-5">
      <Dropzone
        accept="image/*"
        title="Seret atau pilih banyak foto sekaligus"
        subtitle="Mendukung JPG, PNG, WebP, AVIF, BMP, TIFF, GIF, ICO"
        files={files}
        onAddFiles={onAddFiles}
        onRemoveFile={onRemoveFile}
        onClearFiles={onClearFiles}
      />

      <div className="bg-[#E8E8E8] border border-[#132440]/30 sm:border-[1.5px] sm:border-[#132440] rounded-2xl p-4 sm:p-5 space-y-5">
        {/* Format Output */}
        <div>
          <label className="block font-heading text-xs font-bold uppercase tracking-wider text-[#132440] mb-2.5">
            Format Output Foto
          </label>
          <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
            {PHOTO_FORMATS.map((fmt) => {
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

        {/* Kualitas Kompresi */}
        <div>
          <label className="block font-heading text-xs font-bold uppercase tracking-wider text-[#132440] mb-2.5">
            Kualitas Kompresi
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {PRESETS.map((preset) => {
              const active = options.preset === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onChangeOptions({ ...options, preset: preset.id })}
                  className={`text-left p-3.5 rounded-xl border transition-all active:translate-y-0.5 cursor-pointer ${
                    active
                      ? 'bg-[#132440] text-white border-[#132440] shadow-sm'
                      : 'bg-[#D9D9D9]/65 text-[#132440] border-[#132440]/20 hover:border-[#132440]'
                  }`}
                >
                  <p className="font-heading font-semibold text-sm">{preset.title}</p>
                  <p
                    className={`font-mono-num text-[11px] mt-1 ${
                      active ? 'text-[#D9D9D9]/80' : 'text-[#132440]/70'
                    }`}
                  >
                    {preset.desc}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Custom Controls */}
        {options.preset === 'custom' && (
          <div className="p-4 rounded-xl bg-[#D9D9D9]/70 border border-[#132440]/20 space-y-4">
            <div className="flex items-center gap-1.5 font-heading text-xs font-bold text-[#132440]">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#BF092F]" />
              Pengaturan Kustom
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="font-mono-num font-medium text-[#132440]">Kualitas Kompresi</span>
                <span className="font-mono-num font-bold text-[#BF092F]">{options.quality}%</span>
              </div>
              <input
                type="range"
                min={1}
                max={100}
                value={options.quality}
                onChange={(e) =>
                  onChangeOptions({ ...options, quality: Number(e.target.value) })
                }
                className="stylish-range w-full"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-mono-num text-[11px] font-medium text-[#132440] mb-1">
                  Max Width (px, 0 = Asli)
                </label>
                <input
                  type="number"
                  min={0}
                  max={16000}
                  value={options.maxWidth}
                  onChange={(e) =>
                    onChangeOptions({
                      ...options,
                      maxWidth: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-white border border-[#132440]/25 font-mono-num text-sm text-[#132440] focus:outline-none focus:border-[#132440]"
                />
              </div>
              <div>
                <label className="block font-mono-num text-[11px] font-medium text-[#132440] mb-1">
                  Max Height (px, 0 = Asli)
                </label>
                <input
                  type="number"
                  min={0}
                  max={16000}
                  value={options.maxHeight}
                  onChange={(e) =>
                    onChangeOptions({
                      ...options,
                      maxHeight: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-white border border-[#132440]/25 font-mono-num text-sm text-[#132440] focus:outline-none focus:border-[#132440]"
                />
              </div>
            </div>
          </div>
        )}

        {/* Modern Toggle Switch for EXIF */}
        <div
          role="switch"
          aria-checked={options.stripExif}
          tabIndex={0}
          onClick={() => onChangeOptions({ ...options, stripExif: !options.stripExif })}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onChangeOptions({ ...options, stripExif: !options.stripExif });
            }
          }}
          className="flex items-center justify-between gap-4 p-3.5 rounded-xl bg-[#D9D9D9]/65 border border-[#132440]/20 hover:border-[#132440]/45 transition-colors cursor-pointer select-none"
        >
          <span className="font-mono-num text-xs sm:text-sm font-medium text-[#132440]">
            Hapus data lokasi &amp; kamera (EXIF)
          </span>
          <span
            className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors duration-200 ${
              options.stripExif
                ? 'bg-[#BF092F] border-[#BF092F]'
                : 'bg-[#132440]/20 border-[#132440]/30'
            }`}
          >
            <span
              className={`inline-block h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                options.stripExif ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </span>
        </div>

        {/* Primary CTA */}
        <button
          type="button"
          disabled={files.length === 0 || isProcessing}
          onClick={onProcess}
          className="w-full min-h-[52px] rounded-xl bg-[#BF092F] hover:bg-[#a30727] disabled:bg-[#132440]/25 disabled:text-[#132440]/50 text-white font-heading font-bold text-sm sm:text-base flex items-center justify-center gap-2 shadow-sm transition-all active:translate-y-0.5 cursor-pointer disabled:cursor-not-allowed disabled:active:translate-y-0"
        >
          <Play className="w-4 h-4 fill-current" />
          <span>{isProcessing ? 'Memproses Foto...' : 'Proses Sekarang'}</span>
        </button>
      </div>
    </div>
  );
}
