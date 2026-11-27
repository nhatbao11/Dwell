import "reflect-metadata";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { PrismaService } from "../dist/database/prisma.service.js";
import { generateNextUserId } from "../dist/common/user-id.js";
import { generateNextListingId } from "../dist/common/listing-id.js";
import { CommunicationsService } from "../dist/modules/communications/communications.service.js";
import { SessionsService } from "../dist/modules/auth/sessions.service.js";
import { validDraft } from "./listing-fixture.mjs";

test(
  "communications: real transactions, retries, visibility, appointment versions and session revocation",
  {
    skip: !process.env.TEST_DATABASE_URL,
  },
  async () => {
    const previous = process.env.DATABASE_URL;
    process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
    const db = new PrismaService();
    const users = [];
    const listings = [];
    const properties = [];
    const emissions = [];
    const service = new CommunicationsService(
      db,
      {
        emitToParticipants: async (...args) => {
          emissions.push(args);
        },
      },
      { publicUrl: (key) => key },
    );
    try {
      for (const label of ["tenant", "owner-a", "owner-b", "outsider"]) {
        const roleCode = label.startsWith("owner") ? "LANDLORD" : "TENANT";
        const id = await generateNextUserId(db, roleCode);
        users.push(
          await db.user.create({
            data: {
              id,
              email: `${label}-${randomUUID()}@example.test`,
              fullName: label,
              phone: "0912345678",
              passwordHash: "test-only",
              roles: {
                create: {
                  roleCode,
                },
              },
            },
          }),
        );
      }
      const [tenant, ownerA, ownerB, outsider] = users;
      const draft = await validDraft();
      for (const owner of [ownerA, ownerB]) {
        const property = await db.property.create({
          data: {
            landlordId: owner.id,
            address: draft.address,
            ward: draft.ward,
            district: draft.district,
            province: draft.province,
            latitude: draft.latitude,
            longitude: draft.longitude,
          },
        });
        properties.push(property.id);
        const room = await db.room.create({
          data: {
            propertyId: property.id,
            roomNumber: "1",
            areaSqm: 25,
            basePriceMonthly: 3000000,
            maxTenants: 2,
          },
        });
        const listingId = await generateNextListingId(db);
        const listing = await db.listing.create({
          data: {
            id: listingId,
            ownerId: owner.id,
            roomId: room.id,
            draft,
            media: [],
            cover: 0,
          },
        });
        listings.push(listing);
        const revision = await db.listingRevision.create({
          data: {
            listingId: listing.id,
            revision: 1,
            draft,
            media: [],
            cover: 0,
            latitude: draft.latitude,
            longitude: draft.longitude,
            status: "approved",
          },
        });
        await db.listingPublication.create({
          data: {
            listingId: listing.id,
            revisionId: revision.id,
            expiresAt: new Date(Date.now() + 86_400_000),
          },
        });
      }
      const opened = await service.create(tenant.id, {
        listingId: listings[0].id,
      });
      const other = await service.create(tenant.id, {
        listingId: listings[1].id,
      });
      const conversationId = opened.conversation.id;
      const key = randomUUID();
      const results = await Promise.all(
        Array.from({ length: 5 }, () =>
          service.send(tenant.id, conversationId, {
            content: "same request",
            clientMessageId: key,
          }),
        ),
      );
      assert.equal(new Set(results.map((m) => m.id)).size, 1);
      assert.equal(
        await db.conversationMessage.count({ where: { conversationId } }),
        1,
      );
      assert.equal(emissions.length, 1);
      assert.ok(
        (
          await db.conversation.findUniqueOrThrow({
            where: { id: conversationId },
          })
        ).lastMessageAt,
      );
      const openingKey = randomUUID();
      // Hold the opening transaction after its advisory lock. The sender must
      // wait for the conversation row, rather than hold it and wait for that
      // advisory lock (the production deadlock reported by CI).
      let releaseOpening, openingLocked, senderStarted;
      const openingGate = new Promise((resolve) => {
        releaseOpening = resolve;
      });
      const openingReady = new Promise((resolve) => {
        openingLocked = resolve;
      });
      const senderReady = new Promise((resolve) => {
        senderStarted = resolve;
      });
      let transactionNumber = 0;
      const racingDb = new Proxy(db, {
        get(target, property) {
          if (property !== "$transaction") return Reflect.get(target, property);
          return (run) =>
            target.$transaction(async (tx) => {
              const opening = transactionNumber++ === 0;
              const [{ pid }] =
                await tx.$queryRaw`SELECT pg_backend_pid() AS pid`;
              if (!opening) senderStarted(pid);
              return run(
                new Proxy(tx, {
                  get(client, method) {
                    if (method !== "$executeRaw")
                      return Reflect.get(client, method);
                    return async (...args) => {
                      const result = await client.$executeRaw(...args);
                      if (opening) {
                        openingLocked();
                        await openingGate;
                      }
                      return result;
                    };
                  },
                }),
              );
            });
        },
      });
      const racingService = new CommunicationsService(
        racingDb,
        { emitToParticipants: async (...args) => emissions.push(args) },
        { publicUrl: (key) => key },
      );
      const opening = racingService.create(tenant.id, {
        listingId: listings[0].id,
        initialMessage: "open and send",
        clientMessageId: openingKey,
      });
      // Attach handlers immediately so a failed operation cannot be unhandled
      // while the other transaction is deliberately paused.
      void opening.catch(() => {});
      let sending;
      let reopened, sent;
      try {
        await Promise.race([
          openingReady,
          opening.then(() => {
            throw new Error("Opening did not acquire the message lock");
          }),
        ]);
        sending = racingService.send(tenant.id, conversationId, {
          content: "open and send",
          clientMessageId: openingKey,
        });
        void sending.catch(() => {});
        const pid = await Promise.race([senderReady, sending]);
        const deadline = Date.now() + 3000;
        while (true) {
          const [activity] =
            await db.$queryRaw`SELECT wait_event_type FROM pg_stat_activity WHERE pid=${pid}::integer`;
          if (activity?.wait_event_type === "Lock") break;
          assert.ok(
            Date.now() < deadline,
            "sender should wait for the opening transaction",
          );
          await new Promise((resolve) => setTimeout(resolve, 10));
        }
        releaseOpening();
        [reopened, sent] = await Promise.all([opening, sending]);
      } finally {
        releaseOpening();
        await Promise.allSettled([opening, sending]);
      }
      assert.equal(
        reopened.message.id,
        sent.id,
        "opening and sending share a consistent lock order",
      );
      assert.equal(emissions.length, 2);
      await assert.rejects(
        service.send(tenant.id, other.conversation.id, {
          content: "same request",
          clientMessageId: key,
        }),
        (e) => e.status === 409,
      );
      await assert.rejects(
        service.create(tenant.id, {
          listingId: listings[1].id,
          initialMessage: "same request",
          clientMessageId: key,
        }),
        (e) => e.status === 409,
      );
      await assert.rejects(
        service.send(outsider.id, conversationId, {
          content: "unauthorized",
          clientMessageId: randomUUID(),
        }),
        (e) => e.status === 403,
      );

      await db.conversationMessage.createMany({
        data: Array.from({ length: 125 }, (_, i) => ({
          conversationId,
          senderId: tenant.id,
          content: `history ${i}`,
          createdAt: new Date(Date.UTC(2020, 0, 1, 0, i)),
        })),
      });
      const history = new Set();
      let cursor;
      do {
        const page = await service.messages(tenant.id, conversationId, {
          limit: 50,
          cursor,
        });
        page.items.forEach((message) => history.add(message.id));
        cursor = page.nextCursor;
      } while (cursor);
      assert.equal(history.size, 127, "all message pages remain accessible");

      const scheduledAt = new Date(Date.now() + 86_400_000).toISOString();
      const appointment = await service.createAppointment(
        tenant.id,
        conversationId,
        { scheduledAt },
      );
      await assert.rejects(
        service.act(tenant.id, appointment.id, {
          action: "CONFIRM",
          version: appointment.version,
        }),
        (e) => e.status === 403,
      );
      const concurrent = await Promise.allSettled([
        service.act(ownerA.id, appointment.id, {
          action: "CONFIRM",
          version: appointment.version,
        }),
        service.act(tenant.id, appointment.id, {
          action: "CANCEL",
          version: appointment.version,
        }),
      ]);
      assert.equal(
        concurrent.filter((r) => r.status === "fulfilled").length,
        1,
      );
      assert.equal(
        concurrent.find((r) => r.status === "rejected").reason.status,
        409,
      );

      await db.roomViewingAppointment.createMany({
        data: Array.from({ length: 105 }, (_, i) => ({
          conversationId,
          listingId: listings[0].id,
          roomId: listings[0].roomId,
          tenantId: tenant.id,
          landlordId: ownerA.id,
          proposedById: tenant.id,
          scheduledAt: new Date(Date.UTC(2020, 0, 1, 0, i)),
          status: "COMPLETED",
        })),
      });
      const appointmentIds = new Set();
      cursor = undefined;
      do {
        const page = await service.appointments(tenant.id, {
          limit: 100,
          cursor,
        });
        page.items.forEach((item) => appointmentIds.add(item.id));
        cursor = page.nextCursor;
      } while (cursor);
      assert.equal(
        appointmentIds.size,
        106,
        "new appointments survive more than 100 historical records",
      );

      for (const state of [
        "hidden",
        "expired",
        "occupied",
        "disabled",
        "archived",
      ]) {
        await db.listingPublication.updateMany({
          where: { listingId: listings[0].id },
          data: {
            status: state === "hidden" ? "PAUSED" : "ACTIVE",
            expiresAt: new Date(
              Date.now() + (state === "expired" ? -1 : 86_400_000),
            ),
          },
        });
        await db.room.update({
          where: { id: listings[0].roomId },
          data: { status: state === "occupied" ? "OCCUPIED" : "AVAILABLE" },
        });
        await db.user.update({
          where: { id: ownerA.id },
          data: { disabledAt: state === "disabled" ? new Date() : null },
        });
        await db.listing.update({
          where: { id: listings[0].id },
          data: { archivedAt: state === "archived" ? new Date() : null },
        });
        await assert.rejects(
          service.create(outsider.id, { listingId: listings[0].id }),
          (e) => e.status === 404,
          state,
        );
        await assert.rejects(
          service.createAppointment(tenant.id, conversationId, { scheduledAt }),
          (e) => e.status === 404,
          state,
        );
      }
      await db.conversation.update({
        where: { id: other.conversation.id },
        data: { status: "CLOSED" },
      });
      await assert.rejects(
        service.createAppointment(tenant.id, other.conversation.id, {
          scheduledAt,
        }),
        (e) => e.status === 409,
      );

      const sessions = new SessionsService(db, {}, {}, {});
      const session = await db.authSession.create({
        data: { userId: tenant.id, expiresAt: new Date(Date.now() + 60_000) },
      });
      const principal = { sessionId: session.id, user: { id: tenant.id } };
      assert.ok(
        (await sessions.activeWebSocketSessions([principal])).has(session.id),
      );
      await db.authSession.update({
        where: { id: session.id },
        data: { revokedAt: new Date() },
      });
      assert.equal(
        (await sessions.activeWebSocketSessions([principal])).size,
        0,
      );
      await db.authSession.update({
        where: { id: session.id },
        data: { revokedAt: null, expiresAt: new Date(0) },
      });
      assert.equal(
        (await sessions.activeWebSocketSessions([principal])).size,
        0,
      );
      await db.authSession.update({
        where: { id: session.id },
        data: { expiresAt: new Date(Date.now() + 60_000) },
      });
      await db.user.update({
        where: { id: tenant.id },
        data: { disabledAt: new Date() },
      });
      assert.equal(
        (await sessions.activeWebSocketSessions([principal])).size,
        0,
      );
    } finally {
      const listingIds = listings.map((l) => l.id);
      await db.conversation.deleteMany({
        where: { listingId: { in: listingIds } },
      });
      await db.listingPublication.deleteMany({
        where: { listingId: { in: listingIds } },
      });
      await db.listingRevision.deleteMany({
        where: { listingId: { in: listingIds } },
      });
      await db.listing.deleteMany({ where: { id: { in: listingIds } } });
      await db.room.deleteMany({ where: { propertyId: { in: properties } } });
      await db.property.deleteMany({ where: { id: { in: properties } } });
      await db.user.deleteMany({
        where: { id: { in: users.map((u) => u.id) } },
      });
      await db.$disconnect();
      if (previous === undefined) delete process.env.DATABASE_URL;
      else process.env.DATABASE_URL = previous;
    }
  },
);
