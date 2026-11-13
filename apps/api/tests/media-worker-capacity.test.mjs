import assert from "node:assert/strict";
import { test } from "node:test";
import { MediaWorkerCapacity } from "../dist/modules/listings/media-worker-capacity.js";

test("one shared slot serializes image and video work and releases after failure", async () => {
  const capacity = new MediaWorkerCapacity("1");
  const order = [];
  let release;
  const gate = new Promise((resolve) => {
    release = resolve;
  });
  const video = capacity.run(async () => {
    order.push("video");
    await gate;
    throw new Error("failed video");
  });
  const failed = assert.rejects(video, /failed video/);
  const image = capacity.run(async () => {
    order.push("image");
  });
  const secondImage = capacity.run(async () => {
    order.push("second image");
  });
  await Promise.resolve();
  assert.deepEqual(order, ["video"]);
  release();
  await Promise.all([failed, image, secondImage]);
  assert.deepEqual(order, ["video", "image", "second image"]);
  assert.equal(await capacity.run(async () => 42), 42);
});

test("capacity defaults to existing three slots and rejects invalid settings", () => {
  assert.equal(new MediaWorkerCapacity("3").limit, 3);
  for (const value of ["", "0", "4", "1.5", "invalid"])
    assert.throws(() => new MediaWorkerCapacity(value), /integer from 1 to 3/);
});
