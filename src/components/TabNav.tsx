import { Image, Video, Music } from 'lucide-react';
import type { MediaTab } from '../types/media';

interface TabNavProps {
  activeTab: MediaTab;
  onChange: (tab: MediaTab) => void;
  counts: Record<MediaTab, number>;
}

const TABS: { id: MediaTab; label: string; icon: typeof Image }[] = [
  { id: 'photo', label: 'Foto', icon: Image },
  { id: 'video', label: 'Video', icon: Video },
  { id: 'audio', label: 'Audio', icon: Music },
];

export function TabNav({ activeTab, onChange, counts }: TabNavProps) {
  const activeIndex = TABS.findIndex((t) => t.id === activeTab);

  return (
    <>
      {/* Desktop Segmented Control with Sliding Indicator */}
      <div className="hidden md:block relative p-1.5 bg-[#E8E8E8] border border-[#132440]/30 sm:border-[1.5px] sm:border-[#132440] rounded-xl">
        <div
          className="absolute top-1.5 bottom-1.5 left-1.5 rounded-lg bg-[#132440] shadow-sm transition-transform duration-200 ease-out"
          style={{
            width: 'calc((100% - 12px) / 3)',
            transform: `translateX(${activeIndex * 100}%)`,
          }}
        />
        <div className="relative z-10 grid grid-cols-3">
          {TABS.map(({ id, label, icon: Icon }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onChange(id)}
                className={`flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg font-heading font-semibold text-sm transition-all active:translate-y-0.5 cursor-pointer ${
                  isActive ? 'text-white' : 'text-[#132440]/75 hover:text-[#132440]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{label}</span>
                {counts[id] > 0 && (
                  <span
                    className={`px-1.5 py-0.5 rounded text-[11px] font-mono-num font-semibold ${
                      isActive ? 'bg-[#BF092F] text-white' : 'bg-[#132440]/10 text-[#132440]'
                    }`}
                  >
                    {counts[id]}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Mobile Bottom Navigation (Thumb-Friendly) */}
      <nav
        aria-label="Navigasi Media"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#132440] border-t border-[#132440] px-2 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_rgba(19,36,64,0.18)]"
      >
        <div className="grid grid-cols-3 gap-1 py-1.5">
          {TABS.map(({ id, label, icon: Icon }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onChange(id)}
                className={`relative flex flex-col items-center justify-center gap-1 min-h-[54px] rounded-xl font-heading transition-all active:translate-y-0.5 cursor-pointer ${
                  isActive
                    ? 'bg-[#D9D9D9] text-[#132440] font-bold'
                    : 'text-[#D9D9D9]/80 hover:text-white font-medium'
                }`}
              >
                {isActive && (
                  <span className="absolute top-1 w-6 h-0.5 rounded-full bg-[#BF092F]" />
                )}
                <Icon className="w-5 h-5" />
                <span className="text-xs tracking-wide">{label}</span>
                {counts[id] > 0 && (
                  <span className="absolute top-1.5 right-4 min-w-[18px] h-[18px] px-1 rounded-full bg-[#BF092F] text-white text-[10px] font-mono-num font-bold flex items-center justify-center">
                    {counts[id]}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
