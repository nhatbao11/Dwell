import "reflect-metadata";
import assert from "node:assert/strict";
import { test } from "node:test";
import { randomUUID } from "node:crypto";
import { Test } from "@nestjs/testing";
import { BadRequestException } from "@nestjs/common";
import { AppModule } from "../dist/app.module.js";
import { AuthConfig } from "../dist/config/auth.config.js";
import { testAuthConfig } from "./auth-fixture.mjs";
import { PrismaService } from "../dist/database/prisma.service.js";
import { configureApp } from "../dist/configure-app.js";
import { readEnvironment } from "../dist/config/environment.js";
import { StorageService } from "../dist/modules/listings/storage.service.js";
import { GeocodingService } from "../dist/modules/listings/geocoding.service.js";
import { MediaJobQueue } from "../dist/modules/listings/media-job.queue.js";
import { MediaService } from "../dist/modules/listings/media.service.js";
import { SubmissionCoordinator } from "../dist/modules/listings/submission-coordinator.service.js";
import { SubmissionsService } from "../dist/modules/listings/submissions.service.js";

import { validDraft } from "./listing-fixture.mjs";

test(
  "batch submission validates before uploads, persists retry intent, survives Redis outage and finalizes only verified media",
  { skip: !process.env.TEST_DATABASE_URL },
  async () => {
    const target = new URL(process.env.TEST_DATABASE_URL);
    assert.ok(
      ["localhost", "127.0.0.1"].includes(target.hostname),
      "Requires disposable local DB",
    );
    const previous = process.env.DATABASE_URL;
    process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
    const previousRedis = process.env.REDIS_URL;
    process.env.REDIS_URL ||= "redis://127.0.0.1:55440";
    let app, db;
    const owners = [];
    const durable = new Set();
    const dispatches = [];
    const dispatchTimeouts = [];
    const removedSources = [];
    let redisDown = true;
    try {
      const module = await Test.createTestingModule({ imports: [AppModule] })
        .overrideProvider(AuthConfig)
        .useValue(testAuthConfig)
        .overrideProvider(StorageService)
        .useValue({
          assertReady() {},
          uploadUrl: async (key) => "https://upload.example.test/" + key,
          publicUrl: (key) => "https://media.example.test/" + key,
          verifyUpload: async (key) => durable.has(key),
          removeMany: async (keys) => {
            removedSources.push(...keys);
          },
        })
        .overrideProvider(GeocodingService)
        .useValue({
          resolve: async (query) => ({
            latitude: query.latitude,
            longitude: query.longitude,
            address: "Đường D",
            ward: "Phường 25",
            district: "Quận Bình Thạnh",
            province: "TP. Hồ Chí Minh",
            label: "Đường D",
            precision: "street",
          }),
          locate: async (d) => {
            if (!d.locationConfirmed)
              throw new BadRequestException({
                code: "LOCATION_REQUIRED",
                message: "Confirm location",
              });
            return { latitude: d.latitude, longitude: d.longitude };
          },
        })
        .overrideProvider(MediaJobQueue)
        .useValue({
          enqueueMany: async (ids, timeoutMs) => {
            if (ids.length) dispatchTimeouts.push(timeoutMs);
            if (redisDown) throw new Error("Redis offline");
            dispatches.push(...ids);
          },
        })
        .compile();
      app = module.createNestApplication({ logger: false });
      configureApp(app, readEnvironment({}));
      await app.listen(0, "127.0.0.1");
      db = app.get(PrismaService);
      const base = (await app.getUrl()) + "/api/v1";
      const req = async (path, body, token, method = "POST") => {
        const r = await fetch(base + path, {
          method,
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          ...(method === "GET" ? {} : { body: JSON.stringify(body) }),
        });
        return { status: r.status, ...(await r.json()) };
      };
      const account = async () => {
        const email = `async-${randomUUID()}@example.test`,
          password = "Async listing password 2026";
        const r = await req("/auth/register", {
          email,
          password,
          phone: "0912345678",
          fullName: "Async test",
          initialRole: "LANDLORD",
        });
        assert.equal(r.status, 201);
        owners.push(r.data.id);
        const login = await req("/auth/login", { email, password });
        return { id: r.data.id, token: login.data.accessToken };
      };
      const owner = await account(),
        other = await account();
      const lookupPath =
        "/landlord/listings/location?mode=reverse&latitude=10.8&longitude=106.7";
      assert.equal(
        (await req(lookupPath, undefined, undefined, "GET")).status,
        401,
      );
      const located = await req(lookupPath, undefined, owner.token, "GET");
      assert.equal(located.status, 200);
      assert.equal(located.data.latitude, 10.8);
      assert.equal(
        (
          await req(
            "/landlord/listings/location?mode=reverse&latitude=abc&longitude=106.7",
            undefined,
            owner.token,
            "GET",
          )
        ).status,
        400,
      );
      const draft = { ...(await validDraft()), rent: "Thương Lượng" };
      const input = {
        requestId: randomUUID(),
        version: 0,
        draft,
        cover: 0,
        media: [],
        files: Array.from({ length: 6 }, (_, i) => ({
          slot: i === 5 ? "video" : `photo-${i}`,
          name: i === 5 ? "phone.mov" : `image-${i}.jpg`,
          mime: i === 5 ? "video/quicktime" : "image/jpeg",
          size: 1000,
          fingerprint: String(i + 1).repeat(64),
        })),
      };
      let r = await req(
        "/landlord/listings/submissions",
        { ...input, draft: { ...draft, locationConfirmed: false } },
        owner.token,
      );
      assert.equal(r.error.code, "LOCATION_REQUIRED");
      assert.equal(
        await db.mediaAsset.count({ where: { ownerId: owner.id } }),
        0,
      );
      assert.equal(await db.listing.count({ where: { ownerId: owner.id } }), 0);
      r = await req("/landlord/listings/submissions", input, owner.token);
      assert.equal(r.status, 200);
      assert.equal(r.data.grants.length, 6);
      assert.equal(r.data.listing.state, "uploading");
      const listing = r.data.listing;
      const savedRow = await db.listing.findUnique({
        where: { id: listing.id },
      });
      const savedRevision = await db.listingRevision.findUnique({
        where: { id: input.requestId },
      });
      for (const saved of [savedRow, savedRevision]) {
        assert.equal(saved.draft.rent, "Thương Lượng");
        assert.equal(Object.hasOwn(saved.draft, "closeTime"), false);
        assert.equal(Object.hasOwn(saved.draft, "otherRules"), false);
        assert.equal(
          saved.draft.fees.some((f) => f.name === "Phí khác"),
          false,
        );
      }
      assert.equal(
        listing.draft.closeTime,
        "",
        "API hydrates omitted fields for the form",
      );
      const service = app.get(SubmissionsService);
      const retried = await Promise.all([
        service.prepare(owner.id, input),
        service.prepare(owner.id, input),
      ]);
      assert.equal(retried[0].listing.id, listing.id);
      assert.equal(
        await db.mediaAsset.count({ where: { ownerId: owner.id } }),
        6,
      );
      assert.equal(
        await db.listingRevision.count({ where: { listingId: listing.id } }),
        1,
      );
      await assert.rejects(service.prepare(other.id, input));
      await assert.rejects(
        service.prepare(owner.id, {
          ...input,
          draft: {
            ...draft,
            title: "Phòng trọ - Nội dung khác đủ dài - Bến Thành",
          },
        }),
      );
      r = await req(
        `/landlord/listings/submissions/${input.requestId}/complete`,
        {},
        other.token,
      );
      assert.equal(r.status, 404);
      r = await req(
        `/landlord/listings/submissions/${input.requestId}/complete`,
        {},
        owner.token,
      );
      assert.equal(r.status, 400);
      assert.equal(
        (
          await db.listingRevision.findUnique({
            where: { id: input.requestId },
          })
        ).status,
        "uploading",
      );
      const assets = await db.mediaAsset.findMany({
        where: { ownerId: owner.id },
      });
      assets.forEach((a) => durable.add(a.stagingKey));
      r = await req(
        `/landlord/listings/submissions/${input.requestId}/complete`,
        {},
        owner.token,
      );
      assert.equal(r.status, 202);
      assert.equal(r.data.state, "processing");
      assert.ok(
        dispatchTimeouts.includes(1500),
        "request dispatch has a short wait budget",
      );
      assert.equal(
        r.data.assets.some((a) => a.status !== "READY"),
        true,
      );
      const coordinator = app.get(SubmissionCoordinator);
      redisDown = false;
      await db.listingRevision.update({
        where: { id: input.requestId },
        data: { mediaCheckAt: new Date(0) },
      });
      await coordinator.reconcile();
      assert.equal(new Set(dispatches).size, 6);
      await db.mediaAsset.updateMany({
        where: { ownerId: owner.id },
        data: { status: "READY", mediaKey: "media/test.webp" },
      });
      await coordinator.assetFinished(assets[0].id);
      assert.equal(
        (
          await db.listingRevision.findUnique({
            where: { id: input.requestId },
          })
        ).status,
        "pending",
      );
      // A duplicate completion or delayed worker may not overwrite an admin decision.
      await db.listingRevision.update({
        where: { id: input.requestId },
        data: { status: "approved" },
      });
      await coordinator.assetFinished(assets[0].id);
      r = await req(
        `/landlord/listings/submissions/${input.requestId}/complete`,
        {},
        owner.token,
      );
      assert.equal(r.status, 202);
      assert.equal(r.data.moderationStatus, "approved");
      assert.equal(r.data.state, "approved");
      assert.equal(r.data.canPublish, true);
      const snapshot = await db.listingRevision.findUnique({
        where: { id: input.requestId },
      });
      assert.equal(snapshot.draft.title, draft.title);
      assert.equal(snapshot.latitude, 10.8);
      // Reusing verified media should enter moderation immediately, without waiting for a worker tick.
      const reusedId = randomUUID();
      const reused = await service.prepare(owner.id, {
        ...input,
        requestId: reusedId,
        files: [],
        media: input.files.map((file) => ({
          slot: file.slot,
          assetId: assets.find(
            (asset) => asset.fingerprint === file.fingerprint,
          ).id,
        })),
      });
      assert.equal(
        reused.grants.some((grant) => grant.uploadUrl),
        false,
      );
      const dispatched = dispatches.length;
      const accepted = await service.complete(owner.id, reusedId);
      assert.equal(accepted.moderationStatus, "pending");
      assert.equal(
        dispatches.length,
        dispatched,
        "verified files are not dispatched again",
      );
      // Step 3 can stage media without submitting a listing or starting validation.
      const listingCount = await db.listing.count({
        where: { ownerId: owner.id },
      });
      const staged = await req(
        "/landlord/media",
        {
          name: "background.mov",
          mime: "video/quicktime",
          size: 1200,
          fingerprint: "a".repeat(64),
        },
        owner.token,
      );
      assert.equal(staged.status, 201);
      assert.ok(staged.data.uploadUrl);
      assert.equal(dispatches.length, dispatched);
      assert.equal(
        await db.listing.count({ where: { ownerId: owner.id } }),
        listingCount,
      );
      const stagedAsset = await db.mediaAsset.findUniqueOrThrow({
        where: { id: staged.data.id },
      });
      assert.equal(
        Date.parse(staged.data.expiresAt),
        stagedAsset.expiresAt.getTime(),
      );
      assert.equal(stagedAsset.status, "PENDING");
      const stagedInput = {
        ...input,
        requestId: randomUUID(),
        files: [],
        media: input.files.map((file) => ({
          slot: file.slot,
          assetId:
            file.slot === "video"
              ? staged.data.id
              : assets.find((asset) => asset.fingerprint === file.fingerprint)
                  .id,
        })),
      };
      await assert.rejects(
        service.prepare(other.id, stagedInput),
        (error) => error.getStatus() === 400,
      );
      await db.mediaAsset.update({
        where: { id: staged.data.id },
        data: { expiresAt: new Date(0) },
      });
      await assert.rejects(
        service.prepare(owner.id, stagedInput),
        (error) => error.getStatus() === 400,
      );
      await db.mediaAsset.update({
        where: { id: staged.data.id },
        data: { expiresAt: new Date(Date.now() + 3600000) },
      });
      await service.prepare(owner.id, stagedInput);
      await assert.rejects(
        service.complete(owner.id, stagedInput.requestId),
        (error) => error.getStatus() === 400,
      );
      assert.equal(
        dispatches.length,
        dispatched,
        "missing staged bytes never dispatch or enter moderation",
      );
      durable.add(stagedAsset.stagingKey);
      const backgroundAccepted = await service.complete(
        owner.id,
        stagedInput.requestId,
      );
      assert.equal(backgroundAccepted.moderationStatus, "processing");
      assert.deepEqual(dispatches.slice(dispatched), [staged.data.id]);
      const mediaService = app.get(MediaService);
      const expiringInput = {
        name: "abandoned.jpg",
        mime: "image/jpeg",
        size: 1000,
        fingerprint: "b".repeat(64),
      };
      const oldGrant = await mediaService.create(owner.id, expiringInput);
      const oldAsset = await db.mediaAsset.update({
        where: { id: oldGrant.id },
        data: { expiresAt: new Date(Date.now() + 60000) },
      });
      const newGrant = await mediaService.create(owner.id, expiringInput);
      assert.notEqual(
        newGrant.id,
        oldGrant.id,
        "an almost expired grant cannot be reused for a new upload",
      );
      await db.mediaAsset.update({
        where: { id: oldGrant.id },
        data: { expiresAt: new Date(0) },
      });
      await mediaService.cleanup();
      assert.ok(removedSources.includes(oldAsset.stagingKey));
      assert.equal(
        (await db.mediaAsset.findUniqueOrThrow({ where: { id: oldGrant.id } }))
          .status,
        "REJECTED",
        "abandoned staging is cleaned without submitting a listing",
      );
      assert.equal(
        (await db.mediaAsset.findUniqueOrThrow({ where: { id: newGrant.id } }))
          .status,
        "PENDING",
        "a valid new grant survives cleanup",
      );
    } finally {
      if (db) {
        const listings = await db.listing.findMany({
          where: { ownerId: { in: owners } },
          select: { id: true },
        });
        await db.listingRevision.deleteMany({
          where: { listingId: { in: listings.map((l) => l.id) } },
        });
        await db.listing.deleteMany({ where: { ownerId: { in: owners } } });
        await db.mediaAsset.deleteMany({ where: { ownerId: { in: owners } } });
        await db.authSession.deleteMany({ where: { userId: { in: owners } } });
        await db.user.deleteMany({ where: { id: { in: owners } } });
      }
      await app?.close();
      if (previous === undefined) delete process.env.DATABASE_URL;
      else process.env.DATABASE_URL = previous;
      if (previousRedis === undefined) delete process.env.REDIS_URL;
      else process.env.REDIS_URL = previousRedis;
    }
  },
);
