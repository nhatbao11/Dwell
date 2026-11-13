import { Injectable, ServiceUnavailableException } from "@nestjs/common";
import { isIP } from "node:net";

@Injectable()
export class MediaQueueConfig {
  private options() {
    const raw = process.env.REDIS_URL;
    if (!raw)
      throw new ServiceUnavailableException("REDIS_URL chưa được cấu hình.");
    const url = new URL(raw);
    if (!["redis:", "rediss:"].includes(url.protocol))
      throw new ServiceUnavailableException("REDIS_URL không hợp lệ.");
    return {
      host: url.hostname,
      port: Number(url.port || 6379),
      db: Number(url.pathname.slice(1) || 0),
      username: url.username ? decodeURIComponent(url.username) : undefined,
      password: url.password ? decodeURIComponent(url.password) : undefined,
      ...(url.protocol === "rediss:" || url.hostname.endsWith(".upstash.io")
        ? { tls: isIP(url.hostname) ? {} : { servername: url.hostname } }
        : {}),
    };
  }
  connection() {
    return {
      ...this.options(),
      connectTimeout: 3000,
      commandTimeout: 3500,
      maxRetriesPerRequest: 1,
      enableOfflineQueue: true,
      retryStrategy: (times: number) => (times <= 1 ? 200 : null),
    };
  }
  workerConnection() {
    return {
      ...this.options(),
      connectTimeout: 10000,
      maxRetriesPerRequest: null,
      enableOfflineQueue: true,
    };
  }
}
