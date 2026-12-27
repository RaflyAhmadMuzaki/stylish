import JSZip from 'jszip';
import type { ProcessedResultItem } from '../types/media';

export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(k)), sizes.length - 1);
  const value = bytes / Math.pow(k, i);
  return `${value >= 100 || i === 0 ? value.toFixed(0) : value.toFixed(2)} ${sizes[i]}`;
}

export function formatDuration(ms: number): string {
  if (ms < 1000) return `${Math.round(ms)} ms`;
  const sec = ms / 1000;
  if (sec < 60) return `${sec.toFixed(2)} s`;
  const min = Math.floor(sec / 60);
  const rem = (sec % 60).toFixed(0).padStart(2, '0');
  return `${min}m ${rem}s`;
}

export function calculateSavingsPercent(original: number, compressed: number): number {
  if (original <= 0) return 0;
  return Math.round(((original - compressed) / original) * 100);
}

export function getFileExtension(filename: string): string {
  const idx = filename.lastIndexOf('.');
  if (idx === -1) return '';
  return filename.slice(idx + 1).toLowerCase();
}

export function replaceFileExtension(filename: string, newExt: string): string {
  const idx = filename.lastIndexOf('.');
  const base = idx === -1 ? filename : filename.slice(0, idx);
  return `${base}_stylish.${newExt.toLowerCase()}`;
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function downloadAllAsZip(items: ProcessedResultItem[]): Promise<void> {
  const completed = items.filter((item) => item.status === 'done' && item.outputBlob);
  if (completed.length === 0) return;

  const zip = new JSZip();
  const usedNames = new Map<string, number>();

  for (const item of completed) {
    if (!item.outputBlob) continue;
    let name = item.outputName;
    const count = usedNames.get(name) ?? 0;
    if (count > 0) {
      const dotIdx = name.lastIndexOf('.');
      name = dotIdx === -1 ? `${name}_${count}` : `${name.slice(0, dotIdx)}_${count}${name.slice(dotIdx)}`;
    }
    usedNames.set(item.outputName, count + 1);
    zip.file(name, item.outputBlob);
  }

  const zipBlob = await zip.generateAsync({ type: 'blob' });
  downloadBlob(zipBlob, `STYLISH_batch_${Date.now()}.zip`);
}
