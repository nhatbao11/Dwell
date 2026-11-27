import "reflect-metadata";
import assert from "node:assert/strict";
import { test } from "node:test";
import { plainToInstance } from "class-transformer";
import { validate } from "class-validator";
import { ListingDraftDto } from "../dist/modules/listings/listings.dto.js";
import {
  readDraft,
  storedDraft,
} from "../dist/modules/listings/listing-draft.js";
import { validateSubmission } from "../dist/modules/listings/listing-validation.js";
import { validateListingMedia } from "../dist/modules/listings/listing-media-validation.js";
import { PublicListingsService } from "../dist/modules/listings/public-listings.service.js";
import { validDraft } from "./listing-fixture.mjs";

function commercialDraft() {
  return {
    type: "Mặt bằng",
    province: "Thành phố Hồ Chí Minh",
    district: "",
    ward: "Phường Bến Thành",
    address: "96 Nguyễn Trãi",
    poster: "Chủ nhà",
    title: "Mặt bằng mặt tiền rộng rãi tại Bến Thành",
    area: "80",
    rent: "15000000",
    deposit: "",
    depositBasis: "Thỏa thuận",
    availability: "now",
    description:
      "Mặt bằng mặt tiền rộng thoáng, có lối đi riêng và thuận tiện mở cửa hàng kinh doanh.",
    contactName: "Chủ mặt bằng",
    phone: "0912345678",
    consent: true,
    mediaConsent: true,
    latitude: 10.7736,
    longitude: 106.6916,
    locationConfirmed: true,
  };
}

test("commercial API accepts abbreviated drafts without residential fields and preserves residential validation", async () => {
  const dto = plainToInstance(ListingDraftDto, commercialDraft());
  assert.deepEqual(
    await validate(dto, { whitelist: true, forbidNonWhitelisted: true }),
    [],
  );
  const draft = readDraft(dto);
  assert.doesNotThrow(() => validateSubmission(draft));
  assert.equal(draft.maxTenants, "");
  const stored = storedDraft({
    ...draft,
    maxTenants: "99",
    loft: "Có",
    loftArea: "10",
    smoking: "Không",
  });
  for (const field of ["maxTenants", "loft", "loftArea", "smoking"])
    assert.equal(Object.hasOwn(stored, field), false);
  assert.equal(Object.hasOwn(stored, "fees"), true);
  const residential = plainToInstance(ListingDraftDto, {
    ...commercialDraft(),
    type: "Phòng trọ",
  });
  assert.ok(
    (await validate(residential)).some(
      (error) => error.property === "maxTenants",
    ),
  );
  const residentialDraft = await validDraft();
  assert.doesNotThrow(() => validateSubmission(residentialDraft));
});

test("commercial submission rejects bad prices, unconfirmed deposit, short descriptions and missing consent", () => {
  for (const change of [
    { rent: "NaN" },
    { area: "0" },
    { depositBasis: "Số tiền cụ thể", deposit: "" },
    { minLease: "121" },
    { description: "Ngắn" },
    { phone: "abc" },
    { consent: false },
    { mediaConsent: false },
  ])
    assert.throws(() =>
      validateSubmission(readDraft({ ...commercialDraft(), ...change })),
    );
});

test("commercial media requires three photos, a real cover and unique slots; residential requires five photos and allows optional video", () => {
  assert.doesNotThrow(() =>
    validateListingMedia("Mặt bằng", ["photo-0", "photo-1", "photo-2"], 1),
  );
  assert.doesNotThrow(() =>
    validateListingMedia(
      "Mặt bằng",
      ["photo-0", "photo-1", "photo-2", "video"],
      0,
    ),
  );
  for (const [slots, cover] of [
    [["photo-0", "photo-1"], 0],
    [["photo-0", "photo-1", "photo-2"], 4],
    [["photo-0", "photo-1", "photo-2", "photo-2"], 0],
  ])
    assert.throws(() => validateListingMedia("Mặt bằng", slots, cover));
  assert.doesNotThrow(() =>
    validateListingMedia(
      "Phòng trọ",
      ["photo-0", "photo-1", "photo-2", "photo-3", "photo-4"],
      0,
    ),
  );
  assert.doesNotThrow(() =>
    validateListingMedia(
      "Phòng trọ",
      ["photo-0", "photo-1", "photo-2", "photo-3", "photo-4", "video"],
      0,
    ),
  );
  assert.throws(() =>
    validateListingMedia(
      "Phòng trọ",
      ["photo-0", "photo-1", "photo-2", "photo-3"],
      0,
    ),
  );
});

test("public commercial summaries use a distinct type, null occupancy and lease, and no residential photo captions", () => {
  const service = new PublicListingsService(
    {},
    { publicUrl: (key) => `https://media.example.test/${key}` },
  );
  const result = service.record({
    id: "listing",
    revision: 1,
    draft: storedDraft(readDraft(commercialDraft())),
    media: [0, 1, 2].map((i) => ({
      assetId: `asset-${i}`,
      slot: `photo-${i}`,
    })),
    cover: 2,
    submittedAt: new Date(),
  });
  assert.equal(result.property.propertyType, "COMMERCIAL_SPACE");
  assert.equal(result.maxTenants, null);
  assert.equal(result.minimumLeaseMonths, null);
  assert.equal(result.image.id, "asset-2");
  assert.equal(result.gallery.length, 3);
  assert.equal(result.video, null);
  assert.equal(result.furnishingDescription, null);
  assert.deepEqual(result.houseRules, []);
  assert.equal(result.depositAmount, null);
  assert.ok(
    result.gallery.every((photo) => photo.alt.endsWith("Mặt bằng cho thuê")),
  );
  assert.equal(JSON.stringify(result).includes("0912345678"), false);
  const [condition] = service.conditions({ propertyType: "COMMERCIAL_SPACE" });
  assert.match(
    condition.strings.join(""),
    /WHEN 'Mặt bằng' THEN 'COMMERCIAL_SPACE'/,
  );
});
