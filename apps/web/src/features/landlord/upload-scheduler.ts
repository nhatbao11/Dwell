/** Per-editor upload pool. Finishing upload releases a slot before media processing. */
export class UploadScheduler {
  private active = 0;
  private readonly waiting: (() => void)[] = [];
  private readonly files = new WeakMap<File, Promise<string>>();
  private readonly progress = new Map<File, string>();
  private readonly listeners = new Set<() => void>();
  private snapshot = '';
  private readonly upload: (file: File, report: (value: string) => void) => Promise<string>;
  constructor(upload: (file: File, report: (value: string) => void) => Promise<string>) {
    this.upload = upload;
  }
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };
  getSnapshot = () => this.snapshot;
  private report(file: File, value: string) {
    if (!this.progress.has(file) && this.progress.size >= 10)
      this.progress.delete(this.progress.keys().next().value!);
    this.progress.set(file, value);
    this.snapshot = [...this.progress]
      .map(([file, status]) => `${file.name}: ${status}`)
      .join(' · ');
    for (const listener of this.listeners) listener();
  }
  prepare(file: File): Promise<string> {
    const existing = this.files.get(file);
    if (existing) return existing;
    const promise = (async () => {
      if (this.active >= 2) await new Promise<void>((resolve) => this.waiting.push(resolve));
      else this.active++;
      try {
        const id = await Promise.resolve().then(() =>
          this.upload(file, (value) => this.report(file, value)),
        );
        this.report(file, 'Đã tải lên');
        return id;
      } catch (error) {
        this.files.delete(file);
        this.report(file, 'Tải lỗi · bấm Lưu nháp để thử lại');
        throw error;
      } finally {
        // Transfer the reserved slot directly, so new calls cannot jump the queue.
        const next = this.waiting.shift();
        if (next) next();
        else this.active--;
      }
    })();
    this.files.set(file, promise);
    return promise;
  }
}
