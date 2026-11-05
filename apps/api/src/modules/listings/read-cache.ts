/** Bounded per-instance cache. Store immutable revision payloads, never visibility decisions. */
export class ReadCache {
  private readonly values = new Map<
    string,
    { value: unknown; expires: number }
  >();
  private readonly pending = new Map<string, Promise<unknown>>();
  constructor(private readonly maxEntries = 128) {}
  async read<T>(
    key: string,
    ttlMs: number,
    load: () => Promise<T>,
  ): Promise<T> {
    const cached = this.values.get(key);
    if (cached && cached.expires > Date.now()) return cached.value as T;
    this.values.delete(key);
    const running = this.pending.get(key);
    if (running) return running as Promise<T>;
    // Arbitrary search queries must not grow an unbounded promise map.
    if (this.pending.size >= this.maxEntries) return load();
    const promise = Promise.resolve()
      .then(load)
      .then((value) => {
        if (ttlMs > 0) {
          if (this.values.size >= this.maxEntries)
            this.values.delete(this.values.keys().next().value!);
          this.values.set(key, { value, expires: Date.now() + ttlMs });
        }
        return value;
      })
      .finally(() => {
        this.pending.delete(key);
      });
    this.pending.set(key, promise);
    return promise;
  }
}
