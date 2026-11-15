import "reflect-metadata";
import assert from "node:assert/strict";
import { test } from "node:test";
import { randomUUID } from "node:crypto";
import { SubmissionsService } from "../dist/modules/listings/submissions.service.js";
import { validDraft } from "./listing-fixture.mjs";

async function fixture() {
  const ownerId = randomUUID();
  const assets = Array.from({ length: 6 }, (_, index) => ({
    id: randomUUID(),
    ownerId,
    name: `room-${index}.${index === 5 ? "mp4" : "webp"}`,
    kind: index === 5 ? "VIDEO" : "IMAGE",
    status: "READY",
    mediaKey: `media/${index}`,
    fingerprint: String(index),
    stagingKey: `staging/v2/${index}`,
    stagingDeletedAt: new Date(),
    expiresAt: new Date(Date.now() - 3600000),
  }));
  const input = {
    requestId: randomUUID(),
    version: 0,
    cover: 0,
    draft: await validDraft(),
    files: [],
    media: assets.map((asset, index) => ({
      assetId: asset.id,
      slot: index === 5 ? "video" : `photo-${index}`,
    })),
  };
  let reservations = 0;
  const tx = {
    $executeRaw: async () => {},
    listing: {
      create: async () => ({ id: randomUUID(), version: 0 }),
      update: async () => {},
    },
    listingRevision: {
      findUnique: async () => null,
      findFirst: async () => null,
      create: async () => {},
    },
    mediaAsset: {
      findMany: async ({ where }) =>
        assets.filter(
          (asset) =>
            asset.ownerId === where.ownerId && where.id.in.includes(asset.id),
        ),
    },
  };
  const service = new SubmissionsService(
    { listingRevision: tx.listingRevision, $transaction: async (fn) => fn(tx) },
    {
      reserveBatch: async () => {
        reservations++;
        return [];
      },
    },
    {},
    {},
    { locate: async () => ({ latitude: 10.8, longitude: 106.7 }) },
    {},
  );
  service.response = async () => ({ accepted: true });
  return { assets, input, ownerId, service, reservations: () => reservations };
}

test("a rejected background image names the file and requests correction at the media step", async () => {
  const f = await fixture();
  f.assets[2].status = "REJECTED";
  await assert.rejects(f.service.prepare(f.ownerId, f.input), (error) => {
    const payload = error.getResponse();
    assert.equal(payload.code, "SUBMISSION_MEDIA_INVALID");
    assert.match(
      payload.message,
      /room-2.webp.*không đạt yêu cầu xử lý.*bước 3/,
    );
    return true;
  });
  assert.equal(
    f.reservations(),
    0,
    "do not reserve more storage for an invalid submission",
  );
});

test("expired ready assets and unexpired processing uploads remain reusable without waiting", async () => {
  const f = await fixture();
  Object.assign(f.assets[5], {
    status: "PROCESSING",
    mediaKey: null,
    stagingDeletedAt: null,
    expiresAt: new Date(Date.now() + 3600000),
  });
  assert.deepEqual(await f.service.prepare(f.ownerId, f.input), {
    accepted: true,
  });
});

for (const [reason, change] of [
  [
    "expired",
    (asset) =>
      Object.assign(asset, {
        status: "PENDING",
        mediaKey: null,
        stagingDeletedAt: null,
      }),
  ],
  [
    "deleted staging",
    (asset) =>
      Object.assign(asset, {
        status: "PROCESSING",
        mediaKey: null,
        expiresAt: new Date(Date.now() + 3600000),
      }),
  ],
  [
    "wrong kind",
    (asset) => {
      asset.kind = "VIDEO";
    },
  ],
  [
    "foreign asset",
    (asset) => {
      asset.ownerId = randomUUID();
    },
  ],
]) {
  test(`invalid reused media: ${reason}`, async () => {
    const f = await fixture();
    change(f.assets[0]);
    await assert.rejects(
      f.service.prepare(f.ownerId, f.input),
      (error) => error.getResponse().code === "SUBMISSION_MEDIA_INVALID",
    );
    assert.equal(f.reservations(), 0);
  });
}

test("duplicate assets across photo slots report distinct-angle validation", async () => {
  const f = await fixture();
  f.input.media[1].assetId = f.input.media[0].assetId;
  await assert.rejects(
    f.service.prepare(f.ownerId, f.input),
    /Các góc ảnh phải khác nhau/,
  );
});
