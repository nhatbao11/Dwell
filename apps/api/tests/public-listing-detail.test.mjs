import "reflect-metadata";
import assert from "node:assert/strict";
import { test } from "node:test";
import { PublicListingsService } from "../dist/modules/listings/public-listings.service.js";
import { validDraft } from "./listing-fixture.mjs";

test("public detail uses the published cover and current advertiser metadata including the publisher address while keeping contact masked", async () => {
  const draft = {
    ...(await validDraft()),
    phone: "0912345678",
    address: "123 Nguyễn Trãi",
    loft: "Có",
    loftArea: "8",
    curfew: "Có quy định giờ giấc",
    openTime: "05:00",
    closeTime: "23:00",
    curfewNote: "Báo trước nếu về muộn.",
    smoking: "Không hút thuốc trong căn nhà",
  };
  const row = {
    id: "e7ee9530-e101-4596-8a82-9426b5ebeda9",
    revision: 1,
    draft,
    media: Array.from({ length: 5 }, (_, i) => ({
      assetId: `photo-${i}`,
      slot: `photo-${i}`,
    })),
    cover: 2,
    submittedAt: new Date("2026-11-05T09:00:00Z"),
  };
  let visible = true;
  let calls = 0;
  const db = {
    $queryRaw: async () => {
      calls++;
      return calls === 1 || !visible
        ? visible
          ? [
              {
                revisionId: "revision",
                ownerCreatedAt: new Date("2026-03-01T00:00:00Z"),
                activeListingsCount: 2,
              },
            ]
          : []
        : [row];
    },
  };
  const service = new PublicListingsService(db, {
    publicUrl: (key) => `https://media.example.test/${key}`,
  });
  const result = await service.detail(row.id);
  assert.equal(result.gallery[0].id, "photo-2");
  assert.equal(result.image.src, result.gallery[0].src);
  assert.equal(result.gallery.length, 5);
  assert.equal(result.advertiser.maskedPhone, "091 xxx 678");
  assert.equal(result.advertiser.memberSince, "2026-03");
  assert.equal(result.advertiser.activeListingsCount, 2);
  assert.equal(result.bedroomDescription, "Gác lửng 8 m²");
  assert.ok(
    result.houseRules.includes("Hút thuốc: Không hút thuốc trong căn nhà"),
  );
  assert.ok(
    result.houseRules.some((rule) => rule.includes("Báo trước nếu về muộn.")),
  );
  assert.equal(result.paymentTerms, null, "never invents a payment period");
  assert.equal(result.foreignTenantsAllowed, null);
  assert.equal(result.areaImage, null);
  assert.equal(JSON.stringify(result).includes(draft.phone), false);
  assert.equal(result.property.addressLine, draft.address);
  const summary = service.record(row, false);
  assert.equal(
    summary.property.addressLine,
    draft.address,
    "listing cards include the published street address",
  );
  assert.equal("gallery" in summary, false, "summary omits the full gallery");
  assert.equal("houseRules" in summary, false, "summary omits detailed rules");
  assert.equal(
    "advertiser" in summary,
    false,
    "summary omits advertiser details",
  );
  assert.equal(JSON.stringify(summary).includes(draft.phone), false);
  visible = false;
  await assert.rejects(
    service.detail(row.id),
    (error) => error.getStatus() === 404,
    "cached media must not bypass publication visibility",
  );
});

test("villa and mansion public records and property filters keep their distinct types", async () => {
  const draft = await validDraft();
  const service = new PublicListingsService(
    {},
    { publicUrl: (key) => `https://media.example.test/${key}` },
  );
  for (const [type, propertyType] of [
    ["Villa", "VILLA"],
    ["Biệt thự", "MANSION"],
  ]) {
    const row = {
      id: "listing",
      revision: 1,
      draft: { ...draft, type, bedrooms: "6" },
      media: [{ assetId: "photo", slot: "photo-0" }],
      cover: 0,
      submittedAt: new Date(),
    };
    const detail = service.record(row);
    assert.equal(detail.property.propertyType, propertyType);
    assert.equal(detail.typeLabel, type);
    assert.equal(detail.bedroomDescription, "6 phòng ngủ");
    const filters = service.conditions({ propertyType });
    const sql = filters.map((filter) => filter.sql).join(" ");
    assert.ok(sql.includes(`WHEN '${type}' THEN '${propertyType}'`));
    assert.ok(filters.some((filter) => filter.values.includes(propertyType)));
  }
});
