/** Bounded, in-memory UI read cache. Never persist credentials or authorize from this cache. */
export class ShortLivedCache {
  private entries = new Map<string, { expires: number; value: unknown }>();
  private pending = new Map<string, Promise<unknown>>();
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
  async read<T>(key: string, fetcher: () => Promise<T>): Promise<T> {
    const entry = this.entries.get(key);
    if (entry && entry.expires > Date.now()) return entry.value as T;
    const running = this.pending.get(key);
    if (running) return running as Promise<T>;
    const generation = this.generation;
    const request = Promise.resolve()
      .then(fetcher)
      .then((value) => {
        if (generation === this.generation) {
          this.entries.delete(key);
          if (this.entries.size >= this.maxEntries)
            this.entries.delete(this.entries.keys().next().value!);
          this.entries.set(key, { value, expires: Date.now() + this.ttlMs });
        }
        return value;
      })
      .finally(() => {
        if (this.pending.get(key) === request) this.pending.delete(key);
      });
    this.pending.set(key, request);
    return request;
  }
}
