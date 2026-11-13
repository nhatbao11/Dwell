import "reflect-metadata";
import assert from "node:assert/strict";
import { test } from "node:test";
import { randomUUID } from "node:crypto";
import { MediaService } from "../dist/modules/listings/media.service.js";
import { MediaQueueConfig } from "../dist/modules/listings/media-queue.config.js";
import {
  MediaJobQueue,
  IMAGE_QUEUE,
  MEDIA_QUEUE,
} from "../dist/modules/listings/media-job.queue.js";

test(
  "real Redis: 2 GB profile shares one processing slot across image and media queues",
  { skip: !process.env.TEST_MEDIA_REDIS_URL, timeout: 30000 },
  async () => {
    const url = new URL(process.env.TEST_MEDIA_REDIS_URL);
    assert.ok(["127.0.0.1", "localhost", "[::1]"].includes(url.hostname));
    const previousUrl = process.env.REDIS_URL;
    const previousCapacity = process.env.MEDIA_WORKER_CONCURRENCY;
    process.env.REDIS_URL = url.toString();
    process.env.MEDIA_WORKER_CONCURRENCY = "1";
    const config = new MediaQueueConfig();
    const jobs = new MediaJobQueue(config);
    const started = [];
    let releaseVideo;
    const videoGate = new Promise((resolve) => {
      releaseVideo = resolve;
    });
    const videoId = randomUUID(),
      imageId = randomUUID();
    const service = new MediaService(
      { mediaAsset: { findMany: async () => [] } },
      { assertReady() {} },
      config,
      jobs,
      { reconcile: async () => {}, assetFinished: async () => {} },
    );
    service.validate = async (id) => {
      started.push(id);
      if (id === videoId) await videoGate;
    };
    async function waitFor(condition) {
      const deadline = Date.now() + 5000;
      while (!(await condition())) {
        if (Date.now() >= deadline)
          throw new Error("Worker did not make progress");
        await new Promise((resolve) => setTimeout(resolve, 10));
      }
    }
    try {
      await service.startWorker();
      await jobs.enqueue(videoId, 3500, MEDIA_QUEUE);
      await waitFor(() => started.includes(videoId));
      await jobs.enqueue(imageId, 3500, IMAGE_QUEUE);
      // A fetched/active BullMQ job may still be waiting for our shared media slot.
      const { Queue } = await import("bullmq");
      const images = new Queue(IMAGE_QUEUE, {
        connection: config.workerConnection(),
      });
      try {
        await waitFor(async () => (await images.getActiveCount()) === 1);
        assert.equal(await images.getActiveCount(), 1);
        assert.deepEqual(started, [videoId]);
      } finally {
        await images.close();
      }
      releaseVideo();
      await waitFor(() => started.includes(imageId));
    } finally {
      releaseVideo();
      await service.onModuleDestroy();
      jobs.onModuleDestroy();
      if (previousUrl === undefined) delete process.env.REDIS_URL;
      else process.env.REDIS_URL = previousUrl;
      if (previousCapacity === undefined)
        delete process.env.MEDIA_WORKER_CONCURRENCY;
      else process.env.MEDIA_WORKER_CONCURRENCY = previousCapacity;
    }
  },
);

test(
  "real Redis: images run while a video is blocked, with a bounded two-image lane and immediate cleanup",
  {
    skip: !process.env.TEST_MEDIA_REDIS_URL,
    timeout: 30000,
  },
  async () => {
    const url = new URL(process.env.TEST_MEDIA_REDIS_URL);
    assert.ok(
      ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname),
      "Use a disposable loopback Redis only",
    );
    const before = process.env.REDIS_URL;
    process.env.REDIS_URL = url.toString();
    const config = new MediaQueueConfig(),
      jobs = new MediaJobQueue(config);
    let cleanupCalls = 0,
      images = 0,
      peak = 0;
    const started = new Set(),
      gates = new Map();
    const ids = Array.from({ length: 4 }, () => randomUUID());
    const service = new MediaService(
      {
        mediaAsset: {
          findMany: async () => {
            cleanupCalls++;
            return [];
          },
        },
      },
      { assertReady() {} },
      config,
      jobs,
      { reconcile: async () => {}, assetFinished: async () => {} },
    );
    service.validate = async (id) => {
      started.add(id);
      if (id !== ids[0]) {
        images++;
        peak = Math.max(peak, images);
      }
      await new Promise((resolve) => gates.set(id, resolve));
      if (id !== ids[0]) images--;
    };
    async function waitFor(condition) {
      const deadline = Date.now() + 5000;
      while (!condition()) {
        if (Date.now() >= deadline)
          throw new Error("Worker did not make progress");
        await new Promise((resolve) => setTimeout(resolve, 10));
      }
    }
    try {
      await service.startWorker();
      assert.equal(cleanupCalls, 1);
      await jobs.enqueue(ids[0], 3500, MEDIA_QUEUE);
      await waitFor(() => started.has(ids[0]));
      for (const id of ids.slice(1)) await jobs.enqueue(id, 3500, IMAGE_QUEUE);
      await waitFor(() => started.has(ids[1]) && started.has(ids[2]));
      assert.equal(
        started.has(ids[3]),
        false,
        "Third image must wait for a bounded slot",
      );
      assert.equal(peak, 2);
      gates.get(ids[1])();
      await waitFor(() => started.has(ids[3]));
      assert.equal(peak, 2);
    } finally {
      // Resolve any jobs already admitted, including a late one after a failed assertion.
      for (const resolve of gates.values()) resolve();
      service.validate = async () => {};
      await service.onModuleDestroy();
      jobs.onModuleDestroy();
      if (before === undefined) delete process.env.REDIS_URL;
      else process.env.REDIS_URL = before;
    }
  },
);
