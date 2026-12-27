import { useEffect, useState } from 'react';
import { Header } from './components/Header';
import { TabNav } from './components/TabNav';
import { PhotoStudio } from './components/PhotoStudio';
import { VideoStudio } from './components/VideoStudio';
import { AudioStudio } from './components/AudioStudio';
import { ResultsList } from './components/ResultsList';
import { BeforeAfterSlider } from './components/BeforeAfterSlider';
import { wasmPhotoService } from './services/wasmPhotoService';
import { ffmpegService } from './services/ffmpegService';
import { remoteBackendService } from './services/remoteBackendService';
import {
  LARGE_FILE_THRESHOLD_BYTES,
  type AudioOptions,
  type MediaTab,
  type PhotoOptions,
  type ProcessedResultItem,
  type VideoOptions,
} from './types/media';
import { getFileExtension, replaceFileExtension } from './utils/formatters';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function App() {
  const [activeTab, setActiveTab] = useState<MediaTab>('photo');
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  const [photoFiles, setPhotoFiles] = useState<File[]>([]);
  const [videoFiles, setVideoFiles] = useState<File[]>([]);
  const [audioFiles, setAudioFiles] = useState<File[]>([]);

  const [photoOptions, setPhotoOptions] = useState<PhotoOptions>({
    format: 'webp',
    preset: 'visually-lossless',
    quality: 90,
    maxWidth: 0,
    maxHeight: 0,
    stripExif: true,
  });

  const [videoOptions, setVideoOptions] = useState<VideoOptions>({
    mode: 'compress',
    format: 'mp4',
    extractAudioFormat: 'mp3',
    crf: 24,
    resolution: 'original',
    fps: 'original',
    useRemoteForLargeFiles: false,
  });

  const [audioOptions, setAudioOptions] = useState<AudioOptions>({
    format: 'mp3',
    bitrate: '192k',
    sampleRate: 44100,
    useRemoteForLargeFiles: false,
  });

  const [results, setResults] = useState<ProcessedResultItem[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [comparingItem, setComparingItem] = useState<ProcessedResultItem | null>(null);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstallPwa = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      setInstallPrompt(null);
    }
  };

  const updateResultItem = (id: string, patch: Partial<ProcessedResultItem>) => {
    setResults((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  };

  const processPhotos = async () => {
    if (photoFiles.length === 0 || isProcessing) return;
    setIsProcessing(true);

    const newJobs: ProcessedResultItem[] = photoFiles.map((file) => ({
      id: crypto.randomUUID(),
      tab: 'photo',
      originalName: file.name,
      outputName: replaceFileExtension(file.name, photoOptions.format),
      originalFormat: getFileExtension(file.name),
      outputFormat: photoOptions.format,
      originalSize: file.size,
      outputSize: 0,
      durationMs: 0,
      status: 'processing',
      progress: 15,
      originalUrl: URL.createObjectURL(file),
    }));

    setResults((prev) => [...newJobs, ...prev]);

    await Promise.all(
      photoFiles.map(async (file, idx) => {
        const job = newJobs[idx];
        try {
          const res = await wasmPhotoService.processPhoto(file, photoOptions);
          const outputUrl = URL.createObjectURL(res.blob);
          updateResultItem(job.id, {
            status: 'done',
            progress: 100,
            outputBlob: res.blob,
            outputUrl,
            outputSize: res.blob.size,
            durationMs: res.durationMs,
            width: res.width,
            height: res.height,
            originalWidth: res.originalWidth,
            originalHeight: res.originalHeight,
            engineUsed: res.engineUsed,
          });
        } catch (err) {
          updateResultItem(job.id, {
            status: 'error',
            progress: 0,
            error: err instanceof Error ? err.message : 'Gagal memproses foto',
          });
        }
      })
    );

    setIsProcessing(false);
  };

  const processVideos = async () => {
    if (videoFiles.length === 0 || isProcessing) return;
    setIsProcessing(true);

    const targetExt =
      videoOptions.mode === 'extract-audio' ? videoOptions.extractAudioFormat : videoOptions.format;

    const newJobs: ProcessedResultItem[] = videoFiles.map((file) => ({
      id: crypto.randomUUID(),
      tab: 'video',
      originalName: file.name,
      outputName: replaceFileExtension(file.name, targetExt),
      originalFormat: getFileExtension(file.name),
      outputFormat: targetExt,
      originalSize: file.size,
      outputSize: 0,
      durationMs: 0,
      status: 'processing',
      progress: 5,
    }));

    setResults((prev) => [...newJobs, ...prev]);

    for (let i = 0; i < videoFiles.length; i++) {
      const file = videoFiles[i];
      const job = newJobs[i];
      const useRemote =
        videoOptions.useRemoteForLargeFiles && file.size > LARGE_FILE_THRESHOLD_BYTES;

      try {
        const onProgress = (progress: number) => updateResultItem(job.id, { progress });
        const res = useRemote
          ? await remoteBackendService.processVideo(file, videoOptions, onProgress)
          : await ffmpegService.processVideo(file, videoOptions, onProgress);

        updateResultItem(job.id, {
          status: 'done',
          progress: 100,
          outputBlob: res.blob,
          outputUrl: URL.createObjectURL(res.blob),
          outputSize: res.blob.size,
          durationMs: res.durationMs,
          engineUsed: useRemote ? 'axum-backend' : 'ffmpeg-wasm',
        });
      } catch (err) {
        updateResultItem(job.id, {
          status: 'error',
          progress: 0,
          error: err instanceof Error ? err.message : 'Gagal memproses video',
        });
      }
    }

    setIsProcessing(false);
  };

  const processAudios = async () => {
    if (audioFiles.length === 0 || isProcessing) return;
    setIsProcessing(true);

    const newJobs: ProcessedResultItem[] = audioFiles.map((file) => ({
      id: crypto.randomUUID(),
      tab: 'audio',
      originalName: file.name,
      outputName: replaceFileExtension(file.name, audioOptions.format),
      originalFormat: getFileExtension(file.name),
      outputFormat: audioOptions.format,
      originalSize: file.size,
      outputSize: 0,
      durationMs: 0,
      status: 'processing',
      progress: 5,
    }));

    setResults((prev) => [...newJobs, ...prev]);

    for (let i = 0; i < audioFiles.length; i++) {
      const file = audioFiles[i];
      const job = newJobs[i];
      const useRemote =
        audioOptions.useRemoteForLargeFiles && file.size > LARGE_FILE_THRESHOLD_BYTES;

      try {
        const onProgress = (progress: number) => updateResultItem(job.id, { progress });
        const res = useRemote
          ? await remoteBackendService.processAudio(file, audioOptions, onProgress)
          : await ffmpegService.processAudio(file, audioOptions, onProgress);

        updateResultItem(job.id, {
          status: 'done',
          progress: 100,
          outputBlob: res.blob,
          outputUrl: URL.createObjectURL(res.blob),
          outputSize: res.blob.size,
          durationMs: res.durationMs,
          engineUsed: useRemote ? 'axum-backend' : 'ffmpeg-wasm',
        });
      } catch (err) {
        updateResultItem(job.id, {
          status: 'error',
          progress: 0,
          error: err instanceof Error ? err.message : 'Gagal memproses audio',
        });
      }
    }

    setIsProcessing(false);
  };

  const clearResults = () => {
    for (const item of results) {
      if (item.originalUrl) URL.revokeObjectURL(item.originalUrl);
      if (item.outputUrl) URL.revokeObjectURL(item.outputUrl);
    }
    setResults([]);
  };

  return (
    <div className="min-h-dvh flex flex-col pb-24 md:pb-10">
      <Header canInstallPwa={Boolean(installPrompt)} onInstallPwa={handleInstallPwa} />

      <main className="flex-1 w-full max-w-4xl mx-auto px-3 sm:px-6 pt-4 sm:pt-6 space-y-5">
        <TabNav
          activeTab={activeTab}
          onChange={setActiveTab}
          counts={{
            photo: photoFiles.length,
            video: videoFiles.length,
            audio: audioFiles.length,
          }}
        />

        {activeTab === 'photo' && (
          <PhotoStudio
            files={photoFiles}
            options={photoOptions}
            isProcessing={isProcessing}
            onAddFiles={(next) => setPhotoFiles((prev) => [...prev, ...next])}
            onRemoveFile={(idx) =>
              setPhotoFiles((prev) => prev.filter((_, i) => i !== idx))
            }
            onClearFiles={() => setPhotoFiles([])}
            onChangeOptions={setPhotoOptions}
            onProcess={processPhotos}
          />
        )}

        {activeTab === 'video' && (
          <VideoStudio
            files={videoFiles}
            options={videoOptions}
            isProcessing={isProcessing}
            onAddFiles={(next) => setVideoFiles((prev) => [...prev, ...next])}
            onRemoveFile={(idx) =>
              setVideoFiles((prev) => prev.filter((_, i) => i !== idx))
            }
            onClearFiles={() => setVideoFiles([])}
            onChangeOptions={setVideoOptions}
            onProcess={processVideos}
          />
        )}

        {activeTab === 'audio' && (
          <AudioStudio
            files={audioFiles}
            options={audioOptions}
            isProcessing={isProcessing}
            onAddFiles={(next) => setAudioFiles((prev) => [...prev, ...next])}
            onRemoveFile={(idx) =>
              setAudioFiles((prev) => prev.filter((_, i) => i !== idx))
            }
            onClearFiles={() => setAudioFiles([])}
            onChangeOptions={setAudioOptions}
            onProcess={processAudios}
          />
        )}

        <ResultsList
          items={results}
          onComparePhoto={(item) => setComparingItem(item)}
          onClearResults={clearResults}
        />
      </main>

      {comparingItem && (
        <BeforeAfterSlider item={comparingItem} onClose={() => setComparingItem(null)} />
      )}
    </div>
  );
}

export default App;
