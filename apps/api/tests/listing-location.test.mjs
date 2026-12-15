import "reflect-metadata";
import { test } from "node:test";
import assert from "node:assert/strict";
import { GeocodingService } from "../dist/modules/listings/geocoding.service.js";
import {
  AdministrativeUnitsService,
  containsPoint,
} from "../dist/modules/listings/administrative-units.service.js";
import {
  storedDraft,
  readDraft,
} from "../dist/modules/listings/listing-draft.js";
import { validateSubmission } from "../dist/modules/listings/listing-validation.js";
import { validDraft } from "./listing-fixture.mjs";

const province = "Thành phố Hồ Chí Minh",
  ward = "Phường Bến Thành";
const square = (
  code,
  minX = 106.68,
  minY = 10.76,
  maxX = 106.71,
  maxY = 10.79,
) => ({
  properties: { code },
  geometry: {
    type: "Polygon",
    coordinates: [
      [
        [minX, minY],
        [maxX, minY],
        [maxX, maxY],
        [minX, maxY],
        [minX, minY],
      ],
    ],
  },
});
const geocoder = (
  name = "96 Nguyễn Trãi",
  coordinates = [106.6915, 10.7735],
  feature_type = "address",
) => ({
  features: [
    {
      geometry: { coordinates },
      properties: {
        type: feature_type === "address" ? "house" : "street",
        name:
          feature_type === "address"
            ? "POI label must not be used as address"
            : "Nguyễn Trãi",
        housenumber:
          feature_type === "address" ? name.split(" ")[0] : undefined,
        street: "Nguyễn Trãi",
        countrycode: "VN",
        district: "Old ward label",
      },
    },
  ],
});

function setup(t) {
  const admin = new AdministrativeUnitsService();
  const code = admin.pair(province, ward).ward.code;
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url) => {
    const u = new URL(url);
    calls.push(u);
    return u.hostname === "www.tinhthanhpho.com"
      ? Response.json({ features: [square(code)] })
      : Response.json(geocoder());
  });
  return { admin, service: new GeocodingService(admin), calls, code };
}
test("catalog covers all 34 provinces and 3321 current wards, rejects cross-province and old wards", () => {
  const admin = new AdministrativeUnitsService();
  const provinces = admin.list();
  assert.equal(provinces.length, 34);
  const wards = provinces.flatMap((p) => admin.list(p.code));
  assert.equal(wards.length, 3321);
  assert.equal(new Set(wards.map((w) => w.code)).size, 3321);
  assert.ok(wards.every((w) => w.provinceCode && w.name && w.code));
  assert.throws(() => admin.pair(province, "Phường 25"));
  assert.throws(() => admin.pair("Thành phố Hà Nội", ward));
  assert.throws(() => admin.list("999"));
});
test("submission requires the two-level province and ward but accepts an empty legacy district", async () => {
  const draft = await validDraft();
  assert.doesNotThrow(() => validateSubmission(draft));
  assert.throws(
    () => validateSubmission({ ...draft, province: "" }),
    (error) => error.response.code === "LISTING_INCOMPLETE",
  );
});
test("polygon checks support holes and multiple islands", () => {
  const feature = square("1", 0, 0, 10, 10);
  feature.geometry.coordinates.push([
    [3, 3],
    [7, 3],
    [7, 7],
    [3, 7],
    [3, 3],
  ]);
  assert.equal(containsPoint(feature, 1, 1), true);
  assert.equal(containsPoint(feature, 5, 5), false);
  assert.equal(containsPoint(feature, 20, 20), false);
  assert.equal(
    containsPoint(
      {
        properties: { code: "1" },
        geometry: {
          type: "MultiPolygon",
          coordinates: [
            square("1", 0, 0, 2, 2).geometry.coordinates,
            square("1", 10, 10, 12, 12).geometry.coordinates,
          ],
        },
      },
      11,
      11,
    ),
    true,
  );
});
test("reverse resolves current administrative areas and preserves the exact owner pin without Photon", async (t) => {
  const { service, calls } = setup(t);
  const query = { mode: "reverse", latitude: 10.7736, longitude: 106.6916 };
  const result = await service.resolve(query);
  assert.equal(result.latitude, query.latitude);
  assert.equal(result.longitude, query.longitude);
  assert.equal(result.province, province);
  assert.equal(result.ward, ward);
  assert.equal(result.district, "");
  assert.deepEqual(await service.resolve(query), result);
  assert.equal(
    calls.filter((u) => u.hostname === "photon.komoot.io").length,
    0,
  );
  assert.equal(result.address, "");
  assert.equal(result.precision, "area");
});
test("confirmation and submission enforce address, ward boundary and owner consent without a geocoder", async (t) => {
  const { service, calls } = setup(t);
  const draft = {
    ...(await validDraft()),
    province,
    ward,
    district: "",
    address: "96/12 Hẻm chưa có trên bản đồ",
    latitude: 10.7736,
    longitude: 106.6916,
    locationConfirmed: true,
  };
  const result = await service.resolve({ mode: "verify", ...draft });
  assert.equal(result.address, draft.address);
  assert.equal(result.precision, "area");
  await assert.rejects(
    service.resolve({ mode: "verify", ...draft, address: "" }),
  );
  assert.deepEqual(await service.locate(draft), {
    latitude: draft.latitude,
    longitude: draft.longitude,
  });
  assert.equal(
    calls.filter((u) => u.hostname === "photon.komoot.io").length,
    0,
    "confirmation and submission do not depend on Photon address coverage",
  );
  for (const change of [
    { address: "" },
    { ward: "Phường 25" },
    { locationConfirmed: false },
    { latitude: 0 },
    { longitude: 107 },
    { latitude: 10.9 },
  ])
    await assert.rejects(service.locate({ ...draft, ...change }));
});
test("forward suggestions reject a wrong road, house number, missing results and provider failure", async (t) => {
  const { code } = setup(t);
  const query = { mode: "forward", province, ward, address: "96 Nguyễn Trãi" };
  for (const response of [
    geocoder("98 Nguyễn Trãi"),
    geocoder("96 Nguyễn Trãi", [107, 11]),
    { features: [] },
  ]) {
    globalThis.fetch.mock.mockImplementation(async (url) =>
      new URL(url).hostname === "www.tinhthanhpho.com"
        ? Response.json({ features: [square(code)] })
        : Response.json(response),
    );
    await assert.rejects(
      new GeocodingService(new AdministrativeUnitsService()).resolve(query),
    );
  }
  globalThis.fetch.mock.mockImplementation(async () =>
    Response.json(geocoder()),
  );
  await assert.rejects(
    new GeocodingService(new AdministrativeUnitsService()).resolve({
      ...query,
      address: "96 Con đường bịa",
    }),
  );
  globalThis.fetch.mock.mockImplementation(async (url) =>
    new URL(url).hostname === "www.tinhthanhpho.com"
      ? Response.json({ features: [square(code)] })
      : new Response("unavailable", { status: 503 }),
  );
  await assert.rejects(
    new GeocodingService(new AdministrativeUnitsService()).resolve(query),
    /gián đoạn/,
  );
});
test("bundled ward boundaries work without a runtime network dependency", async (t) => {
  const admin = new AdministrativeUnitsService();
  const fetch = t.mock.method(globalThis, "fetch", async () => {
    throw new Error("network must not be used");
  });
  assert.equal(
    (await admin.check(10.7735, 106.6915, province, ward)).ward.name,
    ward,
  );
  assert.equal(fetch.mock.callCount(), 0);
});

test("storage drops optional placeholders and inactive fields without inventing zero fees or losing explicit free fees", async () => {
  const draft = await validDraft();
  draft.email = " ";
  draft.fees.push({
    id: "free",
    name: "Rác",
    mode: "FIXED",
    amount: "0",
    unit: "tháng",
  });
  const original = structuredClone(draft);
  const stored = storedDraft(draft);
  assert.equal(
    stored.fees.some((f) => f.name === "Phí khác"),
    false,
  );
  assert.equal(stored.fees.find((f) => f.id === "free").amount, "0");
  assert.deepEqual(
    draft,
    original,
    "does not mutate browser input used for retry hashes",
  );
  draft.amenities.push("Khác", "Khác: Sân chơi");
  draft.equipment.push("Khác");
  assert.deepEqual(storedDraft(draft).amenities.slice(-1), ["Khác: Sân chơi"]);
  assert.equal(storedDraft(draft).equipment.includes("Khác"), false);
  for (const key of [
    "closeTime",
    "openTime",
    "loftArea",
    "quietStart",
    "quietEnd",
    "otherRules",
    "email",
    "availableDate",
  ])
    assert.equal(Object.hasOwn(stored, key), false, key);
  assert.equal(readDraft(stored).closeTime, "");
  draft.curfew = "Có quy định giờ giấc";
  draft.noise = "Có khung giờ hạn chế";
  draft.curfewNote = "Báo trước nếu về muộn.";
  assert.equal(storedDraft(draft).curfewNote, "Báo trước nếu về muộn.");
  assert.equal(
    readDraft(storedDraft(draft)).curfewNote,
    "Báo trước nếu về muộn.",
  );
  assert.equal(
    storedDraft({ ...draft, curfew: "Tự do giờ giấc" }).curfewNote,
    undefined,
  );
  assert.equal(storedDraft(draft).closeTime, "23:00");
  assert.equal(storedDraft(draft).quietStart, "22:00");
});

test("Photon forward search is bounded to the selected ward and coalesces simultaneous requests", async (t) => {
  const { service, calls } = setup(t);
  const query = { mode: "forward", province, ward, address: "96 Nguyễn Trãi" };
  const values = await Promise.all([
    service.resolve(query),
    service.resolve(query),
  ]);
  assert.deepEqual(values[0], values[1]);
  const provider = calls.filter((url) => url.hostname === "photon.komoot.io");
  assert.equal(provider.length, 1);
  assert.equal(provider[0].searchParams.get("q"), query.address);
  assert.equal(provider[0].searchParams.get("countrycode"), "VN");
  const bounds = provider[0].searchParams.get("bbox").split(",").map(Number);
  assert.equal(bounds.length, 4);
  assert.ok(bounds[0] < 106.6915 && 106.6915 < bounds[2]);
  assert.ok(bounds[1] < 10.7735 && 10.7735 < bounds[3]);
  assert.deepEqual(provider[0].searchParams.getAll("layer"), [
    "house",
    "street",
  ]);
});
test("Photon rejects POIs without street addresses and non-Vietnam results", async (t) => {
  const { code } = setup(t);
  for (const properties of [
    { type: "house", name: "Some POI", countrycode: "VN" },
    {
      type: "house",
      street: "Nguyễn Trãi",
      housenumber: "96",
      countrycode: "KH",
    },
  ]) {
    globalThis.fetch.mock.mockImplementation(async (url) =>
      new URL(url).hostname === "www.tinhthanhpho.com"
        ? Response.json({ features: [square(code)] })
        : Response.json({
            features: [
              { geometry: { coordinates: [106.6915, 10.7735] }, properties },
            ],
          }),
    );
    await assert.rejects(
      new GeocodingService(new AdministrativeUnitsService()).resolve({
        mode: "forward",
        province,
        ward,
        address: "96 Nguyễn Trãi",
      }),
    );
  }
});

test("manual pins and confirmation work when Photon is unavailable or has no matching addresses", async (t) => {
  const { code } = setup(t);
  for (const response of [
    { features: [] },
    geocoder("96 Nguyễn Trãi", [107, 11]),
    null,
  ]) {
    globalThis.fetch.mock.mockImplementation(async (url) =>
      new URL(url).hostname === "www.tinhthanhpho.com"
        ? Response.json({ features: [square(code)] })
        : response
          ? Response.json(response)
          : new Response("unavailable", { status: 503 }),
    );
    const service = new GeocodingService(new AdministrativeUnitsService());
    const pin = { latitude: 10.7736, longitude: 106.6916 };
    const result = await service.resolve({ mode: "reverse", ...pin });
    assert.equal(result.province, province);
    assert.equal(result.ward, ward);
    assert.equal(result.address, "");
    assert.equal(result.precision, "area");
    assert.equal(result.latitude, pin.latitude);
    assert.equal(result.longitude, pin.longitude);
    const confirmation = await service.resolve({
      mode: "verify",
      ...pin,
      province,
      ward,
      address: "12/34 Con hẻm chưa có dữ liệu",
    });
    assert.equal(confirmation.address, "12/34 Con hẻm chưa có dữ liệu");
  }
});

test("detailed addresses fall back to the street in the selected ward without claiming a house match", async (t) => {
  const { admin, calls } = setup(t);
  globalThis.fetch.mock.mockImplementation(async (url) => {
    const u = new URL(url);
    calls.push(u);
    return Response.json(
      u.searchParams.get("q") === "Nguyễn Trãi" ||
        u.searchParams.get("q") === "Nguyen Trai"
        ? geocoder("", [106.6915, 10.7735], "street")
        : { features: [] },
    );
  });
  for (const address of [
    "96/12 Nguyễn Trãi",
    "Hẻm 96 Nguyễn Trãi",
    "96/12 đường Nguyễn Trãi",
    "Số nhà 96A Nguyễn Trãi",
    "hem 96 Nguyen Trai",
  ]) {
    const query = { mode: "forward", province, ward, address };
    const result = await new GeocodingService(admin).resolve(query);
    assert.equal(result.precision, "street");
    assert.equal(result.address, "Nguyễn Trãi");
    assert.equal(result.ward, ward);
    assert.equal(query.address, address);
    const [exact, fallback] = calls.splice(0);
    assert.equal(exact.searchParams.get("q"), address);
    assert.deepEqual(fallback.searchParams.getAll("layer"), ["street"]);
    assert.equal(
      fallback.searchParams.get("bbox"),
      exact.searchParams.get("bbox"),
    );
  }
});

test("street fallback rejects roads outside the selected ward and preserves numbered road names", async (t) => {
  const { admin, calls } = setup(t);
  globalThis.fetch.mock.mockImplementation(async (url) => {
    const u = new URL(url);
    calls.push(u);
    return Response.json(geocoder("", [107, 11], "street"));
  });
  await assert.rejects(
    new GeocodingService(admin).resolve({
      mode: "forward",
      province,
      ward,
      address: "96/12 Nguyễn Trãi",
    }),
  );
  calls.length = 0;
  globalThis.fetch.mock.mockImplementation(async (url) => {
    calls.push(new URL(url));
    return Response.json({ features: [] });
  });
  await assert.rejects(
    new GeocodingService(admin).resolve({
      mode: "forward",
      province,
      ward,
      address: "123 Đường số 8",
    }),
  );
  assert.deepEqual(
    calls.map((url) => url.searchParams.get("q")),
    ["123 Đường số 8", "Đường số 8"],
  );
});
