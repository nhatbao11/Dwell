import "reflect-metadata";
import assert from "node:assert/strict";
import { test } from "node:test";
import { CommunicationsService } from "../dist/modules/communications/communications.service.js";
import { CommunicationsGateway } from "../dist/modules/communications/communications.gateway.js";
import { SessionsService } from "../dist/modules/auth/sessions.service.js";

const tenantId = "00000000-0000-4000-8000-000000000001";
const landlordId = "00000000-0000-4000-8000-000000000002";

function appointment(overrides = {}) {
  return {
    status: "PENDING",
    proposedById: tenantId,
    tenantId,
    landlordId,
    scheduledAt: new Date(Date.now() + 86_400_000),
    ...overrides,
  };
}

test("viewing appointment actions enforce proposer and counterpart responsibilities", () => {
  const service = new CommunicationsService({}, {}, {});

  const confirmed = service.transition(appointment(), landlordId, {
    action: "CONFIRM",
    version: 1,
  });
  assert.equal(confirmed.status, "CONFIRMED");
  assert.ok(confirmed.confirmedAt instanceof Date);
  assert.throws(
    () =>
      service.transition(appointment(), tenantId, {
        action: "CONFIRM",
        version: 1,
      }),
    (error) => error.status === 403,
  );
  assert.throws(
    () =>
      service.transition(appointment(), landlordId, {
        action: "CANCEL",
        version: 1,
      }),
    (error) => error.status === 403,
  );
  assert.equal(
    service.transition(appointment(), tenantId, {
      action: "CANCEL",
      version: 1,
    }).status,
    "CANCELLED",
  );
});

test("past proposals cannot be confirmed but can still be cancelled or rescheduled", () => {
  const service = new CommunicationsService({}, {}, {});
  const past = appointment({ scheduledAt: new Date(0) });
  assert.throws(
    () => service.transition(past, landlordId, { action: "CONFIRM" }),
    (error) =>
      error.status === 400 && error.response.code === "SCHEDULE_IN_PAST",
  );
  assert.equal(
    service.transition(past, tenantId, { action: "CANCEL" }).status,
    "CANCELLED",
  );
  assert.equal(
    service.transition(past, landlordId, {
      action: "RESCHEDULE",
      scheduledAt: new Date(Date.now() + 86_400_000).toISOString(),
    }).status,
    "RESCHEDULE_PROPOSED",
  );
});

function messageFixture(previous) {
  const emissions = [];
  const updates = [];
  const conversation = {
    id: "conversation-A",
    tenantId,
    landlordId,
    status: "ACTIVE",
  };
  const tx = {
    $executeRaw: async () => 1,
    $queryRaw: async () => [{ id: conversation.id }],
    conversationMessage: {
      findUnique: async () => previous,
      create: async ({ data }) => ({
        ...data,
        id: "message-new",
        createdAt: new Date(),
      }),
    },
    conversation: {
      findUniqueOrThrow: async () => conversation,
      updateMany: async (input) => {
        updates.push(input);
        return { count: 1 };
      },
    },
  };
  const db = {
    conversation: { findUnique: async () => conversation },
    $transaction: async (run) => run(tx),
  };
  return {
    service: new CommunicationsService(
      db,
      { emitToParticipants: async (...args) => emissions.push(args) },
      {},
    ),
    emissions,
    updates,
    tx,
  };
}

test("message retry cannot leak a different conversation or silently replace content", async () => {
  for (const previous of [
    { conversationId: "conversation-B", content: "private" },
    { conversationId: "conversation-A", content: "different" },
  ]) {
    const { service, emissions, updates } = messageFixture(previous);
    await assert.rejects(
      service.send(tenantId, "conversation-A", {
        content: "hello",
        clientMessageId: "key",
      }),
      (error) =>
        error.status === 409 && error.response.code === "MESSAGE_ID_CONFLICT",
    );
    assert.equal(emissions.length, 0);
    assert.equal(updates.length, 0);
  }
});

test("same-message retries neither emit duplicates nor rewind inbox/read timestamps", async () => {
  const old = {
    id: "message-old",
    conversationId: "conversation-A",
    content: "hello",
    createdAt: new Date(0),
  };
  const { service, emissions, updates } = messageFixture(old);
  assert.deepEqual(
    await service.send(tenantId, "conversation-A", {
      content: "hello",
      clientMessageId: "key",
    }),
    old,
  );
  assert.equal(emissions.length, 0);
  assert.equal(updates.length, 0);
  const fresh = messageFixture(null);
  await fresh.service.send(tenantId, "conversation-A", {
    content: "hello",
    clientMessageId: "key",
  });
  assert.equal(fresh.emissions.length, 1);
  assert.ok(fresh.updates[0].where.OR[1].lastMessageAt.lt instanceof Date);
  assert.equal(fresh.updates[0].data.tenantLastReadAt, undefined);
});

test("opening a conversation uses the same availability rules as public rentals", async () => {
  let where;
  const service = new CommunicationsService(
    {
      listing: {
        findFirst: async (input) => {
          where = input.where;
          return null;
        },
      },
    },
    {},
    {},
  );
  await assert.rejects(
    service.create(tenantId, { listingId: "listing" }),
    (error) => error.status === 404,
  );
  assert.deepEqual(where.owner, { disabledAt: null });
  assert.deepEqual(where.room, { is: { status: "AVAILABLE" } });
  assert.equal(where.archivedAt, null);
  assert.equal(where.publications.some.status, "ACTIVE");
});

test("closed conversations and unavailable listings cannot accept viewing proposals", async () => {
  for (const status of ["CLOSED", "ACTIVE"]) {
    let created = false;
    const tx = {
      listing: { findFirst: async () => null },
      roomViewingAppointment: {
        create: async () => {
          created = true;
        },
      },
    };
    const service = new CommunicationsService(
      {
        conversation: {
          findUnique: async () => ({
            tenantId,
            landlordId,
            status,
            listingId: "listing",
          }),
        },
        $transaction: async (run) => run(tx),
      },
      {},
      {},
    );
    await assert.rejects(
      service.createAppointment(tenantId, "conversation", {
        scheduledAt: new Date(Date.now() + 86_400_000).toISOString(),
      }),
      (error) => error.status === (status === "CLOSED" ? 409 : 404),
    );
    assert.equal(created, false);
  }
});

test("realtime delivery disconnects revoked sessions and still reaches active devices", async () => {
  const delivered = [];
  const disconnected = [];
  const sockets = ["revoked", "active", "missing"].map((id) => ({
    data: {
      principal:
        id === "missing"
          ? undefined
          : { sessionId: id, user: { id: tenantId } },
    },
    emit: (...args) => delivered.push({ id, args }),
    disconnect: () => disconnected.push(id),
  }));
  const gateway = new CommunicationsGateway({
    activeWebSocketSessions: async (principals) => {
      assert.equal(principals.length, 2);
      return new Set(["active"]);
    },
  });
  gateway.server = { in: () => ({ fetchSockets: async () => sockets }) };
  await gateway.emitToParticipants(tenantId, landlordId, "message.created", {
    content: "private",
  });
  assert.deepEqual(disconnected, ["revoked", "missing"]);
  assert.deepEqual(
    delivered.map((item) => item.id),
    ["active"],
  );
});

test("socket authorization checks expiry, revocation and disabled users in one query", async () => {
  let query;
  const service = new SessionsService(
    {
      authSession: {
        findMany: async (input) => {
          query = input;
          return [{ id: "active" }];
        },
      },
    },
    {},
    {},
    {},
  );
  const principal = { sessionId: "active", user: { id: tenantId } };
  assert.deepEqual(
    [...(await service.activeWebSocketSessions([principal, principal]))],
    ["active"],
  );
  assert.deepEqual(query.where.OR, [{ id: "active", userId: tenantId }]);
  assert.equal(query.where.revokedAt, null);
  assert.deepEqual(query.where.user, { disabledAt: null });
  assert.ok(query.where.expiresAt.gt instanceof Date);
});

test("either participant can propose another time and only landlord completes a confirmed viewing", () => {
  const service = new CommunicationsService({}, {}, {});
  const scheduledAt = new Date(Date.now() + 86_400_000).toISOString();
  const rescheduled = service.transition(appointment(), landlordId, {
    action: "RESCHEDULE",
    version: 1,
    scheduledAt,
    note: "Sau giờ làm",
  });
  assert.equal(rescheduled.status, "RESCHEDULE_PROPOSED");
  assert.equal(rescheduled.proposedById, landlordId);
  assert.equal(rescheduled.note, "Sau giờ làm");

  const confirmed = appointment({ status: "CONFIRMED" });
  assert.equal(
    service.transition(confirmed, landlordId, {
      action: "COMPLETE",
      version: 2,
    }).status,
    "COMPLETED",
  );
  assert.throws(
    () =>
      service.transition(confirmed, tenantId, {
        action: "COMPLETE",
        version: 2,
      }),
    (error) => error.status === 403,
  );
  assert.equal(
    service.transition(confirmed, tenantId, {
      action: "CANCEL",
      version: 2,
    }).status,
    "CANCELLED",
  );
});

test("gateway announces readiness only after authentication and joining the recipient room", async () => {
  const calls = [];
  const principal = { user: { id: tenantId }, sessionId: "session" };
  const gateway = new CommunicationsGateway({
    authenticateWebSocket: async () => principal,
  });
  const socket = {
    handshake: { auth: { token: "ticket" }, headers: {} },
    data: {},
    join: async (room) => {
      calls.push(["join", room]);
    },
    emit: (event) => {
      calls.push(["emit", event]);
    },
    disconnect: () => {
      calls.push(["disconnect"]);
    },
  };
  await gateway.handleConnection(socket);
  assert.deepEqual(calls, [
    ["join", `user:${tenantId}`],
    ["emit", "communications.ready"],
  ]);
  calls.length = 0;
  socket.handshake.auth.token = "";
  await gateway.handleConnection(socket);
  assert.deepEqual(calls, [["disconnect"]]);
});

test("conversation summaries report the other participant's read acknowledgement", async () => {
  const tenantRead = new Date("2026-11-15T10:00:00Z");
  const landlordRead = new Date("2026-11-15T10:01:00Z");
  const row = {
    id: "conversation",
    tenantId,
    landlordId,
    tenantLastReadAt: tenantRead,
    landlordLastReadAt: landlordRead,
    tenant: { id: tenantId, fullName: "Tenant" },
    landlord: { id: landlordId, fullName: "Landlord" },
    listing: {
      id: "listing",
      draft: { title: "Room" },
      media: [],
      cover: 0,
      publications: [],
      archivedAt: null,
      owner: { disabledAt: null },
      room: {
        status: "AVAILABLE",
        areaSqm: 20,
        basePriceMonthly: 3000000,
        property: { province: "", district: "", ward: "" },
      },
    },
    messages: [],
    appointments: [],
  };
  const service = new CommunicationsService(
    {
      conversation: { findMany: async () => [row] },
      $queryRaw: async () => [],
    },
    {},
    {},
  );
  const tenantView = await service.list(tenantId, { limit: 20 });
  const landlordView = await service.list(landlordId, { limit: 20 });
  assert.equal(tenantView.items[0].counterpartLastReadAt, landlordRead);
  assert.equal(landlordView.items[0].counterpartLastReadAt, tenantRead);
});
