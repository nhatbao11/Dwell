import "reflect-metadata";
import assert from "node:assert/strict";
import { test } from "node:test";
import { createHash } from "node:crypto";
import sharp from "sharp";
import { MediaService } from "../dist/modules/listings/media.service.js";

async function validateImage(bytes, overrides = {}) {
  const asset = {
    id: "image",
    ownerId: "owner",
    kind: "IMAGE",
    name: "room.webp",
    mime: "image/webp",
    size: bytes.length,
    status: "PENDING",
    fingerprint: createHash("sha256").update(bytes).digest("hex"),
    stagingKey: "staging/v2/images/owner/image",
    expiresAt: new Date(Date.now() + 3600000),
    ...overrides,
  };
  const outputs = [],
    removed = [];
  const service = new MediaService(
    {
      mediaAsset: {
        findUnique: async () => ({ ...asset }),
        update: async ({ data }) => Object.assign(asset, data),
      },
    },
    {
      download: async (_key, size) => {
        assert.equal(size, bytes.length);
        return bytes;
      },
      put: async (key, body, mime) => outputs.push({ key, body, mime }),
      remove: async (key) => removed.push(key),
    },
    {},
    {},
    {},
  );
  await service.validate(asset.id);
  return { asset, outputs, removed };
}

for (const format of ["jpeg", "png", "webp"]) {
  test(`valid ${format} image accepts despite filename/MIME mismatch and publishes encoded WebP`, async () => {
    const bytes = await sharp({
      create: { width: 1024, height: 768, channels: 3, background: "#193158" },
    })
      .toFormat(format)
      .toBuffer();
    const { asset, outputs, removed } = await validateImage(bytes, {
      name: "room.png",
      mime: format === "png" ? "image/jpeg" : "image/png",
    });
    assert.equal(asset.status, "READY");
    assert.equal(asset.width, 1024);
    assert.equal(asset.height, 768);
    assert.equal(outputs.length, 2);
    for (const output of outputs) {
      assert.equal(output.mime, "image/webp");
      assert.equal((await sharp(output.body).metadata()).format, "webp");
    }
    assert.deepEqual(removed, [asset.stagingKey]);
  });
}

test("JPEG bytes with the exact failing image/webp declaration are accepted", async () => {
  const bytes = await sharp({
    create: { width: 1024, height: 768, channels: 3, background: "#eee" },
  })
    .jpeg()
    .toBuffer();
  assert.equal((await validateImage(bytes)).asset.status, "READY");
});

for (const [name, bytes] of [
  ["text disguised as WebP", Buffer.from("This is not an image")],
  [
    "SVG disguised as WebP",
    Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>',
    ),
  ],
  [
    "corrupt JPEG",
    Buffer.from([
      0xff,
      0xd8,
      0xff,
      0xe0,
      0x00,
      0x10,
      ...Buffer.from("JFIF\\0"),
      ...new Array(16).fill(0),
    ]),
  ],
]) {
  test(`${name} still rejects without publishing`, async () => {
    const { asset, outputs } = await validateImage(bytes);
    assert.equal(asset.status, "REJECTED");
    assert.deepEqual(outputs, []);
  });
}

test("an altered image whose fingerprint no longer matches still rejects", async () => {
  const bytes = await sharp({
    create: { width: 20, height: 20, channels: 3, background: "#eee" },
  })
    .jpeg()
    .toBuffer();
  const { asset, outputs } = await validateImage(bytes, {
    fingerprint: "wrong",
  });
  assert.equal(asset.status, "REJECTED");
  assert.deepEqual(outputs, []);
});
