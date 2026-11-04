function createAbortError(signal?: AbortSignal): Error {
  if (signal?.reason instanceof Error) return signal.reason;
  return new DOMException('The operation was aborted.', 'AbortError');
}

/** Bounded, in-memory UI read cache. Never persist credentials or authorize from this cache. */
export class ShortLivedCache {
  private entries = new Map<string, { expires: number; value: unknown }>();
  private pending = new Map<
    string,
    { promise: Promise<unknown>; controller: AbortController; subscribers: number }
  >();
  private generation = 0;
  private readonly ttlMs: number;
  private readonly maxEntries: number;
  constructor(ttlMs = 15_000, maxEntries = 50) {
    this.ttlMs = ttlMs;
    this.maxEntries = maxEntries;
  }
  clear() {
    this.generation++;
    this.entries.clear();
    this.pending.clear();
  }
  async read<T>(
    key: string,
    fetcher: (signal: AbortSignal) => Promise<T>,
    signal?: AbortSignal,
  ): Promise<T> {
    if (signal?.aborted) throw createAbortError(signal);
    const entry = this.entries.get(key);
    if (entry && entry.expires > Date.now()) return entry.value as T;
    let inFlight = this.pending.get(key);
    if (!inFlight) {
      const generation = this.generation;
      const controller = new AbortController();
      const record = {
        controller,
        subscribers: 0,
        promise: Promise.resolve()
          .then(() => fetcher(controller.signal))
          .then((value) => {
            if (generation === this.generation && !controller.signal.aborted) {
              this.entries.delete(key);
              if (this.entries.size >= this.maxEntries)
                this.entries.delete(this.entries.keys().next().value!);
              this.entries.set(key, { value, expires: Date.now() + this.ttlMs });
            }
            return value;
          })
          .finally(() => {
            if (this.pending.get(key) === record) this.pending.delete(key);
          }),
      };
      record.promise.catch(() => undefined);
      inFlight = record;
      this.pending.set(key, record);
    }
    if (!signal) {
      inFlight.subscribers++;
      try {
        return (await inFlight.promise) as T;
      } finally {
        inFlight.subscribers = Math.max(0, inFlight.subscribers - 1);
      }
    }
    inFlight.subscribers++;
    const current = inFlight;
    return new Promise<T>((resolve, reject) => {
      let settled = false;
      const onAbort = () => {
        if (settled) return;
        settled = true;
        current.subscribers = Math.max(0, current.subscribers - 1);
        if (current.subscribers === 0) {
          if (this.pending.get(key) === current) this.pending.delete(key);
          current.controller.abort();
        }
        reject(createAbortError(signal));
      };
      signal.addEventListener('abort', onAbort, { once: true });
      current.promise.then(
        (value) => {
          signal.removeEventListener('abort', onAbort);
          if (settled) return;
          settled = true;
          current.subscribers = Math.max(0, current.subscribers - 1);
          resolve(value as T);
        },
        (error) => {
          signal.removeEventListener('abort', onAbort);
          if (settled) return;
          settled = true;
          current.subscribers = Math.max(0, current.subscribers - 1);
          reject(error);
        },
      );
    });
  }
}
