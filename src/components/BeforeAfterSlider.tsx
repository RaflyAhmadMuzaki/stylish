import { useRef, useState } from 'react';
import { MoveHorizontal, X } from 'lucide-react';
import type { ProcessedResultItem } from '../types/media';
import { formatBytes, calculateSavingsPercent } from '../utils/formatters';

interface BeforeAfterSliderProps {
  item: ProcessedResultItem;
  onClose: () => void;
}

export function BeforeAfterSlider({ item, onClose }: BeforeAfterSliderProps) {
  const [position, setPosition] = useState(50);
  const containerRef = useRef<HTMLDivElement>(null);

  if (!item.originalUrl || !item.outputUrl) return null;

  const savings = calculateSavingsPercent(item.originalSize, item.outputSize);

  const updatePosition = (clientX: number) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setPosition(Math.max(0, Math.min(100, pct)));
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#132440]/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6">
      <div className="w-full max-w-3xl bg-[#E8E8E8] border-2 border-[#132440] rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[90dvh]">
        <div className="bg-[#132440] text-white px-4 py-3 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h3 className="font-bold text-sm truncate">Perbandingan Before / After</h3>
            <p className="text-[11px] text-[#D9D9D9]/80 truncate font-mono-num">
              {item.originalName} • {formatBytes(item.originalSize)} → {formatBytes(item.outputSize)} (
              {savings >= 0 ? `-${savings}%` : `+${Math.abs(savings)}%`})
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup perbandingan"
            className="p-1.5 rounded-lg bg-white/10 hover:bg-[#BF092F] text-white transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3 sm:p-4 flex-1 overflow-auto flex flex-col items-center justify-center bg-[#D9D9D9]">
          <div
            ref={containerRef}
            onPointerDown={(e) => {
              (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
              updatePosition(e.clientX);
            }}
            onPointerMove={(e) => {
              if (e.buttons > 0 || e.pointerType === 'touch') {
                updatePosition(e.clientX);
              }
            }}
            className="relative w-full max-h-[62dvh] aspect-video bg-[#132440]/10 rounded-xl overflow-hidden border-2 border-[#132440] select-none touch-none cursor-ew-resize"
          >
            {/* After (Compressed) */}
            <img
              src={item.outputUrl}
              alt="Hasil kompresi"
              className="absolute inset-0 w-full h-full object-contain pointer-events-none"
            />

            {/* Before (Original) clipped */}
            <div
              className="absolute inset-0 overflow-hidden pointer-events-none"
              style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
            >
              <img
                src={item.originalUrl}
                alt="Foto asli"
                className="w-full h-full object-contain"
              />
            </div>

            {/* Labels */}
            <span className="absolute top-2.5 left-2.5 px-2 py-1 rounded bg-[#132440]/90 text-white text-[11px] font-bold font-mono-num pointer-events-none">
              ASLI • {formatBytes(item.originalSize)}
            </span>
            <span className="absolute top-2.5 right-2.5 px-2 py-1 rounded bg-[#BF092F] text-white text-[11px] font-bold font-mono-num pointer-events-none">
              HASIL • {formatBytes(item.outputSize)}
            </span>

            {/* Divider Line & Handle */}
            <div
              className="absolute inset-y-0 w-0.5 bg-[#BF092F] pointer-events-none"
              style={{ left: `${position}%` }}
            >
              <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-9 h-9 rounded-full bg-[#BF092F] border-2 border-white text-white shadow-lg flex items-center justify-center">
                <MoveHorizontal className="w-4 h-4" />
              </div>
            </div>
          </div>

          <div className="w-full mt-3 flex items-center gap-3">
            <span className="text-[11px] font-bold text-[#132440]">ASLI</span>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(position)}
              onChange={(e) => setPosition(Number(e.target.value))}
              className="stylish-range flex-1"
              aria-label="Geser perbandingan before after"
            />
            <span className="text-[11px] font-bold text-[#BF092F]">HASIL</span>
          </div>
        </div>
      </div>
    </div>
  );
}
