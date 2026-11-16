import "reflect-metadata";
import assert from "node:assert/strict";
import { test } from "node:test";
import { randomUUID } from "node:crypto";
import { Test } from "@nestjs/testing";
import { AppModule } from "../dist/app.module.js";
import { AuthConfig } from "../dist/config/auth.config.js";
import { testAuthConfig } from "./auth-fixture.mjs";
import { PrismaService } from "../dist/database/prisma.service.js";
import { configureApp } from "../dist/configure-app.js";
import { readEnvironment } from "../dist/config/environment.js";
import { StorageService } from "../dist/modules/listings/storage.service.js";
import { GeocodingService } from "../dist/modules/listings/geocoding.service.js";
import { MediaJobQueue } from "../dist/modules/listings/media-job.queue.js";

test(
  "commercial API supports draft, three-photo submission, owner isolation, moderation and publication without residential data",
  { skip: !process.env.TEST_DATABASE_URL },
  async () => {
    assert.ok(
      ["localhost", "127.0.0.1"].includes(
        new URL(process.env.TEST_DATABASE_URL).hostname,
      ),
    );
    const previous = process.env.DATABASE_URL;
    process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
    let app, db;
    const ids = [];
    try {
      const module = await Test.createTestingModule({ imports: [AppModule] })
        .overrideProvider(AuthConfig)
        .useValue(testAuthConfig)
        .overrideProvider(StorageService)
        .useValue({
          assertReady() {},
          publicUrl: (key) => `https://media.example.test/${key}`,
        })
        .overrideProvider(GeocodingService)
        .useValue({
          locate: async (d) => {
            if (!d.locationConfirmed)
              throw new Error("Location must be confirmed");
            return { latitude: d.latitude, longitude: d.longitude };
          },
        })
        .overrideProvider(MediaJobQueue)
        .useValue({ enqueueMany: async () => {} })
        .compile();
      app = module.createNestApplication({ logger: false });
      configureApp(app, readEnvironment({}));
      await app.listen(0, "127.0.0.1");
      db = app.get(PrismaService);
      const base = (await app.getUrl()) + "/api/v1";
      const req = async (path, body, token, method = "POST") => {
        const response = await fetch(base + path, {
          method,
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          ...(method === "GET" ? {} : { body: JSON.stringify(body) }),
        });
        return { status: response.status, ...(await response.json()) };
      };
      async function account(admin = false) {
        const email = `commercial-${randomUUID()}@example.test`,
          password = "Commercial testing password 2026";
        const registered = await req("/auth/register", {
          email,
          password,
          phone: "0912345678",
          fullName: "Commercial test",
          initialRole: "LANDLORD",
        });
        assert.equal(registered.status, 201);
        const id = registered.data.id;
        ids.push(id);
        if (admin) {
          await db.$transaction(async (tx) => {
            await tx.userRole.deleteMany({ where: { userId: id } });
            await tx.userRole.create({
              data: { userId: id, roleCode: "ADMIN" },
            });
          });
        }
        const login = await req("/auth/login", { email, password });
        assert.equal(login.status, 200);
        return { id, token: login.data.accessToken };
      }
      const owner = await account(),
        other = await account(),
        admin = await account(true);
      const draft = {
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
      const media = [];
      for (let i = 0; i < 3; i++) {
        const asset = await db.mediaAsset.create({
          data: {
            ownerId: owner.id,
            stagingKey: `staging/v2/commercial/${randomUUID()}`,
            mediaKey: `media/commercial-${i}.webp`,
            thumbnailKey: `media/commercial-${i}.thumb.webp`,
            kind: "IMAGE",
            mime: "image/webp",
            size: 1000,
            name: `premises-${i}.webp`,
            status: "READY",
            width: 1200,
            height: 900,
            fingerprint: String(i).repeat(64),
            expiresAt: new Date(Date.now() + 3600000),
          },
        });
        media.push({ assetId: asset.id, slot: `photo-${i}` });
      }
      const saved = await req(
        "/landlord/listings",
        { version: 0, draft, cover: 1, media },
        owner.token,
      );
      assert.equal(saved.status, 201, JSON.stringify(saved));
      const listingId = saved.data.id;
      const input = {
        requestId: randomUUID(),
        listingId,
        version: saved.data.version,
        draft,
        cover: 1,
        files: [],
        media,
      };
      assert.equal(
        (await req("/landlord/listings/submissions", input)).status,
        401,
      );
      assert.equal(
        (await req("/landlord/listings/submissions", input, other.token))
          .status,
        404,
      );
      const insufficient = await req(
        "/landlord/listings/submissions",
        { ...input, requestId: randomUUID(), media: media.slice(0, 2) },
        owner.token,
      );
      assert.equal(insufficient.status, 400);
      const prepared = await req(
        "/landlord/listings/submissions",
        input,
        owner.token,
      );
      assert.equal(prepared.status, 200, JSON.stringify(prepared));
      assert.equal(
        (await req("/landlord/listings/submissions", input, owner.token)).data
          .listing.id,
        listingId,
      );
      assert.equal(await db.listingRevision.count({ where: { listingId } }), 1);
      assert.equal(
        (
          await req(
            `/landlord/listings/submissions/${input.requestId}/complete`,
            {},
            other.token,
          )
        ).status,
        404,
      );
      const completed = await req(
        `/landlord/listings/submissions/${input.requestId}/complete`,
        {},
        owner.token,
      );
      assert.equal(completed.status, 202);
      assert.equal(completed.data.moderationStatus, "pending");
      const decision = {
        revision: 1,
        decision: "approved",
        reason: "Đã đối chiếu mặt bằng và hình ảnh thực tế",
        checks: Array(6).fill("pass"),
      };
      assert.equal(
        (
          await req(
            `/admin/listings/${listingId}/decision`,
            decision,
            owner.token,
          )
        ).status,
        403,
      );
      const approved = await req(
        `/admin/listings/${listingId}/decision`,
        decision,
        admin.token,
      );
      assert.equal(approved.status, 200, JSON.stringify(approved));
      const row = await db.listing.findUnique({
        where: { id: listingId },
        include: { room: { include: { property: true } } },
      });
      assert.equal(row.room.maxTenants, null);
      assert.equal(row.room.property.landlordId, owner.id);
      assert.equal(row.room.property.latitude, draft.latitude);
      for (const key of ["maxTenants", "bedrooms", "loft", "pets", "kitchen"])
        assert.equal(Object.hasOwn(row.draft, key), false);
      const published = await req(
        `/rentals/${listingId}`,
        undefined,
        undefined,
        "GET",
      );
      assert.equal(published.status, 200, JSON.stringify(published));
      assert.equal(published.data.property.propertyType, "COMMERCIAL_SPACE");
      assert.equal(published.data.maxTenants, null);
      assert.equal(published.data.gallery.length, 3);
      assert.equal(published.data.video, null);
      const filtered = await req(
        "/rentals?propertyType=COMMERCIAL_SPACE",
        undefined,
        undefined,
        "GET",
      );
      assert.equal(filtered.status, 200);
      assert.ok(filtered.data.some((listing) => listing.id === listingId));
      const residential = await req(
        "/rentals?propertyType=APARTMENT",
        undefined,
        undefined,
        "GET",
      );
      assert.equal(
        residential.data.some((listing) => listing.id === listingId),
        false,
      );
    } finally {
      if (db && ids.length) {
        const where = { ownerId: { in: ids } };
        const listings = await db.listing.findMany({
          where,
          select: { id: true },
        });
        const listingIds = listings.map((listing) => listing.id);
        await db.listingUsage.deleteMany({ where: { userId: { in: ids } } });
        await db.listingPublication.deleteMany({
          where: { listingId: { in: listingIds } },
        });
        await db.listingRevision.deleteMany({
          where: { listingId: { in: listingIds } },
        });
        await db.listing.deleteMany({ where });
        await db.room.deleteMany({
          where: { property: { landlordId: { in: ids } } },
        });
        await db.property.deleteMany({ where: { landlordId: { in: ids } } });
        await db.mediaAsset.deleteMany({ where });
        await db.listingGrant.deleteMany({ where: { userId: { in: ids } } });
        await db.user.deleteMany({ where: { id: { in: ids } } });
      }
      await app?.close();
      if (previous === undefined) delete process.env.DATABASE_URL;
      else process.env.DATABASE_URL = previous;
    }
  },
);
