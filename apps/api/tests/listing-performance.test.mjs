import "reflect-metadata";
import assert from "node:assert/strict";
import { test } from "node:test";
import { ReadCache } from "../dist/modules/listings/read-cache.js";
import { PublicListingsService } from "../dist/modules/listings/public-listings.service.js";
import { MediaService } from "../dist/modules/listings/media.service.js";
import {
  IMAGE_QUEUE,
  MEDIA_QUEUE,
} from "../dist/modules/listings/media-job.queue.js";

test("read cache collapses a burst and retries failed reads instead of caching errors", async () => {
  const cache = new ReadCache(2);
  let calls = 0;
  const load = async () => {
    calls++;
    await new Promise((r) => setTimeout(r, 5));
    return 42;
  };
  assert.deepEqual(
    await Promise.all(
      Array.from({ length: 100 }, () => cache.read("key", 100, load)),
    ),
    Array(100).fill(42),
  );
  assert.equal(calls, 1);
  await assert.rejects(
    cache.read("failure", 100, async () => {
      throw new Error("DB unavailable");
    }),
  );
  assert.equal(await cache.read("failure", 100, async () => 7), 7);
});

test("a cached revision never bypasses live public visibility, and a new revision gets new content", async () => {
  let visible = true,
    revision = "revision-1",
    payloadReads = 0,
    checks = 0;
  const service = new PublicListingsService(
    {
      async $queryRaw(query) {
        if (query.sql.includes('AS "revisionId"')) {
          checks++;
          return visible ? [{ revisionId: revision }] : [];
        }
        payloadReads++;
        return [{ id: "listing", revision, submittedAt: new Date() }];
      },
    },
    {},
  );
  service.record = (row) => row;
  await service.detail("listing");
  await service.detail("listing");
  assert.equal(payloadReads, 1);
  visible = false;
  await assert.rejects(
    service.detail("listing"),
    (error) => error.getStatus() === 404,
  );
  visible = true;
  revision = "revision-2";
  assert.equal((await service.detail("listing")).revision, revision);
  assert.equal(payloadReads, 2);
  assert.equal(checks, 4);
});

test("completed image uploads use their stable image lane; existing grants retain their queue", async () => {
  let stagingKey = "staging/v2/images/owner/file";
  const queues = [];
  const media = new MediaService(
    {
      mediaAsset: {
        findFirst: async () => ({
          id: "asset",
          status: "PENDING",
          stagingKey,
          expiresAt: new Date(Date.now() + 60000),
        }),
      },
    },
    {},
    {},
    {
      enqueue: async (_id, _timeout, queue) => {
        queues.push(queue);
      },
    },
  );
  await media.complete("owner", "asset");
  stagingKey = "staging/v2/owner/old-image";
  await media.complete("owner", "asset");
  assert.deepEqual(queues, [IMAGE_QUEUE, MEDIA_QUEUE]);
});
