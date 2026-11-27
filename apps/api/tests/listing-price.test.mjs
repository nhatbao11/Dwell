import "reflect-metadata";
import assert from "node:assert/strict";
import { test } from "node:test";
import { randomUUID } from "node:crypto";
import { plainToInstance } from "class-transformer";
import { validate } from "class-validator";
import { PrepareSubmissionDto } from "../dist/modules/listings/listings.dto.js";
import { validateSubmission } from "../dist/modules/listings/listing-validation.js";
import { PublicListingsService } from "../dist/modules/listings/public-listings.service.js";
import { validDraft } from "./listing-fixture.mjs";

test("free-text rent passes submission validation and public prices remain null with their label", async () => {
  const base = await validDraft();
  const service = new PublicListingsService(
    {},
    { publicUrl: (key) => `https://media.example.test/${key}` },
  );
  for (const rent of ["Thương lượng", "Liên hệ", "Giá thỏa thuận"]) {
    const draft = { ...base, rent };
    assert.doesNotThrow(() => validateSubmission(draft));
    const summary = service.record(
      {
        id: "listing",
        revision: 1,
        draft,
        cover: 0,
        media: [{ slot: "photo-0", assetId: randomUUID() }],
        submittedAt: new Date(),
      },
      false,
    );
    assert.equal(summary.basePriceMonthly, null);
    assert.equal(summary.priceLabel, rent);
  }
  for (const rent of ["", "0", "-1", "1.5", "100000000001", "x".repeat(101)]) {
    assert.throws(() => validateSubmission({ ...base, rent }));
  }
});

test("prepare DTO accepts one asset in multiple slots but still rejects duplicate slots", async () => {
  const assetId = randomUUID();
  const body = {
    requestId: randomUUID(),
    version: 0,
    draft: { ...(await validDraft()), rent: "Thương lượng" },
    files: [],
    cover: 0,
    media: [
      { slot: "photo-0", assetId },
      { slot: "extra-0", assetId },
    ],
  };
  assert.deepEqual(
    await validate(plainToInstance(PrepareSubmissionDto, body), {
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
    [],
  );
  const invalid = { ...body, media: [body.media[0], body.media[0]] };
  assert.ok(
    (await validate(plainToInstance(PrepareSubmissionDto, invalid))).length > 0,
  );
});

test("price filters and sorts safely ignore textual rents instead of casting them to numeric", () => {
  const service = new PublicListingsService({}, {});
  const conditions = service.conditions({
    minPrice: 1000000,
    maxPrice: 5000000,
  });
  assert.ok(
    conditions.some(
      (part) =>
        part.sql.includes("CASE WHEN") && part.sql.includes("ELSE NULL END"),
    ),
  );
});

test("repeated gallery assets retain unique public photo identifiers", async () => {
  const draft = await validDraft();
  const service = new PublicListingsService(
    {},
    { publicUrl: (key) => `https://media.example.test/${key}` },
  );
  const assetId = randomUUID();
  const detail = service.record({
    id: "listing",
    revision: 1,
    draft,
    cover: 0,
    media: [
      { slot: "photo-0", assetId },
      { slot: "extra-0", assetId },
    ],
    submittedAt: new Date(),
  });
  assert.equal(detail.gallery.length, 2);
  assert.equal(new Set(detail.gallery.map((photo) => photo.id)).size, 2);
});
