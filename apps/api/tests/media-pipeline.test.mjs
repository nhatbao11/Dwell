import "reflect-metadata";
import assert from "node:assert/strict";
import { test } from "node:test";
import { Readable } from "node:stream";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { MediaJobQueue } from "../dist/modules/listings/media-job.queue.js";
import { StorageService } from "../dist/modules/listings/storage.service.js";
import { MediaService } from "../dist/modules/listings/media.service.js";
import { ListingsService } from "../dist/modules/listings/listings.service.js";

test("an enqueue timeout retires its producer without disconnecting another active enqueue", async () => {
  const jobs = new MediaJobQueue({});
  let finishSibling, failLate;
  let disconnectedA = 0,
    disconnectedB = 0,
    created = 0;
  const first = {
    active: 0,
    retiring: false,
    closed: false,
    client: {
      disconnect() {
        disconnectedA++;
      },
    },
    queue: {
      async close() {},
      add(_name, { id }) {
        return new Promise((resolve, reject) => {
          if (id === "slow") failLate = reject;
          else finishSibling = resolve;
        });
      },
    },
  };
  const second = {
    active: 0,
    retiring: false,
    closed: false,
    client: {
      disconnect() {
        disconnectedB++;
      },
    },
    queue: { async close() {}, async add() {} },
  };
  jobs.createProducer = () => (created++ === 0 ? first : second);
  const slow = jobs.enqueue("slow", 5);
  const sibling = jobs.enqueue("sibling", 500);
  await assert.rejects(slow, (e) => e.getStatus() === 503);
  assert.equal(
    disconnectedA,
    0,
    "a healthy sibling still owns this connection",
  );
  await jobs.enqueue("new", 100);
  assert.equal(created, 2);
  finishSibling();
  await sibling;
  assert.equal(disconnectedA, 1);
  assert.equal(disconnectedB, 0);
  failLate(new Error("late Redis failure"));
  jobs.onModuleDestroy();
  assert.equal(disconnectedB, 1);
});

test("streaming download verifies bytes and hash and rejects oversized or truncated objects", async () => {
  const directory = await mkdtemp(join(tmpdir(), "dwell-stream-"));
  try {
    const payload = Buffer.alloc(2 * 1024 * 1024, 42);
    const service = new StorageService({ assertReady() {} });
    let declared = payload.length,
      actual = payload;
    service.client = {
      async send() {
        return {
          ContentLength: declared,
          Body: Readable.from(
            (function* () {
              for (let i = 0; i < actual.length; i += 65536)
                yield actual.subarray(i, i + 65536);
            })(),
          ),
        };
      },
    };
    const target = join(directory, "input.mp4");
    assert.equal(
      await service.downloadToFile("test", payload.length, target),
      createHash("sha256").update(payload).digest("hex"),
    );
    assert.deepEqual(await readFile(target), payload);
    actual = Buffer.concat([payload, Buffer.from("excess")]);
    await assert.rejects(
      service.downloadToFile("test", declared, target),
      /Object too large/,
    );
    actual = payload.subarray(0, 1024);
    await assert.rejects(
      service.downloadToFile("test", declared, target),
      /Incomplete object/,
    );
    declared = 1;
    await assert.rejects(
      service.downloadToFile("test", payload.length, target),
      /Unexpected object size/,
    );
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("a 50-row moderation queue uses one snapshot query and describes each shared asset once", async () => {
  const calls = [];
  let descriptions = 0;
  const rows = Array.from({ length: 50 }, (_, i) => ({
    id: String(i),
    ownerId: "owner",
    owner: {
      id: "owner",
      fullName: "Owner",
      email: "test@example.com",
      phone: "0912345678",
    },
    revision: 1,
    submittedAt: new Date().toISOString(),
    status: "changes_requested",
    draft: {},
    media: [{ slot: "photo-0", assetId: "asset" }],
    cover: 0,
    checks: [],
    reason: "Cần sửa",
  }));
  const db = {
    async $queryRaw() {
      calls.push("snapshot");
      return [{ rows, counts: { changes_requested: 50 } }];
    },
    mediaAsset: {
      async findMany({ where }) {
        calls.push("media");
        assert.deepEqual(where.id.in, ["asset"]);
        return [{ id: "asset", ownerId: "owner", status: "REJECTED" }];
      },
    },
  };
  const service = new ListingsService(
    db,
    {
      async describe(a) {
        descriptions++;
        return { ...a, url: null };
      },
    },
    {},
  );
  const result = await service.queue({ page: 1, limit: 50 });
  assert.equal(result.data.length, 50);
  assert.deepEqual(calls, ["snapshot", "media"]);
  assert.equal(descriptions, 1);
  assert.ok(result.data.every((r) => r.assets[0].url === null));
});

test("owner pages reuse shared media descriptions within one request and do not cache visibility", async () => {
  let signs = 0,
    reads = 0;
  const now = new Date().toISOString();
  const row = {
    id: "one",
    ownerId: "owner",
    version: 1,
    draft: {},
    media: [{ assetId: "asset", slot: "photo-0" }],
    cover: 0,
    updatedAt: now,
    revision: null,
    publication: {
      revisionId: "revision",
      status: "ACTIVE",
      expiresAt: new Date(Date.now() + 3600000).toISOString(),
    },
  };
  const db = {
    async $queryRaw() {
      return [{ total: 2, rows: [row, { ...row, id: "two" }] }];
    },
    mediaAsset: {
      async findMany({ where }) {
        reads++;
        assert.deepEqual(where.id.in, ["asset"]);
        return [{ id: "asset", ownerId: "owner" }];
      },
    },
  };
  const service = new ListingsService(
    db,
    {
      async describe(a) {
        signs++;
        return { ...a, url: "signed" };
      },
    },
    {},
  );
  const result = await service.list("owner", { page: 1, limit: 20 });
  assert.equal(result.data.length, 2);
  assert.equal(result.data[0].state, "published");
  assert.equal(signs, 1);
  assert.equal(reads, 1);
  row.publication.status = "PAUSED";
  assert.equal(
    (await service.list("owner", { page: 1, limit: 20 })).data[0].state,
    "hidden",
  );
  assert.equal(
    signs,
    2,
    "request-local reuse must not retain authorization/visibility across requests",
  );
});

test("reused media bypasses global budget work; new grants still check and reserve under the global lock", async () => {
  const previous = process.env.REDIS_URL;
  process.env.REDIS_URL = "redis://127.0.0.1:1";
  let existing = { id: "asset", status: "PROCESSING" };
  const calls = [];
  const tx = {
    async $queryRaw(query) {
      if (query.join("").includes("COALESCE")) {
        calls.push("budget");
        return [{ bytes: 0n }];
      }
      calls.push("owner-lock");
      return [];
    },
    async $executeRaw() {
      calls.push("budget-lock");
    },
    mediaAsset: {
      async findFirst() {
        return existing;
      },
      async aggregate() {
        calls.push("daily-quota");
        return { _count: { _all: 0 }, _sum: { size: 0 } };
      },
      async create({ data }) {
        calls.push("reserve");
        return { ...data, id: "new", status: "PENDING" };
      },
    },
  };
  const service = new MediaService(
    { $transaction: (callback) => callback(tx) },
    {
      assertReady() {},
      async uploadUrl() {
        return "signed";
      },
    },
    {},
  );
  const input = {
    fingerprint: "a".repeat(64),
    mime: "image/jpeg",
    size: 1024,
    name: "test.jpg",
  };
  try {
    assert.equal((await service.create("owner", input)).existing, true);
    assert.deepEqual(calls, ["owner-lock"]);
    existing = null;
    calls.length = 0;
    await service.create("owner", input);
    assert.deepEqual(calls, [
      "owner-lock",
      "daily-quota",
      "budget-lock",
      "budget",
      "reserve",
    ]);
  } finally {
    if (previous === undefined) delete process.env.REDIS_URL;
    else process.env.REDIS_URL = previous;
  }
});

test("storage reads source and writes optimized media in the same bucket with cacheable output", async () => {
  const payload = Buffer.from("source");
  const calls = [];
  const storage = new StorageService({
    bucket: "single-bucket",
    assertReady() {},
    publicUrl: (key) => `https://media.test/${key}`,
  });
  storage.client = {
    async send(command) {
      calls.push(command);
      if (command.constructor.name === "GetObjectCommand")
        return {
          ContentLength: payload.length,
          Body: Readable.from([payload]),
        };
      return {};
    },
  };
  assert.deepEqual(
    await storage.download("staging/v2/source", payload.length),
    payload,
  );
  await storage.put("media/asset.webp", Buffer.from("optimized"), "image/webp");
  await storage.remove("staging/v2/source");
  assert.deepEqual(
    calls.map((c) => c.constructor.name),
    ["GetObjectCommand", "PutObjectCommand", "DeleteObjectCommand"],
  );
  assert.ok(calls.every((c) => c.input.Bucket === "single-bucket"));
  assert.equal(calls[1].input.Key, "media/asset.webp");
  assert.equal(
    calls[1].input.CacheControl,
    "public, max-age=86400, s-maxage=604800, immutable",
  );
});

test("phone photos: accept up to 20 MiB and reject oversized grants before touching DB", async () => {
  let size;
  const service = new MediaService(
    { $transaction: async () => ({ id: "existing", status: "PROCESSING" }) },
    { assertReady() {} },
    {},
  );
  const input = {
    name: "phone.jpg",
    mime: "image/jpeg",
    fingerprint: "a".repeat(64),
  };
  for (size of [15 * 1024 * 1024, 20 * 1024 * 1024])
    assert.equal(
      (await service.create("owner", { ...input, size })).existing,
      true,
    );
  await assert.rejects(
    service.create("owner", { ...input, size: 20 * 1024 * 1024 + 1 }),
    (error) => error.getStatus() === 400,
  );
});

test("phone photos: real decoding accepts 800x450 in either orientation without enlarging and rejects smaller inputs", async () => {
  const { default: sharp } = await import("sharp");
  for (const [width, height, valid] of [
    [800, 450, true],
    [450, 800, true],
    [799, 450, false],
    [800, 449, false],
  ]) {
    const source = await sharp({
      create: { width, height, channels: 3, background: "#b0c0d0" },
    })
      .jpeg()
      .toBuffer();
    const asset = {
      id: "image",
      status: "PENDING",
      kind: "IMAGE",
      mime: "image/jpeg",
      size: source.length,
      fingerprint: createHash("sha256").update(source).digest("hex"),
      stagingKey: "staging/v2/images/test",
      expiresAt: new Date(Date.now() + 60000),
    };
    let writes = 0;
    const service = new MediaService(
      {
        mediaAsset: {
          findUnique: async () => ({ ...asset }),
          update: async ({ data }) => {
            Object.assign(asset, data);
            return asset;
          },
        },
      },
      {
        download: async () => source,
        put: async (_key, buffer) => {
          writes++;
          const metadata = await sharp(buffer).metadata();
          assert.ok(metadata.width <= width && metadata.height <= height);
        },
        remove: async () => {},
      },
      {},
    );
    await service.validate(asset.id);
    assert.equal(
      asset.status,
      valid ? "READY" : "REJECTED",
      `${width}x${height}`,
    );
    assert.equal(writes, valid ? 2 : 0);
  }
});
