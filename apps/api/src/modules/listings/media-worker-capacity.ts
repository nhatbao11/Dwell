/** Bounds expensive media work across both BullMQ queues in this process. */
export class MediaWorkerCapacity {
  private active = 0;
  private readonly waiting: Array<() => void> = [];
  readonly limit: number;

  constructor(raw = process.env.MEDIA_WORKER_CONCURRENCY) {
    this.limit = raw === undefined ? 3 : Number(raw);
    if (!Number.isInteger(this.limit) || this.limit < 1 || this.limit > 3)
      throw new Error(
        "MEDIA_WORKER_CONCURRENCY must be an integer from 1 to 3.",
      );
  }

  async run<T>(work: () => Promise<T>): Promise<T> {
    if (this.active >= this.limit)
      await new Promise<void>((resolve) => this.waiting.push(resolve));
    else this.active++;
    try {
      return await work();
    } finally {
      const next = this.waiting.shift();
      if (next) next();
      else this.active--;
    }
  }
}
