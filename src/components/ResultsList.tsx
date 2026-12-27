import { Download, Archive, ArrowRight, Eye, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import type { ProcessedResultItem } from '../types/media';
import {
  calculateSavingsPercent,
  downloadAllAsZip,
  downloadBlob,
  formatBytes,
  formatDuration,
} from '../utils/formatters';

interface ResultsListProps {
  items: ProcessedResultItem[];
  onComparePhoto?: (item: ProcessedResultItem) => void;
  onClearResults: () => void;
}

export function ResultsList({ items, onComparePhoto, onClearResults }: ResultsListProps) {
  if (items.length === 0) return null;

  const doneItems = items.filter((i) => i.status === 'done' && i.outputBlob);
  const totalOriginal = doneItems.reduce((acc, i) => acc + i.originalSize, 0);
  const totalOutput = doneItems.reduce((acc, i) => acc + i.outputSize, 0);
  const totalSavings = calculateSavingsPercent(totalOriginal, totalOutput);

  return (
    <section className="bg-[#E8E8E8] border border-[#132440]/30 sm:border-[1.5px] sm:border-[#132440] rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-heading font-bold text-base text-[#132440] flex items-center gap-2">
            Hasil Proses
            <span className="font-mono-num text-xs px-2 py-0.5 rounded bg-[#132440] text-white">
              {doneItems.length}/{items.length}
            </span>
          </h2>
          {doneItems.length > 0 && (
            <p className="text-xs text-[#132440]/80 mt-1 font-mono-num">
              Total: {formatBytes(totalOriginal)} → {formatBytes(totalOutput)}{' '}
              <span className="font-bold text-[#BF092F]">
                ({totalSavings >= 0 ? `-${totalSavings}%` : `+${Math.abs(totalSavings)}%`})
              </span>
            </p>
          )}
        </div>

        <div className="flex items-center gap-2">
          {doneItems.length > 1 && (
            <button
              type="button"
              onClick={() => downloadAllAsZip(doneItems)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#BF092F] hover:bg-[#a30727] text-white font-heading font-semibold text-xs shadow-sm transition-all active:translate-y-0.5 cursor-pointer"
            >
              <Archive className="w-4 h-4" />
              <span>Download Semua (.ZIP)</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClearResults}
            className="px-3 py-2 rounded-xl border border-[#132440]/25 text-[#132440] hover:bg-[#132440]/10 font-heading font-semibold text-xs transition-all active:translate-y-0.5 cursor-pointer"
          >
            Bersihkan
          </button>
        </div>
      </div>

      <div className="space-y-2.5">
        {items.map((item) => {
          const savings = calculateSavingsPercent(item.originalSize, item.outputSize);

          return (
            <div
              key={item.id}
              className="bg-[#D9D9D9]/75 border border-[#132440]/20 rounded-xl p-3.5 space-y-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    {item.status === 'done' && (
                      <CheckCircle2 className="w-4 h-4 text-[#132440] shrink-0" />
                    )}
                    {item.status === 'processing' && (
                      <Loader2 className="w-4 h-4 text-[#BF092F] animate-spin shrink-0" />
                    )}
                    {item.status === 'error' && (
                      <AlertCircle className="w-4 h-4 text-[#BF092F] shrink-0" />
                    )}
                    <p className="font-mono-num font-semibold text-xs sm:text-sm text-[#132440] truncate">
                      {item.outputName}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1.5 text-[11px] font-mono-num text-[#132440]/80">
                    <span className="inline-flex items-center gap-1 uppercase font-bold text-[#132440]">
                      {item.originalFormat || 'RAW'}
                      <ArrowRight className="w-3 h-3 text-[#BF092F]" />
                      {item.outputFormat}
                    </span>

                    {item.status === 'done' && (
                      <>
                        <span>
                          {formatBytes(item.originalSize)} → {formatBytes(item.outputSize)}
                        </span>
                        <span
                          className={`px-1.5 py-0.5 rounded font-bold ${
                            savings >= 0
                              ? 'bg-[#BF092F] text-white'
                              : 'bg-[#132440] text-white'
                          }`}
                        >
                          {savings >= 0 ? `-${savings}%` : `+${Math.abs(savings)}%`}
                        </span>
                        {item.width && item.height && (
                          <span>
                            {item.width}×{item.height}
                          </span>
                        )}
                        <span>{formatDuration(item.durationMs)}</span>
                      </>
                    )}
                  </div>
                </div>

                {item.status === 'done' && item.outputBlob && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    {item.tab === 'photo' && item.originalUrl && item.outputUrl && onComparePhoto && (
                      <button
                        type="button"
                        onClick={() => onComparePhoto(item)}
                        className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg border border-[#132440]/60 text-[#132440] hover:bg-[#132440] hover:text-white font-heading font-semibold text-xs transition-all active:translate-y-0.5 cursor-pointer"
                        title="Bandingkan Before/After"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Bandingkan</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => downloadBlob(item.outputBlob!, item.outputName)}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-[#132440] hover:bg-[#132440]/90 text-white font-heading font-semibold text-xs transition-all active:translate-y-0.5 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Unduh</span>
                    </button>
                  </div>
                )}
              </div>

              {item.status === 'processing' && (
                <div className="w-full h-2 bg-[#132440]/15 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#BF092F] transition-all duration-200"
                    style={{ width: `${Math.max(8, item.progress)}%` }}
                  />
                </div>
              )}

              {item.status === 'error' && item.error && (
                <p className="font-mono-num text-xs text-[#BF092F] font-medium bg-[#BF092F]/10 px-2.5 py-1.5 rounded-lg">
                  {item.error}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
