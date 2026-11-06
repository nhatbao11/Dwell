import {
  Injectable,
  ServiceUnavailableException,
  type OnModuleDestroy,
} from "@nestjs/common";
import { Queue } from "bullmq";
import { Redis } from "ioredis";
import { MediaQueueConfig } from "./media-queue.config.js";

export const MEDIA_QUEUE = "dwell-media-validation";
export const IMAGE_QUEUE = "dwell-media-images";
interface Producer {
  queue: Queue;
  client: Redis;
  active: number;
  retiring: boolean;
  closed: boolean;
}

@Injectable()
export class MediaJobQueue implements OnModuleDestroy {
  private readonly producers = new Map<string, Producer>();
  private readonly retiring = new Set<Producer>();
  constructor(private readonly config: MediaQueueConfig) {}
  private createProducer(name: string): Producer {
    const client = new Redis(this.config.connection());
    client.on("error", () => undefined);
    const queue = new Queue(name, { connection: client });
    queue.on("error", () => undefined);
    return { client, queue, active: 0, retiring: false, closed: false };
  }
  private close(instance: Producer) {
    if (instance.closed) return;
    instance.closed = true;
    this.retiring.delete(instance);
    instance.client.disconnect();
    void instance.queue.close().catch(() => undefined);
  }
  async enqueue(id: string, timeoutMs = 3500, queue = MEDIA_QUEUE) {
    return this.enqueueMany([id], timeoutMs, queue);
  }
  async enqueueMany(ids: string[], timeoutMs = 3500, queue = MEDIA_QUEUE) {
    if (!ids.length) return;
    const instance = this.producers.get(queue) ?? this.createProducer(queue);
    this.producers.set(queue, instance);
    instance.active++;
    let timer: NodeJS.Timeout | undefined;
    try {
      const tasks = ids.map((id) => ({
        name: "validate",
        data: { id },
        opts: {
          jobId: id,
          attempts: 3,
          backoff: { type: "exponential", delay: 3000 },
          removeOnComplete: { age: 86400, count: 1000 },
          removeOnFail: { age: 86400, count: 1000 },
        },
      }));
      await Promise.race([
        tasks.length === 1
          ? instance.queue.add(tasks[0].name, tasks[0].data, tasks[0].opts)
          : instance.queue.addBulk(tasks),
        new Promise<never>((_, reject) => {
          timer = setTimeout(
            () => reject(new Error("Media enqueue timeout")),
            timeoutMs,
          );
        }),
      ]);
    } catch {
      instance.retiring = true;
      this.retiring.add(instance);
      if (this.producers.get(queue) === instance) this.producers.delete(queue);
      throw new ServiceUnavailableException(
        "Không đưa được tệp vào hàng đợi kiểm tra.",
      );
    } finally {
      if (timer) clearTimeout(timer);
      instance.active--;
      if (instance.retiring && instance.active === 0) this.close(instance);
    }
  }
  onModuleDestroy() {
    for (const instance of this.producers.values()) this.close(instance);
    for (const instance of this.retiring) this.close(instance);
    this.producers.clear();
  }
}
