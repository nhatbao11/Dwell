import "reflect-metadata";
import assert from "node:assert/strict";
import { test } from "node:test";
import { randomUUID, createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { transpileModule, ModuleKind } from "typescript";
import { Test } from "@nestjs/testing";
import sharp from "sharp";
import { AppModule } from "../dist/app.module.js";
import { AuthConfig } from "../dist/config/auth.config.js";
import { testAuthConfig } from "./auth-fixture.mjs";
import { PrismaService } from "../dist/database/prisma.service.js";
import { configureApp } from "../dist/configure-app.js";
import { readEnvironment } from "../dist/config/environment.js";
import { StorageService } from "../dist/modules/listings/storage.service.js";
import { StorageConfig } from "../dist/modules/listings/storage.config.js";
import { MediaService } from "../dist/modules/listings/media.service.js";
import { GeocodingService } from "../dist/modules/listings/geocoding.service.js";
import { ListingsService } from "../dist/modules/listings/listings.service.js";
import { PublicListingsService } from "../dist/modules/listings/public-listings.service.js";

test("public location facets support province and two-level ward searches", async () => {
  let areasQuery;
  const service = new PublicListingsService(
    {
      $queryRaw: async (query) => {
        areasQuery = query;
        return [];
      },
    },
    {},
  );
  const [condition] = service.conditions({ district: "Phường Bến Thành" });
  const conditionSql = condition.strings.join(" ");
  assert.match(conditionSql, /province/);
  assert.match(conditionSql, /district/);
  assert.match(conditionSql, /ward/);
  assert.deepEqual(condition.values, [
    "Phường Bến Thành",
    "Phường Bến Thành",
    "Phường Bến Thành",
  ]);

  await service.areas();
  const areasSql = areasQuery.strings.join(" ");
  assert.match(areasSql, /NULLIF\(r\.draft->>'district'/);
  assert.match(areasSql, /NULLIF\(r\.draft->>'ward'/);
});

test("archiving withdraws every active submission state in the same transaction", async () => {
  const calls = [];
  const tx = {
    $queryRaw: async () => [],
    listing: {
      findFirst: async () => ({ id: "listing-1", version: 3 }),
      update: async (input) => calls.push(["listing", input]),
    },
    listingRevision: {
      updateMany: async (input) => calls.push(["revision", input]),
    },
    listingPublication: {
      updateMany: async (input) => calls.push(["publication", input]),
    },
  };
  const db = { $transaction: async (run) => run(tx) };
  const result = await new ListingsService(db, {}, {}).action(
    "owner-1",
    "listing-1",
    3,
    "archive",
  );
  assert.deepEqual(result, { archived: true });
  assert.deepEqual(calls.find(([name]) => name === "revision")[1], {
    where: {
      listingId: "listing-1",
      status: { in: ["uploading", "processing", "pending"] },
    },
    data: { status: "withdrawn" },
  });
});

test("R2 PUT signing is local; ready media uses stable public URLs without GET signing", async () => {
  const config = {
    accountId: "a".repeat(32),
    accessKeyId: "test-key",
    secretAccessKey: "test-secret",
    bucket: "media",
    assertReady() {},
    publicUrl(key) {
      return `https://media.example.com/${key}`;
    },
  };
  const service = new StorageService(config);
  const url = new URL(
    await service.uploadUrl("staging/test/file", "image/jpeg", 123),
  );
  assert.equal(
    url.hostname,
    "media." + "a".repeat(32) + ".r2.cloudflarestorage.com",
  );
  assert.match(url.searchParams.get("X-Amz-SignedHeaders"), /content-length/);
  assert.match(url.searchParams.get("X-Amz-SignedHeaders"), /content-type/);
  assert.equal(url.searchParams.get("X-Amz-Expires"), "300");
  assert.equal(
    service.publicUrl("media/test.webp"),
    "https://media.example.com/media/test.webp",
  );
  assert.throws(() => new StorageConfig().assertReady());
});

test(
  "landlord flow: ownership, optimistic locking, immutable submissions, checks, publish credit idempotency, R2 dedup and image worker",
  { skip: !process.env.TEST_DATABASE_URL },
  async () => {
    const previous = process.env.DATABASE_URL;
    process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
    const copyCalls = [],
      putCalls = [],
      removed = [],
      ids = [],
      listingIds = [];
    let app, db, inputBuffer, removeFaultOnce, uploadFaultOnce;
    let geocodingCalls = 0;
    const storage = {
      assertReady() {},
      uploadUrl: async () => "https://upload.example.com",
      publicUrl: (key) => `https://media.example.com/${key}`,
      publish: async () => {
        copyCalls.push("unexpected");
        throw new Error("Publish must not access R2");
      },
      download: async () => inputBuffer,
      put: async (...args) => {
        if (uploadFaultOnce) {
          uploadFaultOnce = false;
          throw new Error("Simulated R2 output failure");
        }
        putCalls.push(args);
      },
      remove: async (key) => {
        if (removeFaultOnce && key.startsWith("staging/v2/")) {
          removeFaultOnce = false;
          throw new Error("Simulated staging cleanup failure");
        }
        removed.push(key);
      },
      removeMany: async (keys) => removed.push(...keys),
    };
    try {
      const module = await Test.createTestingModule({ imports: [AppModule] })
        .overrideProvider(AuthConfig)
        .useValue(testAuthConfig)
        .overrideProvider(StorageService)
        .useValue(storage)
        .overrideProvider(GeocodingService)
        .useValue({
          locate: async () => {
            geocodingCalls++;
            return { latitude: 10.8, longitude: 106.7 };
          },
        })
        .compile();
      app = module.createNestApplication({ logger: false });
      configureApp(app, readEnvironment({}));
      await app.listen(0, "127.0.0.1");
      db = app.get(PrismaService);
      const base = await app.getUrl();
      async function req(path, method = "GET", body, token) {
        const r = await fetch(base + "/api/v1" + path, {
          method,
          headers: {
            ...(body ? { "Content-Type": "application/json" } : {}),
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          ...(body ? { body: JSON.stringify(body) } : {}),
        });
        return { status: r.status, ...(await r.json()) };
      }
      const password = "Listing integration password 2026";
      async function account() {
        const email = `listing-${randomUUID()}@example.com`;
        const r = await req("/auth/register", "POST", {
          fullName: "Chủ nhà thử nghiệm",
          email,
          phone: "0912345678",
          password,
          initialRole: "LANDLORD",
        });
        assert.equal(r.status, 201);
        ids.push(r.data.id);
        const login = await req("/auth/login", "POST", { email, password });
        return { id: r.data.id, token: login.data.accessToken };
      }
      const a = await account(),
        b = await account(),
        admin = await account();
      await db.$transaction(async (tx) => {
        await tx.userRole.deleteMany({ where: { userId: admin.id } });
        await tx.userRole.create({
          data: { userId: admin.id, roleCode: "ADMIN" },
        });
      });
      // Read the existing form's defaults: UI is the data blueprint, not a new replacement form.
      const source = await readFile(
        new URL(
          "../../web/src/features/landlord/wizard/model.ts",
          import.meta.url,
        ),
        "utf8",
      );
      const compiled = transpileModule(source, {
        compilerOptions: { module: ModuleKind.ESNext },
      }).outputText;
      const { createDraft } = await import(
        "data:text/javascript;base64," +
          Buffer.from(compiled).toString("base64")
      );
      const draft = {
        ...createDraft(),
        type: "Phòng trọ",
        district: "Quận Bình Thạnh",
        ward: "Phường 25",
        address: "Đường D",
        poster: "Chủ nhà",
        title: "Phòng trọ - Thoáng sáng gần trường đại học - Bến Thành",
        description:
          "Phòng trọ thoáng sáng, có cửa sổ, bếp riêng và không gian sinh hoạt yên tĩnh.",
        area: "25",
        rent: "3000000",
        deposit: "3000000",
        maxTenants: "2",
        minLease: "6",
        contractMonths: "12",
        contactName: "Chủ nhà",
        phone: "0912345678",
        mediaConsent: true,
        consent: true,
        amenities: ["Wifi"],
        equipment: ["Điều hòa"],
      };
      let result = await req(
        "/landlord/listings",
        "POST",
        { version: 0, draft, media: [], cover: 0 },
        a.token,
      );
      assert.equal(result.status, 201);
      let listing = result.data;
      listingIds.push(listing.id);
      assert.equal(
        (
          await req(
            `/landlord/listings/${listing.id}`,
            "GET",
            undefined,
            b.token,
          )
        ).status,
        404,
      );
      assert.equal(
        (
          await req(
            "/landlord/listings",
            "POST",
            { version: 0, draft, media: [], cover: 0, ownerId: b.id },
            a.token,
          )
        ).status,
        400,
      );
      const race = await Promise.all(
        [1, 2].map(() =>
          req(
            `/landlord/listings/${listing.id}`,
            "PATCH",
            { version: listing.version, draft, media: [], cover: 0 },
            a.token,
          ),
        ),
      );
      assert.deepEqual(race.map((r) => r.status).sort(), [200, 409]);
      listing = race.find((r) => r.status === 200).data;
      const refs = [];
      for (let i = 0; i < 6; i++) {
        const asset = await db.mediaAsset.create({
          data: {
            ownerId: a.id,
            name: `asset-${i}`,
            stagingKey: `staging/v2/${randomUUID()}`,
            mediaKey: `media/${randomUUID()}.${i === 5 ? "mp4" : "webp"}`,
            kind: i === 5 ? "VIDEO" : "IMAGE",
            mime: i === 5 ? "video/mp4" : "image/jpeg",
            size: 100,
            fingerprint: createHash("sha256").update(String(i)).digest("hex"),
            status: "READY",
            width: 1920,
            height: 1080,
            seconds: i === 5 ? 30 : null,
            expiresAt: new Date(Date.now() + 3600000),
          },
        });
        await db.mediaAsset.update({
          where: { id: asset.id },
          data: {
            mediaKey: `media/${asset.id}.${i === 5 ? "mp4" : "webp"}`,
            thumbnailKey: i === 5 ? null : `media/${asset.id}.thumb.webp`,
          },
        });
        refs.push({
          assetId: asset.id,
          slot: i === 5 ? "video" : `photo-${i}`,
        });
      }
      // Drafts retain pending media; submit must reject them before spending a geocoding call.
      await db.mediaAsset.update({
        where: { id: refs[0].assetId },
        data: { status: "PENDING" },
      });
      result = await req(
        `/landlord/listings/${listing.id}`,
        "PATCH",
        { version: listing.version, draft, media: refs, cover: 0 },
        a.token,
      );
      assert.equal(result.status, 200);
      listing = result.data;
      const callsBeforeUnready = geocodingCalls;
      assert.equal(
        (
          await req(
            `/landlord/listings/${listing.id}/submit`,
            "POST",
            { version: listing.version },
            a.token,
          )
        ).status,
        400,
      );
      assert.equal(geocodingCalls, callsBeforeUnready);
      await db.mediaAsset.update({
        where: { id: refs[0].assetId },
        data: { status: "READY" },
      });
      result = await req(
        `/landlord/listings/${listing.id}/submit`,
        "POST",
        { version: listing.version },
        a.token,
      );
      assert.equal(result.status, 200);
      listing = result.data;
      const review = await req(
        `/admin/listings/${listing.id}`,
        "GET",
        undefined,
        admin.token,
      );
      assert.equal(review.status, 200);
      assert.equal(
        (await req(`/admin/listings/${listing.id}`, "GET", undefined, b.token))
          .status,
        403,
      );
      const changedDraft = {
        ...draft,
        title: "Phòng trọ - Nội dung mới chưa được kiểm duyệt - Bến Thành",
      };
      result = await req(
        `/landlord/listings/${listing.id}`,
        "PATCH",
        {
          version: listing.version,
          draft: changedDraft,
          media: refs,
          cover: 0,
        },
        a.token,
      );
      listing = result.data;
      assert.equal(
        (
          await req(
            `/admin/listings/${listing.id}`,
            "GET",
            undefined,
            admin.token,
          )
        ).data.draft.title,
        draft.title,
      );
      const decision = {
        revision: review.data.revision,
        decision: "approved",
        reason: "Đã kiểm tra nội dung và bằng chứng đầy đủ",
        checks: Array(6).fill("pass"),
      };
      assert.equal(
        (
          await req(
            `/admin/listings/${listing.id}/decision`,
            "POST",
            { ...decision, checks: Array(6).fill("unchecked") },
            admin.token,
          )
        ).status,
        400,
      );
      assert.equal(
        (
          await req(
            `/admin/listings/${listing.id}/decision`,
            "POST",
            decision,
            admin.token,
          )
        ).status,
        200,
      );
      assert.equal(
        (
          await req(
            `/admin/listings/${listing.id}/decision`,
            "POST",
            decision,
            admin.token,
          )
        ).status,
        409,
      );
      listing = (
        await req(`/landlord/listings/${listing.id}`, "GET", undefined, a.token)
      ).data;
      assert.equal(listing.moderationStatus, "approved");
      assert.equal(listing.state, "published");
      assert.equal(listing.canPublish, false);
      assert.equal(
        (await req(`/rentals/${listing.id}`)).status,
        200,
        "approval immediately exposes the approved snapshot without an owner publish request",
      );
      result = await req(
        `/landlord/listings/${listing.id}/publish`,
        "POST",
        { version: listing.version },
        a.token,
      );
      assert.equal(result.status, 200);
      listing = result.data;
      assert.equal(copyCalls.length, 0);
      result = await req(
        `/landlord/listings/${listing.id}/publish`,
        "POST",
        { version: listing.version },
        a.token,
      );
      assert.equal(result.status, 200);
      assert.equal(
        copyCalls.length,
        0,
        "publish/retry must not copy or rewrite media",
      );
      const summary = await req(
        "/landlord/listings/summary",
        "GET",
        undefined,
        a.token,
      );
      assert.equal(summary.status, 200);
      assert.deepEqual(summary.data, {
        totalCredits: 3,
        usedCredits: 1,
        remainingCredits: 2,
      });
      assert.equal(
        (await db.listingGrant.findUnique({ where: { userId: a.id } }))
          .consumed,
        1,
      );
      const publicData = await req(`/rentals/${listing.id}`);
      assert.equal(publicData.status, 200);
      assert.equal(publicData.data.title, draft.title);
      assert.equal(publicData.data.phone, undefined);
      assert.equal(publicData.data.property.address, undefined);
      assert.match(publicData.data.video.url, /\.mp4$/);
      assert.match(
        publicData.data.image.src,
        /^https:\/\/media.example.com\/media\//,
      );
      assert.equal(
        (
          await req(
            "/rentals?minPrice=1&latitude=10.8&longitude=106.7&radiusKm=2",
          )
        ).data.length,
        1,
      );
      const summaryPage = await req(
        "/rentals?amenities=" + encodeURIComponent("Wifi,Điều hòa"),
      );
      assert.equal(summaryPage.status, 200);
      assert.equal(summaryPage.data.length, 1);
      // Published street addresses are shared by list and detail responses.
      const { addressLine, ...detailArea } = publicData.data.property;
      assert.equal(addressLine, draft.address);
      assert.equal(summaryPage.data[0].property.addressLine, draft.address);
      assert.deepEqual(summaryPage.data[0].property, {
        ...detailArea,
        addressLine,
      });
      for (const [key, value] of Object.entries(summaryPage.data[0]))
        if (key !== "image" && key !== "property")
          assert.deepEqual(value, publicData.data[key], key);
      assert.match(summaryPage.data[0].image.src, /\.thumb\.webp$/);
      assert.doesNotMatch(publicData.data.image.src, /\.thumb\.webp$/);
      assert.equal(summaryPage.data[0].gallery, undefined);
      assert.equal(summaryPage.data[0].video, undefined);
      assert.equal(summaryPage.data[0].description, undefined);
      const emptyPage = await req("/rentals?page=100");
      assert.deepEqual(emptyPage.data, []);
      assert.equal(emptyPage.meta.total, 1);
      assert.equal(
        (await req("/rentals?amenities=DOES_NOT_EXIST")).meta.total,
        0,
      );
      const filteredDraft = await req(
        "/landlord/listings?state=draft",
        "GET",
        undefined,
        a.token,
      );
      assert.equal(filteredDraft.meta.total, 0);
      assert.equal(filteredDraft.meta.counts.published, 1);
      assert.equal(
        (
          await req(
            "/landlord/listings?state=published",
            "GET",
            undefined,
            a.token,
          )
        ).meta.total,
        1,
      );
      const bedroomPage = await req("/rentals?bedrooms=1");
      assert.equal(bedroomPage.status, 200);
      assert.equal(bedroomPage.meta.total, 0);
      const batch = await req(
        `/landlord/media?ids=${refs.map((ref) => ref.assetId).join(",")}`,
        "GET",
        undefined,
        a.token,
      );
      assert.equal(batch.data.length, 6);
      assert.equal(
        (
          await req(
            `/landlord/media?ids=${refs[0].assetId}`,
            "GET",
            undefined,
            b.token,
          )
        ).status,
        404,
      );
      assert.equal(publicData.data.video.seconds, 30);
      const ownerEmptyPage = await req(
        "/landlord/listings?page=100",
        "GET",
        undefined,
        a.token,
      );
      assert.deepEqual(ownerEmptyPage.data, []);
      assert.equal(ownerEmptyPage.meta.total, 1);
      const property =
        await db.$queryRaw`SELECT ST_X(location) AS longitude,ST_Y(location) AS latitude FROM dwell.properties WHERE landlord_id=${a.id}::uuid`;
      assert.equal(property[0].latitude, 10.8);
      result = await req(
        `/landlord/listings/${listing.id}/hide`,
        "POST",
        { version: listing.version },
        a.token,
      );
      assert.equal(result.status, 200);
      assert.equal((await req(`/rentals/${listing.id}`)).status, 404);
      // A repeated file selection reuses the READY asset and makes no R2 upload.
      const asset = await db.mediaAsset.findUnique({
        where: { id: refs[0].assetId },
      });
      const reuse = await req(
        "/landlord/media",
        "POST",
        {
          name: asset.name,
          mime: asset.mime,
          size: asset.size,
          fingerprint: asset.fingerprint,
        },
        a.token,
      );
      assert.equal(reuse.status, 201);
      assert.equal(reuse.data.existing, true);
      assert.equal(reuse.data.id, asset.id);
      // Real image decoding, metadata stripping and resizing; network storage is mocked.
      inputBuffer = await sharp({
        create: {
          width: 320,
          height: 240,
          channels: 3,
          background: "#102030",
        },
      })
        .jpeg()
        .toBuffer();
      const previousRedis = process.env.REDIS_URL;
      process.env.REDIS_URL ||= "redis://127.0.0.1:1";
      try {
        const grantInput = {
          name: "concurrent.jpg",
          mime: "image/jpeg",
          size: 1024,
          fingerprint: createHash("sha256").update(randomUUID()).digest("hex"),
        };
        const grants = await Promise.all(
          [1, 2].map(() => req("/landlord/media", "POST", grantInput, a.token)),
        );
        assert.ok(grants.every((r) => r.status === 201));
        assert.equal(grants[0].data.id, grants[1].data.id);
        assert.equal(
          await db.mediaAsset.count({
            where: { ownerId: a.id, fingerprint: grantInput.fingerprint },
          }),
          1,
        );
      } finally {
        if (previousRedis === undefined) delete process.env.REDIS_URL;
        else process.env.REDIS_URL = previousRedis;
      }
      const image = await db.mediaAsset.create({
        data: {
          ownerId: a.id,
          name: "image.jpg",
          kind: "IMAGE",
          mime: "image/jpeg",
          size: inputBuffer.length,
          fingerprint: createHash("sha256").update(inputBuffer).digest("hex"),
          stagingKey: `staging/v2/${randomUUID()}`,
          expiresAt: new Date(Date.now() + 3600000),
        },
      });
      uploadFaultOnce = true;
      await assert.rejects(
        app.get(MediaService).validate(image.id),
        /Simulated R2 output failure/,
      );
      assert.equal(
        (await db.mediaAsset.findUnique({ where: { id: image.id } })).mediaKey,
        null,
      );
      assert.ok(
        !removed.includes(image.stagingKey),
        "output failure keeps source for retry",
      );
      removeFaultOnce = true;
      await app.get(MediaService).validate(image.id);
      const processed = await db.mediaAsset.findUnique({
        where: { id: image.id },
      });
      assert.equal(processed.status, "READY");
      assert.equal(processed.width, 320);
      assert.equal(processed.height, 240);
      assert.equal(processed.mediaKey, `media/${image.id}.webp`);
      assert.equal(processed.legacyStorageKey, null);
      assert.equal(
        processed.stagingDeletedAt,
        null,
        "failed staging deletion can be retried",
      );
      const readyUrl = (await app.get(MediaService).get(a.id, image.id)).url;
      assert.equal(
        readyUrl,
        `https://media.example.com/media/${image.id}.webp`,
      );
      assert.equal(processed.thumbnailKey, `media/${image.id}.thumb.webp`);
      assert.equal(putCalls.length, 2);
      const thumb = await sharp(putCalls[1][1]).metadata();
      assert.ok(thumb.width <= 640 && thumb.height <= 640);
      assert.equal(
        processed.storedBytes,
        putCalls[0][1].length + putCalls[1][1].length,
      );
      assert.equal((await sharp(putCalls[0][1]).metadata()).format, "webp");
      await app.get(MediaService).validate(image.id);
      assert.equal(
        putCalls.length,
        2,
        "retry must not process READY asset again",
      );
      // Recover a failed staging delete without rejecting already verified media.
      await db.mediaAsset.update({
        where: { id: image.id },
        data: {
          stagingDeletedAt: null,
          expiresAt: new Date(Date.now() - 1000),
        },
      });
      await app.get(MediaService).cleanup();
      const cleaned = await db.mediaAsset.findUnique({
        where: { id: image.id },
      });
      assert.equal(cleaned.status, "READY");
      assert.ok(cleaned.stagingDeletedAt);
      assert.ok(removed.includes(image.stagingKey));
      const invalid = await db.mediaAsset.create({
        data: {
          ownerId: a.id,
          name: "invalid.jpg",
          kind: "IMAGE",
          mime: "image/jpeg",
          size: inputBuffer.length,
          fingerprint: "a".repeat(64),
          stagingKey: `staging/v2/${randomUUID()}`,
          expiresAt: new Date(Date.now() + 3600000),
        },
      });
      await app.get(MediaService).validate(invalid.id);
      const rejected = await db.mediaAsset.findUnique({
        where: { id: invalid.id },
      });
      assert.equal(rejected.status, "REJECTED");
      assert.ok(
        rejected.stagingDeletedAt,
        "reject releases its staging reservation immediately",
      );
      const service = app.get(ListingsService);
      // Approval applies the new snapshot immediately while preserving the current term.
      listing = await service.detail(a.id, listing.id);
      listing = await service.action(
        a.id,
        listing.id,
        listing.version,
        "resume",
      );
      listing = await service.update(a.id, listing.id, {
        version: listing.version,
        draft: changedDraft,
        media: refs,
        cover: 0,
      });
      const originalTerm = await db.listingPublication.findFirst({
        where: { listingId: listing.id, status: "ACTIVE" },
      });
      await db.listingGrant.update({
        where: { userId: a.id },
        data: { quantity: 1 },
      });
      listing = await service.submit(a.id, listing.id, listing.version);
      assert.equal(
        listing.state,
        "published",
        "pending edits do not replace the live state",
      );
      assert.equal(listing.moderationStatus, "pending");
      const callsBeforeDuplicateSubmit = geocodingCalls;
      await assert.rejects(
        service.submit(a.id, listing.id, listing.version),
        (error) => error.getStatus() === 409,
      );
      assert.equal(geocodingCalls, callsBeforeDuplicateSubmit);
      const pendingWithPublication = await service.list(a.id, {
        state: "pending",
        page: 1,
        limit: 20,
      });
      assert.ok(
        pendingWithPublication.data.some(
          (row) => row.id === listing.id && row.state === "published",
        ),
      );
      listing = await service.action(a.id, listing.id, listing.version, "hide");
      assert.equal(
        listing.state,
        "hidden",
        "pending edits do not prevent hiding",
      );
      const editableVersion = listing.version;
      const updatedReview = await service.review(listing.id);
      await service.decide(admin.id, listing.id, {
        ...decision,
        revision: updatedReview.revision,
      });
      listing = await service.detail(a.id, listing.id);
      assert.equal(listing.state, "published");
      assert.equal(
        listing.version,
        editableVersion,
        "moderation does not invalidate the draft version",
      );
      // Saving after the admin decision uses the version that was open in the wizard.
      listing = await service.update(a.id, listing.id, {
        version: editableVersion,
        draft: changedDraft,
        media: refs,
        cover: 0,
      });
      assert.equal(listing.canPublish, false);
      const publishUpdate = await Promise.all(
        [1, 2].map(() => service.publish(a.id, listing.id, listing.version)),
      );
      assert.ok(
        publishUpdate.every(
          (r) => r.canPublish === false && r.state === "published",
        ),
      );
      const updatedTerm = await db.listingPublication.findFirst({
        where: { listingId: listing.id, status: "ACTIVE" },
      });
      assert.equal(updatedTerm.id, originalTerm.id);
      assert.equal(
        updatedTerm.startsAt.getTime(),
        originalTerm.startsAt.getTime(),
      );
      assert.equal(
        updatedTerm.expiresAt.getTime(),
        originalTerm.expiresAt.getTime(),
      );
      assert.equal(await db.listingUsage.count({ where: { userId: a.id } }), 1);
      listing = await service.detail(a.id, listing.id);

      assert.equal(
        (await db.listingGrant.findUnique({ where: { userId: a.id } }))
          .consumed,
        1,
      );
      assert.equal(
        (await req(`/rentals/${listing.id}`)).data.title,
        changedDraft.title,
      );
      assert.equal(
        copyCalls.length,
        0,
        "same media are not copied again for an update",
      );
      // Expiration is fixed. Only an explicit renewal starts a new charged term.
      listing = await service.detail(a.id, listing.id);
      await db.listingPublication.update({
        where: { id: originalTerm.id },
        data: { expiresAt: new Date(Date.now() - 1000) },
      });
      assert.equal((await service.detail(a.id, listing.id)).state, "expired");
      await assert.rejects(
        service.action(a.id, listing.id, listing.version, "resume"),
        (e) => e.getStatus() === 409,
      );
      await assert.rejects(
        service.publish(a.id, listing.id, listing.version),
        (e) => e.getStatus() === 409,
      );
      await db.listingGrant.update({
        where: { userId: a.id },
        data: { quantity: 3 },
      });
      await assert.rejects(
        service.publish(a.id, listing.id, listing.version),
        (e) => e.getStatus() === 409,
      );
      listing = await service.publish(a.id, listing.id, listing.version, true);
      assert.equal(listing.state, "published");
      assert.equal(
        (await db.listingGrant.findUnique({ where: { userId: a.id } }))
          .consumed,
        2,
      );
      assert.equal(await db.listingUsage.count({ where: { userId: a.id } }), 2);
      listing = await service.submit(a.id, listing.id, listing.version);
      const rejectedReview = await service.review(listing.id);
      await service.decide(admin.id, listing.id, {
        ...decision,
        revision: rejectedReview.revision,
        decision: "changes_requested",
        checks: Array(6).fill("changes"),
      });
      await assert.rejects(
        service.decide(admin.id, listing.id, {
          ...decision,
          revision: rejectedReview.revision,
        }),
        (e) => e.getStatus() === 409,
      );
      listing = await service.detail(a.id, listing.id);
      assert.equal(listing.canPublish, false);
      await db.listingPublication.updateMany({
        where: { listingId: listing.id },
        data: { expiresAt: new Date(Date.now() - 1000) },
      });
      await assert.rejects(
        service.publish(a.id, listing.id, listing.version),
        (e) => e.getStatus() === 409,
      );
      assert.equal(
        (await db.listingGrant.findUnique({ where: { userId: a.id } }))
          .consumed,
        2,
        "rejected revision cannot republish an older approval",
      );
      // History remains readable when an asset is unavailable.
      await db.mediaAsset.update({
        where: { id: refs[0].assetId },
        data: { status: "REJECTED" },
      });
      const queue = await service.queue({ page: 1, limit: 50 });
      assert.ok(queue.data.some((r) => r.id === listing.id));
      assert.equal(
        (await service.review(listing.id)).assets.find(
          (r) => r.id === refs[0].assetId,
        ).url,
        null,
      );
      await db.mediaAsset.update({
        where: { id: refs[0].assetId },
        data: { status: "READY" },
      });

      assert.equal(
        (
          await req(
            "/admin/listings?status=unsupported",
            "GET",
            undefined,
            admin.token,
          )
        ).status,
        400,
      );
      // More than 50 recent approvals must never bury an old pending submission.
      const queueIds = Array.from({ length: 55 }, () => randomUUID());
      listingIds.push(...queueIds);
      await db.listing.createMany({
        data: queueIds.map((id) => ({
          id,
          ownerId: a.id,
          draft,
          media: [],
          cover: 0,
        })),
      });
      await db.listingRevision.createMany({
        data: queueIds.map((id, i) => ({
          listingId: id,
          revision: 1,
          draft: {
            ...draft,
            title: `Queue regression ${i}`,
            rent: String(1000000 + i),
          },
          media: [],
          cover: 0,
          status: i === 0 ? "pending" : "approved",
          submittedAt: new Date(Date.now() - (i === 0 ? 40 : 1) * 86400000),
          latitude: 10.8,
          longitude: 106.7,
        })),
      });
      // The latest revision alone determines queue status; historical pending is excluded.
      await db.listingRevision.create({
        data: {
          listingId: queueIds[1],
          revision: 2,
          draft,
          media: [],
          cover: 0,
          status: "changes_requested",
          latitude: 10.8,
          longitude: 106.7,
        },
      });
      const first = await service.queue({ page: 1, limit: 10 });
      assert.equal(first.data[0].id, queueIds[0]);
      const approvals = await service.queue({
        page: 6,
        limit: 10,
        status: "approved",
        q: "Queue regression",
      });
      assert.equal(approvals.meta.total, 53);
      assert.equal(approvals.data.length, 3);
      assert.ok(approvals.data.every((r) => r.status === "approved"));
      const searched = await service.queue({
        page: 1,
        limit: 10,
        q: "Queue regression 0",
        period: "7",
      });
      assert.equal(searched.meta.total, 0);
      const priced = await service.queue({
        page: 1,
        limit: 10,
        q: "Queue regression",
        sort: "price",
      });
      assert.equal(priced.data[0].id, queueIds[0]);
      assert.equal(priced.meta.counts.pending, 1);
      const ownerSearch = await service.queue({
        page: 1,
        limit: 10,
        q: "CHU NHA THU NGHIEM",
        status: "pending",
      });
      assert.equal(ownerSearch.meta.total, 1);
      assert.equal(ownerSearch.data[0].id, queueIds[0]);
      assert.equal(
        (await service.queue({ page: 1, limit: 10, q: "%" })).meta.total,
        0,
      );

      const sourceRows = await db.mediaAsset.findMany({
        where: { id: { in: refs.map((r) => r.assetId) } },
      });
      const faultRefs = [];
      for (const ref of refs) {
        const source = sourceRows.find((r) => r.id === ref.assetId);
        const { id: _id, ...data } = source;
        const asset = await db.mediaAsset.create({
          data: {
            ...data,
            ownerId: b.id,
            stagingKey: `staging/v2/${randomUUID()}`,
            legacyStorageKey: null,
            mediaKey: source.mediaKey,
          },
        });
        faultRefs.push({ ...ref, assetId: asset.id });
      }
      async function approvedListing() {
        let r = await service.create(b.id, {
          version: 0,
          draft,
          media: faultRefs,
          cover: 0,
        });
        listingIds.push(r.id);
        r = await service.submit(b.id, r.id, r.version);
        const review = await service.review(r.id);
        await db.listingRevision.updateMany({
          where: { listingId: r.id, revision: review.revision },
          data: { status: "approved" },
        });
        return service.detail(b.id, r.id);
      }
      const failed = await approvedListing();
      const mediaKeys = (
        await db.mediaAsset.findMany({ where: { ownerId: b.id } })
      ).map((r) => r.mediaKey);
      await db.listing.update({
        where: { id: failed.id },
        data: { version: { increment: 1 } },
      });
      await assert.rejects(
        service.publish(b.id, failed.id, failed.version),
        (e) => e.getStatus() === 409,
      );
      assert.equal(await db.listingUsage.count({ where: { userId: b.id } }), 0);
      const sibling = await approvedListing();
      await db.listingGrant.create({ data: { userId: b.id, quantity: 1 } });
      const latest = await service.detail(b.id, failed.id);
      const beforePublish = { puts: putCalls.length, deletes: removed.length };
      const competing = await Promise.allSettled([
        service.publish(b.id, failed.id, latest.version),
        service.publish(b.id, sibling.id, sibling.version),
      ]);
      assert.equal(competing.filter((r) => r.status === "fulfilled").length, 1);
      assert.equal(await db.listingUsage.count({ where: { userId: b.id } }), 1);
      assert.equal(
        (await db.listingGrant.findUnique({ where: { userId: b.id } }))
          .consumed,
        1,
      );
      assert.equal(
        copyCalls.length,
        0,
        "all publish/update/renew paths do zero R2 COPY",
      );
      assert.equal(
        putCalls.length,
        beforePublish.puts,
        "publish does zero R2 PUT",
      );
      assert.equal(
        removed.length,
        beforePublish.deletes,
        "publish does zero R2 DELETE",
      );
      assert.deepEqual(
        (await db.mediaAsset.findMany({ where: { ownerId: b.id } })).map(
          (r) => r.mediaKey,
        ),
        mediaKeys,
      );
      // If the term expires while publish waits for a DB lock, applying an edit
      // must not silently start a new charged term.
      const winner = competing.find((r) => r.status === "fulfilled").value;
      const boundary = await service.submit(b.id, winner.id, winner.version);
      const boundaryReview = await service.review(boundary.id);
      await db.listingRevision.updateMany({
        where: { listingId: boundary.id, revision: boundaryReview.revision },
        data: { status: "approved" },
      });
      let releaseBlock, signalBlocked, signalPublish;
      const blocked = new Promise((resolve) => {
        signalBlocked = resolve;
      });
      const release = new Promise((resolve) => {
        releaseBlock = resolve;
      });
      const entered = new Promise((resolve) => {
        signalPublish = resolve;
      });
      const originalLock = service.lock.bind(service);
      const blocker = db.$transaction(async (tx) => {
        await tx.$queryRaw`SELECT id FROM dwell.listings WHERE id=${boundary.id}::uuid FOR UPDATE`;
        await tx.listingPublication.updateMany({
          where: { listingId: boundary.id },
          data: { expiresAt: new Date(Date.now() - 1000) },
        });
        signalBlocked();
        await release;
      });
      try {
        await blocked;
        service.lock = async (tx, id) => {
          signalPublish();
          return originalLock(tx, id);
        };
        const publishing = service.publish(b.id, boundary.id, boundary.version);
        await Promise.race([
          entered,
          publishing.then(() => {
            throw new Error("Expected publish to reach the transaction lock");
          }),
        ]);
        releaseBlock();
        await blocker;
        await assert.rejects(publishing, (e) => e.getStatus() === 409);
      } finally {
        service.lock = originalLock;
        releaseBlock();
        await blocker;
      }
      assert.equal((await service.detail(b.id, boundary.id)).state, "expired");
      assert.equal(
        (await db.listingGrant.findUnique({ where: { userId: b.id } }))
          .consumed,
        1,
      );
      assert.equal(await db.listingUsage.count({ where: { userId: b.id } }), 1);
      // Approval and first publication roll back together if no credit is available.
      const auto = await service.create(b.id, {
        version: 0,
        draft,
        media: faultRefs,
        cover: 0,
      });
      listingIds.push(auto.id);
      const autoPending = await service.submit(b.id, auto.id, auto.version);
      const autoReview = await service.review(auto.id);
      const autoDecision = { ...decision, revision: autoReview.revision };
      await assert.rejects(
        service.decide(admin.id, auto.id, autoDecision),
        (e) =>
          e.getStatus() === 409 &&
          e.getResponse().code === "LISTING_CREDITS_EXHAUSTED",
      );
      assert.equal((await service.review(auto.id)).status, "pending");
      assert.equal(
        await db.listingPublication.count({ where: { listingId: auto.id } }),
        0,
      );
      assert.equal(
        (await service.detail(b.id, auto.id)).version,
        autoPending.version,
      );
      await db.listingGrant.update({
        where: { userId: b.id },
        data: { quantity: 2 },
      });
      const concurrentApprovals = await Promise.allSettled([
        service.decide(admin.id, auto.id, autoDecision),
        service.decide(admin.id, auto.id, autoDecision),
      ]);
      assert.equal(
        concurrentApprovals.filter((r) => r.status === "fulfilled").length,
        1,
      );
      assert.equal((await service.detail(b.id, auto.id)).state, "published");
      assert.equal((await req(`/rentals/${auto.id}`)).status, 200);
      assert.equal(
        await db.listingPublication.count({ where: { listingId: auto.id } }),
        1,
      );
      assert.equal(
        (await db.listingGrant.findUnique({ where: { userId: b.id } }))
          .consumed,
        2,
      );
      assert.equal(await db.listingUsage.count({ where: { userId: b.id } }), 2);
      // Approval after expiry starts a new term only if its credit can be committed.
      await db.listingPublication.updateMany({
        where: { listingId: auto.id },
        data: { expiresAt: new Date(Date.now() - 1000) },
      });
      let expiredAuto = await service.detail(b.id, auto.id);
      expiredAuto = await service.submit(b.id, auto.id, expiredAuto.version);
      const expiryDecision = {
        ...decision,
        revision: (await service.review(auto.id)).revision,
      };
      await assert.rejects(
        service.decide(admin.id, auto.id, expiryDecision),
        (e) => e.getStatus() === 409,
      );
      assert.equal((await service.review(auto.id)).status, "pending");
      assert.equal((await service.detail(b.id, auto.id)).state, "expired");
      await db.listingGrant.update({
        where: { userId: b.id },
        data: { quantity: 3 },
      });
      await service.decide(admin.id, auto.id, expiryDecision);
      assert.equal((await service.detail(b.id, auto.id)).state, "published");
      assert.equal(
        await db.listingPublication.count({ where: { listingId: auto.id } }),
        2,
      );
      assert.equal(
        (await db.listingGrant.findUnique({ where: { userId: b.id } }))
          .consumed,
        3,
      );
      // Pending objects from the former buckets must never be processed or deleted here.
      const legacy = await db.mediaAsset.create({
        data: {
          ownerId: a.id,
          name: "legacy.jpg",
          kind: "IMAGE",
          mime: "image/jpeg",
          size: 100,
          fingerprint: "f".repeat(64),
          stagingKey: `staging/${randomUUID()}`,
          expiresAt: new Date(Date.now() - 1000),
        },
      });
      await app.get(MediaService).validate(legacy.id);
      await app.get(MediaService).cleanup();
      assert.equal(
        (await db.mediaAsset.findUnique({ where: { id: legacy.id } })).status,
        "PENDING",
      );
      assert.ok(!removed.includes(legacy.stagingKey));
      await assert.rejects(
        app.get(MediaService).complete(a.id, legacy.id),
        (e) => e.getStatus() === 400,
      );
    } finally {
      if (db && listingIds.length) {
        await db.listingUsage.deleteMany({ where: { userId: { in: ids } } });
        await db.listingPublication.deleteMany({
          where: { listingId: { in: listingIds } },
        });
        await db.listingRevision.deleteMany({
          where: { listingId: { in: listingIds } },
        });
        await db.listing.deleteMany({ where: { id: { in: listingIds } } });
        await db.room.deleteMany({
          where: { property: { landlordId: { in: ids } } },
        });
        await db.property.deleteMany({ where: { landlordId: { in: ids } } });
      }
      if (db && ids.length) {
        await db.mediaAsset.deleteMany({ where: { ownerId: { in: ids } } });
        await db.listingGrant.deleteMany({ where: { userId: { in: ids } } });
        await db.user.deleteMany({ where: { id: { in: ids } } });
      }
      await app?.close();
      if (previous === undefined) delete process.env.DATABASE_URL;
      else process.env.DATABASE_URL = previous;
    }
  },
);
