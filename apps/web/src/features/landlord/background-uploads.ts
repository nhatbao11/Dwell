export interface BackgroundUpload {
  file: File;
  status: 'queued' | 'uploading' | 'uploaded' | 'failed';
  loaded: number;
  error?: string;
  assetId?: string;
  validUntil: number;
}
interface Entry extends BackgroundUpload {
  controller: AbortController;
  startedAt: number;
  promise: Promise<string>;
  resolve: (id: string) => void;
  reject: (reason: unknown) => void;
}
const EMPTY: readonly BackgroundUpload[] = [];
type Upload = (
  file: File,
  signal: AbortSignal,
  progress: (loaded: number) => void,
) => Promise<string | { id: string; expiresAt: number }>;

/** Explicit opt-in only. Temporary uploads never submit a listing or start media processing. */
export class BackgroundUploads {
  private readonly entries = new Map<File, Entry>();
  private readonly listeners = new Set<() => void>();
  private snapshot: readonly BackgroundUpload[] = EMPTY;
  private active = 0;
  private readonly upload: Upload;
  constructor(upload: Upload) {
    this.upload = upload;
  }
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };
  getSnapshot = () => this.snapshot;
  getServerSnapshot = () => EMPTY;
  private emit() {
    this.snapshot = [...this.entries.values()].map(
      ({ file, status, loaded, error, assetId, validUntil }) => ({
        file,
        status,
        loaded,
        error,
        assetId,
        validUntil,
      }),
    );
    for (const listener of this.listeners) listener();
  }
  start(files: File[]) {
    for (const file of new Set(files)) {
      const prior = this.entries.get(file);
      if (
        prior &&
        prior.status !== 'failed' &&
        (prior.status !== 'uploaded' || Date.now() < prior.validUntil)
      )
        continue;
      let resolve!: Entry['resolve'];
      let reject!: Entry['reject'];
      const promise = new Promise<string>((yes, no) => {
        resolve = yes;
        reject = no;
      });
      // A background failure is displayed in the panel, even before anyone awaits submission.
      void promise.catch(() => undefined);
      this.entries.set(file, {
        file,
        status: 'queued',
        loaded: 0,
        startedAt: 0,
        validUntil: 0,
        controller: new AbortController(),
        promise,
        resolve,
        reject,
      });
    }
    this.emit();
    this.pump();
  }
  private pump() {
    while (this.active < 2) {
      const entry = [...this.entries.values()].find((item) => item.status === 'queued');
      if (!entry) return;
      this.active++;
      entry.status = 'uploading';
      entry.startedAt = Date.now();
      this.emit();
      void Promise.resolve()
        .then(() => {
          entry.controller.signal.throwIfAborted();
          return this.upload(entry.file, entry.controller.signal, (loaded) => {
            if (this.entries.get(entry.file) !== entry) return;
            entry.loaded = Math.max(0, Math.min(entry.file.size, loaded));
            this.emit();
          });
        })
        .then((result) => {
          if (entry.controller.signal.aborted) throw entry.controller.signal.reason;
          const id = typeof result === 'string' ? result : result.id;
          entry.validUntil = Math.min(
            entry.startedAt + 45 * 60000,
            typeof result === 'string' ? Infinity : result.expiresAt - 10 * 60000,
          );
          entry.status = 'uploaded';
          entry.loaded = entry.file.size;
          entry.assetId = id;
          entry.resolve(id);
        })
        .catch((error: unknown) => {
          entry.status = 'failed';
          entry.loaded = 0;
          entry.error = error instanceof Error ? error.message : 'Tải chưa thành công.';
          entry.reject(error);
        })
        .finally(() => {
          this.active--;
          this.emit();
          this.pump();
        });
    }
  }
  retain(files: File[]) {
    const keep = new Set(files);
    let changed = false;
    for (const [file, entry] of this.entries) {
      if (keep.has(file)) continue;
      entry.controller.abort(new DOMException('File removed', 'AbortError'));
      entry.reject(entry.controller.signal.reason);
      this.entries.delete(file);
      changed = true;
    }
    if (changed) this.emit();
  }
  cancelAll() {
    this.retain([]);
  }
  async wait(files: File[], signal: AbortSignal): Promise<Map<File, string>> {
    signal.throwIfAborted();
    const promises = files.flatMap((file) => {
      const entry = this.entries.get(file);
      return entry ? [entry.promise.catch(() => undefined)] : [];
    });
    await new Promise<void>((resolve, reject) => {
      const abort = () => reject(signal.reason);
      signal.addEventListener('abort', abort, { once: true });
      void Promise.all(promises).then(() => {
        signal.removeEventListener('abort', abort);
        if (signal.aborted) reject(signal.reason);
        else resolve();
      });
    });
    // Keep a safety margin before the server's one-hour staging expiry. Expired/failed
    // entries fall back to the final batch uploader using the original File.
    return new Map(
      files.flatMap((file) => {
        const entry = this.entries.get(file);
        return entry?.status === 'uploaded' && entry.assetId && Date.now() < entry.validUntil
          ? [[file, entry.assetId]]
          : [];
      }),
    );
  }
}
