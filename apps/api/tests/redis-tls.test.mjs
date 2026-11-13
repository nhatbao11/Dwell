import "reflect-metadata";
import assert from "node:assert/strict";
import { test } from "node:test";
import { MediaQueueConfig } from "../dist/modules/listings/media-queue.config.js";
import { PasswordResetConfig } from "../dist/modules/auth/password-reset/password-reset.config.js";

test("Redis IP certificates omit DNS SNI while keeping TLS verification enabled", () => {
  const previous = process.env.REDIS_URL;
  try {
    for (const [url, tls] of [
      ["rediss://default:password@127.0.0.1:6380/0", {}],
      [
        "rediss://default:password@queue.example.com:6380/0",
        { servername: "queue.example.com" },
      ],
      ["redis://default:password@redis:6379/0", undefined],
    ]) {
      process.env.REDIS_URL = url;
      const media = new MediaQueueConfig();
      const mail = new PasswordResetConfig({
        refreshSecret: "test-only-secret",
      });
      for (const config of [media, mail]) {
        assert.deepEqual(config.connection().tls, tls);
        assert.deepEqual(config.workerConnection().tls, tls);
        assert.notEqual(config.connection().tls?.rejectUnauthorized, false);
      }
    }
  } finally {
    if (previous === undefined) delete process.env.REDIS_URL;
    else process.env.REDIS_URL = previous;
  }
});
