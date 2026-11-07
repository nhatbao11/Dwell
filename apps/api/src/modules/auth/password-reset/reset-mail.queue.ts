import { Redis } from "ioredis";
import {
  Injectable,
  Logger,
  ServiceUnavailableException,
  type OnModuleDestroy,
} from "@nestjs/common";
import {
  createCipheriv,
  createDecipheriv,
  createHmac,
  randomBytes,
  randomUUID,
} from "node:crypto";
import { Queue, Worker, type Job } from "bullmq";
import { PasswordResetConfig, RESET_QUEUE } from "./password-reset.config.js";
export interface ResetMailPayload {
  id: string;
  email: string;
  token: string;
  requestedAt: number;
}
interface EncryptedMailJob {
  sealed: string;
}

export function sealMail(payload: ResetMailPayload, key: Buffer): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const ciphertext = Buffer.concat([
    cipher.update(JSON.stringify(payload), "utf8"),
    cipher.final(),
  ]);
  return Buffer.concat([iv, cipher.getAuthTag(), ciphertext]).toString(
    "base64url",
  );
}
export function openMail(sealed: string, key: Buffer): ResetMailPayload {
  const data = Buffer.from(sealed, "base64url");
  const cipher = createDecipheriv("aes-256-gcm", key, data.subarray(0, 12));
  cipher.setAuthTag(data.subarray(12, 28));
  const value: unknown = JSON.parse(
    Buffer.concat([cipher.update(data.subarray(28)), cipher.final()]).toString(
      "utf8",
    ),
  );
  if (!value || typeof value !== "object") throw new Error("Invalid mail job");
  const job = value as Partial<ResetMailPayload>;
  if (
    typeof job.id !== "string" ||
    typeof job.email !== "string" ||
    typeof job.token !== "string" ||
    typeof job.requestedAt !== "number"
  )
    throw new Error("Invalid mail job");
  return job as ResetMailPayload;
}
interface ProducerInstance {
  queue: Queue<EncryptedMailJob>;
  client: Redis;
  activeCount: number;
  retiring: boolean;
  closed: boolean;
}

@Injectable()
export class ResetMailQueue implements OnModuleDestroy {
  private readonly logger = new Logger(ResetMailQueue.name);
  private queue?: Queue<EncryptedMailJob>;
  private producerConnection?: Redis;
  private producer?: ProducerInstance;
  private readonly retiringProducers = new Set<ProducerInstance>();
  private workerConnection?: Redis;
  private lastWarning = 0;
  private warn(message: string) {
    if (Date.now() - this.lastWarning > 30000) {
      this.lastWarning = Date.now();
      this.logger.warn(message);
    }
  }
  private worker?: Worker<EncryptedMailJob>;
  constructor(private readonly config: PasswordResetConfig) {}
  private getProducer(): ProducerInstance {
    if (!this.config.enabled) throw new ServiceUnavailableException();
    if (!this.producer) {
      if (!this.queue || !this.producerConnection) {
        this.producerConnection = new Redis(this.config.connection());
        this.producerConnection.on("error", () =>
          this.warn("Mail queue connection is unavailable."),
        );
        this.queue = new Queue<EncryptedMailJob>(RESET_QUEUE, {
          connection: this.producerConnection,
        });
        this.queue.on("error", () =>
          this.warn("Mail queue is unavailable; connection details omitted."),
        );
      }
      this.producer = {
        queue: this.queue,
        client: this.producerConnection,
        activeCount: 0,
        retiring: false,
        closed: false,
      };
    }
    return this.producer;
  }
  private closeProducer(instance: ProducerInstance) {
    if (instance.closed) return;
    instance.closed = true;
    this.retiringProducers.delete(instance);
    if (this.producer === instance) {
      this.producer = undefined;
      this.queue = undefined;
      this.producerConnection = undefined;
    }
    // Synchronously flush offlineQueue and destroy the socket so timed-out commands never fire later.
    instance.client?.disconnect();
    void instance.queue?.close().catch(() => undefined);
  }
  private retireProducer(instance: ProducerInstance) {
    if (instance.closed) return;
    instance.retiring = true;
    if (this.producer === instance) {
      this.producer = undefined;
      this.queue = undefined;
      this.producerConnection = undefined;
    }
    if (instance.activeCount === 0 || instance.client?.status !== "ready") {
      this.closeProducer(instance);
    } else {
      this.retiringProducers.add(instance);
    }
  }
  async enqueue(email: string, timeoutMs = 3500): Promise<void> {
    const payload = {
      id: randomUUID(),
      email,
      token: randomBytes(32).toString("base64url"),
      requestedAt: Date.now(),
    };
    const digest = createHmac("sha256", this.config.key)
      .update(email)
      .digest("hex");
    const instance = this.getProducer();
    instance.activeCount++;
    let timer: NodeJS.Timeout | undefined;
    let faulted = false;
    try {
      const addPromise = instance.queue.add(
        "reset-password",
        { sealed: sealMail(payload, this.config.key) },
        {
          jobId: `reset-${digest}-${Math.floor(payload.requestedAt / 60000)}`,
          attempts: 3,
          backoff: { type: "exponential", delay: 5000 },
          removeOnComplete: { age: 3600, count: 1000 },
          removeOnFail: { age: 86400, count: 1000 },
        },
      );
      addPromise.catch(() => undefined);
      const timeoutPromise = new Promise<never>((_, reject) => {
        timer = setTimeout(
          () => reject(new Error("Mail queue enqueue timed out")),
          timeoutMs,
        );
      });
      await Promise.race([addPromise, timeoutPromise]);
    } catch {
      faulted = true;
      throw new ServiceUnavailableException();
    } finally {
      if (timer) clearTimeout(timer);
      instance.activeCount = Math.max(0, instance.activeCount - 1);
      if (faulted) {
        this.retireProducer(instance);
      } else if (instance.retiring && instance.activeCount === 0) {
        this.closeProducer(instance);
      }
    }
  }
  async startWorker(process: (payload: ResetMailPayload) => Promise<void>) {
    if (!this.config.enabled)
      throw new Error("Enable mail before starting the worker.");
    this.config.assertSmtpReady();
    if (this.worker) return;
    this.workerConnection = new Redis(this.config.workerConnection());
    this.workerConnection.on("error", () =>
      this.warn("Mail worker connection is unavailable."),
    );
    this.worker = new Worker<EncryptedMailJob>(
      RESET_QUEUE,
      async (job: Job<EncryptedMailJob>) => {
        try {
          await process(openMail(job.data.sealed, this.config.key));
        } catch {
          throw new Error(
            "Reset email delivery failed; sensitive details omitted.",
          );
        }
      },
      {
        connection: this.workerConnection,
        concurrency: 2,
        drainDelay: 30,
        stalledInterval: 300000,
      },
    );
    this.worker.on("error", () =>
      this.warn("Mail worker connection failed; sensitive details omitted."),
    );
    this.worker.on("failed", () =>
      this.warn(
        "Reset email job failed. Check mail provider and retry status.",
      ),
    );
    await this.worker.waitUntilReady();
  }
  async onModuleDestroy() {
    await this.worker?.close();
    const allProducers = new Set<ProducerInstance>(this.retiringProducers);
    if (this.producer) allProducers.add(this.producer);
    for (const instance of allProducers) {
      this.closeProducer(instance);
    }
    if (this.workerConnection) {
      try {
        await this.workerConnection.quit();
      } catch {
        this.workerConnection.disconnect();
      }
    }
  }
}
