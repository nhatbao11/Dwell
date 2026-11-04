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
@Injectable()
export class ResetMailQueue implements OnModuleDestroy {
  private readonly logger = new Logger(ResetMailQueue.name);
  private queue?: Queue<EncryptedMailJob>;
  private producerConnection?: Redis;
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
  private getQueue() {
    if (!this.config.enabled) throw new ServiceUnavailableException();
    if (!this.queue) {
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
    return this.queue;
  }
  async enqueue(email: string): Promise<ResetMailPayload> {
    const payload: ResetMailPayload = {
      id: randomUUID(),
      email,
      token: randomBytes(32).toString("base64url"),
      requestedAt: Date.now(),
    };
    const digest = createHmac("sha256", this.config.key)
      .update(email)
      .digest("hex");
    try {
      await this.getQueue().add(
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
      return payload;
    } catch {
      throw new ServiceUnavailableException();
    }
  }
  async startWorker(process: (payload: ResetMailPayload) => Promise<void>) {
    if (!this.config.enabled)
      throw new Error("Enable mail before starting the worker.");
    if (this.worker) return;
    this.workerConnection = new Redis({
      ...this.config.connection(),
      maxRetriesPerRequest: null,
      enableOfflineQueue: true,
    });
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
    await this.queue?.close();
    for (const client of [this.producerConnection, this.workerConnection]) {
      if (client) {
        try {
          await client.quit();
        } catch {
          client.disconnect();
        }
      }
    }
  }
}
