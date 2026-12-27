import { useRef, useState } from 'react';
import { UploadCloud, FilePlus2, X } from 'lucide-react';
import { formatBytes } from '../utils/formatters';

interface DropzoneProps {
  accept: string;
  title: string;
  subtitle: string;
  files: File[];
  onAddFiles: (newFiles: File[]) => void;
  onRemoveFile: (index: number) => void;
  onClearFiles: () => void;
}

export function Dropzone({
  accept,
  title,
  subtitle,
  files,
  onAddFiles,
  onRemoveFile,
  onClearFiles,
}: DropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    onAddFiles(Array.from(fileList));
  };

  return (
    <div className="space-y-3.5">
      <div
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          handleFiles(e.dataTransfer.files);
        }}
        className={`relative rounded-2xl border-2 border-dashed p-6 sm:p-8 text-center transition-all duration-200 cursor-pointer select-none active:translate-y-0.5 ${
          isDragging
            ? 'border-[#BF092F] bg-[#132440]/12 shadow-md scale-[0.995]'
            : 'border-[#132440]/35 bg-[#E8E8E8] hover:border-[#132440] hover:bg-[#E8E8E8]/90'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          multiple
          className="hidden"
          onChange={(e) => {
            handleFiles(e.target.files);
            e.target.value = '';
          }}
        />
        <div className="flex flex-col items-center gap-3">
          <div
            className={`w-12 h-12 rounded-xl flex items-center justify-center transition-colors duration-200 ${
              isDragging
                ? 'bg-[#BF092F] text-white'
                : 'bg-[#132440]/10 text-[#132440]'
            }`}
          >
            <UploadCloud className="w-6 h-6" />
          </div>
          <div>
            <p className="font-heading font-bold text-sm sm:text-base text-[#132440]">
              {title}
            </p>
            <p className="font-mono-num text-[11px] sm:text-xs text-[#132440]/70 mt-1">
              {subtitle}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 mt-1 px-4 py-2 rounded-lg bg-[#132440] text-white font-heading font-semibold text-xs transition-transform">
            <FilePlus2 className="w-3.5 h-3.5" />
            Pilih File
          </span>
        </div>
      </div>

      {files.length > 0 && (
        <div className="bg-[#E8E8E8] border border-[#132440]/30 sm:border-[1.5px] sm:border-[#132440] rounded-2xl p-3.5">
          <div className="flex items-center justify-between mb-2.5">
            <span className="font-heading text-xs font-bold uppercase tracking-wider text-[#132440]">
              Antrean File (<span className="font-mono-num">{files.length}</span>)
            </span>
            <button
              type="button"
              onClick={onClearFiles}
              className="font-heading text-xs font-semibold text-[#BF092F] hover:underline active:translate-y-0.5 cursor-pointer"
            >
              Hapus Semua
            </button>
          </div>
          <ul className="space-y-2 max-h-44 overflow-y-auto pr-1">
            {files.map((file, idx) => (
              <li
                key={`${file.name}-${file.size}-${idx}`}
                className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#D9D9D9]/75 border border-[#132440]/15 text-xs"
              >
                <span className="truncate font-mono-num font-medium text-[#132440]">
                  {file.name}
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-mono-num text-[#132440]/75">
                    {formatBytes(file.size)}
                  </span>
                  <button
                    type="button"
                    aria-label={`Hapus ${file.name}`}
                    onClick={() => onRemoveFile(idx)}
                    className="p-1 rounded-lg hover:bg-[#132440]/10 text-[#132440]/70 hover:text-[#BF092F] transition-colors cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
