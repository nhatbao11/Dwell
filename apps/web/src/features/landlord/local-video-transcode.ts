export interface PreviewMetadata {
  seconds: number;
  width: number;
  height: number;
}

interface LocalPreview {
  blob: Blob;
  metadata: PreviewMetadata;
}

// Returning to the media step reuses the preview while the original File is still in the tab.
const completed = new WeakMap<File, LocalPreview>();

export async function transcodeLocalVideo(
  file: File,
  signal: AbortSignal,
  onProgress: (percent: number) => void,
): Promise<LocalPreview> {
  signal.throwIfAborted();
  const cached = completed.get(file);
  if (cached) return cached;
  return new Promise((resolve, reject) => {
    const worker = new Worker('/media-preview-worker.js');
    let metadata: PreviewMetadata | undefined;
    const cleanup = () => {
      clearTimeout(timeout);
      signal.removeEventListener('abort', abort);
      worker.onmessage = null;
      worker.onerror = null;
      worker.terminate();
    };
    const fail = (error: Error) => {
      cleanup();
      reject(error);
    };
    const abort = () => fail(new DOMException('Preview cancelled', 'AbortError'));
    const timeout = setTimeout(() => fail(new Error('Preview timed out')), 180_000);
    signal.addEventListener('abort', abort, { once: true });
    worker.onerror = () => fail(new Error('Preview worker failed'));
    worker.onmessage = ({ data }) => {
      if (data.type === 'metadata')
        metadata = { seconds: data.seconds, width: data.width, height: data.height };
      if (data.type === 'progress') onProgress(data.percent);
      if (data.type === 'error') fail(new Error('Preview conversion failed'));
      if (data.type === 'complete' && metadata) {
        const result = { blob: new Blob([data.bytes], { type: 'video/mp4' }), metadata };
        completed.set(file, result);
        cleanup();
        resolve(result);
      }
    };
    // Structured-cloning a File does not upload it or copy it into an ArrayBuffer on the UI thread.
    worker.postMessage({ file });
  });
}
