import { Download } from 'lucide-react';

interface HeaderProps {
  canInstallPwa: boolean;
  onInstallPwa: () => void;
}

export function Header({ canInstallPwa, onInstallPwa }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 bg-[#132440] text-[#D9D9D9] border-b border-[#132440]/80 shadow-sm">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <img
            src="/stylish.png"
            alt="STYLISH"
            className="w-10 h-10 rounded-xl object-cover shrink-0"
          />
          <div className="min-w-0">
            <h1 className="font-brand font-extrabold text-lg sm:text-xl uppercase tracking-tight text-white leading-none">
              STYLISH
            </h1>
            <p className="text-[11px] font-mono-num text-[#D9D9D9]/70 truncate mt-1">
              Media Compression &amp; Format Studio
            </p>
          </div>
        </div>

        {canInstallPwa && (
          <button
            type="button"
            onClick={onInstallPwa}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#D9D9D9] text-[#132440] hover:bg-white font-heading font-semibold text-xs transition-all active:translate-y-0.5 cursor-pointer shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Install App</span>
          </button>
        )}
      </div>
    </header>
  );
}
