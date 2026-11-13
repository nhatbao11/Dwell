import { Injectable } from "@nestjs/common";
import { createHash } from "node:crypto";
import { isIP } from "node:net";
import { AuthConfig } from "../../../config/auth.config.js";

export const RESET_TTL_MS = 15 * 60 * 1000;
export const RESET_QUEUE = "dwell-password-reset";
export const RESET_ACCEPTED =
  "Đã yêu cầu gửi liên kết. Vui lòng kiểm tra email.";

@Injectable()
export class PasswordResetConfig {
  readonly enabled = process.env.MAIL_ENABLED === "true";
  readonly key: Buffer;
  readonly redisUrl: string;
  readonly webOrigin: string;
  readonly smtpHost: string;
  readonly smtpPort: number;
  readonly smtpSecure: boolean;
  readonly smtpUser?: string;
  readonly smtpPassword?: string;
  readonly from: string;
  readonly logoUrl = process.env.MAIL_LOGO_URL || "";
  constructor(auth: AuthConfig) {
    // Domain-separated key encrypts queue payloads; no raw reset token is stored in Redis.
    this.key = createHash("sha256")
      .update("dwell-reset-mail-v1\0")
      .update(auth.refreshSecret)
      .digest();
    this.redisUrl = process.env.REDIS_URL || "";
    this.webOrigin = process.env.PASSWORD_RESET_WEB_ORIGIN || "";
    this.smtpHost = process.env.SMTP_HOST || "";
    this.smtpPort = Number(process.env.SMTP_PORT || "587");
    this.smtpSecure = process.env.SMTP_SECURE === "true";
    this.smtpUser = process.env.SMTP_USER || undefined;
    this.smtpPassword = process.env.SMTP_PASSWORD || undefined;
    this.from = process.env.MAIL_FROM || "";
    if (!this.enabled) return;
    try {
      const redis = new URL(this.redisUrl);
      if (!["redis:", "rediss:"].includes(redis.protocol)) throw new Error();
    } catch {
      throw new Error(
        "Mail queue configuration is invalid. Set REDIS_URL to a redis:// or rediss:// URL.",
      );
    }
  }
  assertSmtpReady() {
    try {
      if (this.logoUrl && new URL(this.logoUrl).protocol !== "https:")
        throw new Error();
      const origin = new URL(this.webOrigin);
      const localSmtp = ["localhost", "127.0.0.1", "::1"].includes(
        this.smtpHost,
      );
      if (
        origin.origin !== this.webOrigin ||
        !(
          origin.protocol === "https:" ||
          (origin.protocol === "http:" &&
            ["localhost", "127.0.0.1"].includes(origin.hostname))
        ) ||
        !this.smtpHost ||
        !Number.isInteger(this.smtpPort) ||
        this.smtpPort < 1 ||
        this.smtpPort > 65535 ||
        !this.from ||
        /[\r\n]/.test(this.from) ||
        Boolean(this.smtpUser) !== Boolean(this.smtpPassword) ||
        (!localSmtp && !this.smtpUser)
      )
        throw new Error();
    } catch {
      throw new Error(
        "Mail SMTP configuration is invalid. See apps/api/.env.example; do not log SMTP credentials.",
      );
    }
  }
  private baseConnection() {
    const url = new URL(this.redisUrl);
    const useTls =
      url.protocol === "rediss:" || url.hostname.endsWith(".upstash.io");
    return {
      host: url.hostname,
      port: Number(url.port || 6379),
      username: url.username ? decodeURIComponent(url.username) : undefined,
      password: url.password ? decodeURIComponent(url.password) : undefined,
      db: Number(url.pathname.slice(1) || 0),
      ...(useTls
        ? { tls: isIP(url.hostname) ? {} : { servername: url.hostname } }
        : {}),
    };
  }
  connection() {
    return {
      ...this.baseConnection(),
      connectTimeout: 3000,
      commandTimeout: 3500,
      maxRetriesPerRequest: 1,
      enableOfflineQueue: true,
      retryStrategy: (times: number) => (times <= 1 ? 200 : null),
    };
  }
  workerConnection() {
    return {
      ...this.baseConnection(),
      connectTimeout: 10000,
      maxRetriesPerRequest: null,
      enableOfflineQueue: true,
    };
  }
}
