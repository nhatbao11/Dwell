import "reflect-metadata";
import assert from "node:assert/strict";
import { randomBytes, randomUUID, createHash } from "node:crypto";
import { test } from "node:test";
import { Test } from "@nestjs/testing";
import { AppModule } from "../dist/app.module.js";
import { AuthConfig } from "../dist/config/auth.config.js";
import { PrismaService } from "../dist/database/prisma.service.js";
import { configureApp } from "../dist/configure-app.js";
import { readEnvironment } from "../dist/config/environment.js";
import { testAuthConfig } from "./auth-fixture.mjs";
import {
  ResetMailQueue,
  sealMail,
  openMail,
} from "../dist/modules/auth/password-reset/reset-mail.queue.js";
import { PasswordResetConfig } from "../dist/modules/auth/password-reset/password-reset.config.js";
import { resolveTrustedClientTracker } from "../dist/modules/auth/guards/client-ip-throttler.guard.js";
import { ResetMailSender } from "../dist/modules/auth/password-reset/reset-mail.sender.js";
import { PasswordResetService } from "../dist/modules/auth/password-reset/password-reset.service.js";
const hash = (value) => createHash("sha256").update(value).digest("hex");
const payload = (email) => ({
  id: randomUUID(),
  email,
  token: randomBytes(32).toString("base64url"),
  requestedAt: Date.now(),
});

test("unit: reset mail jobs encrypt email and reset credentials, reject tampering", () => {
  const key = randomBytes(32),
    value = payload("private@example.com"),
    sealed = sealMail(value, key);
  assert.deepEqual(openMail(sealed, key), value);
  assert.equal(sealed.includes(value.token), false);
  assert.equal(sealed.includes(value.email), false);
  const bytes = Buffer.from(sealed, "base64url");
  bytes[bytes.length - 1] ^= 1;
  assert.throws(() => openMail(bytes.toString("base64url"), key));
  assert.throws(() => openMail(sealed, randomBytes(32)));
});

test("unit: producer connection is bounded and timed-out enqueue disconnects offline queue; trusted BFF IP signature verified", async () => {
  const prevEnabled = process.env.MAIL_ENABLED;
  const prevRedis = process.env.REDIS_URL;
  process.env.MAIL_ENABLED = "true";
  process.env.REDIS_URL = "redis://default:pass@example.upstash.io:6379";
  try {
    const config = new PasswordResetConfig(testAuthConfig);
    const producerOpts = config.connection();
    const workerOpts = config.workerConnection();
    assert.equal(producerOpts.maxRetriesPerRequest, 1);
    assert.equal(producerOpts.commandTimeout, 3500);
    assert.deepEqual(producerOpts.tls, { servername: "example.upstash.io" });
    assert.equal(producerOpts.retryStrategy(1), 200);
    assert.equal(producerOpts.retryStrategy(2), null);
    assert.equal(workerOpts.maxRetriesPerRequest, null);

    const queue = new ResetMailQueue(config);
    let disconnected = false;
    queue.producerConnection = {
      status: "connecting",
      disconnect() {
        disconnected = true;
      },
    };
    queue.queue = {
      add: () => new Promise(() => {}),
      close: async () => {},
    };
    await assert.rejects(
      () => queue.enqueue("timeout@example.com", 40),
      (err) => err.status === 503,
    );
    assert.equal(disconnected, true, "must synchronously disconnect producer");
    assert.equal(queue.queue, undefined);

    // Verify concurrent enqueues A & B on a "ready" producer:
    // A times out first while B is still running -> producer is retired from new requests,
    // does NOT disconnect B mid-flight, and guarantees disconnect() once B completes.
    let readyDisconnected = 0;
    let resolveJobB;
    let callCount = 0;
    queue.producerConnection = {
      status: "ready",
      disconnect() {
        readyDisconnected++;
      },
    };
    queue.queue = {
      add: () => {
        callCount++;
        if (callCount === 1) return new Promise(() => {});
        return new Promise((resolve) => {
          resolveJobB = resolve;
        });
      },
      close: async () => {},
    };
    const jobA = queue.enqueue("a@example.com", 30);
    const jobB = queue.enqueue("b@example.com", 500);
    await assert.rejects(jobA, (err) => err.status === 503);
    assert.equal(
      readyDisconnected,
      0,
      "must not disconnect ready producer while sibling enqueue B is still active",
    );
    assert.equal(queue.producer, undefined, "faulted producer must be retired");
    resolveJobB();
    await jobB;
    assert.equal(
      readyDisconnected,
      1,
      "retired producer must disconnect as soon as sibling enqueue B finishes",
    );
    // Also verify against a real local stalling TCP server that timed-out enqueue
    // disconnects the underlying socket and sends zero late job commands afterward.
    const { createServer } = await import("node:net");
    let receivedAfterTimeout = 0;
    let timedOut = false;
    const sockets = new Set();
    const tcpServer = createServer((socket) => {
      sockets.add(socket);
      socket.on("data", () => {
        if (timedOut) receivedAfterTimeout++;
      });
      socket.on("close", () => sockets.delete(socket));
    });
    await new Promise((resolve) => tcpServer.listen(0, "127.0.0.1", resolve));
    const port = tcpServer.address().port;
    process.env.REDIS_URL = `redis://127.0.0.1:${port}`;
    const realQueue = new ResetMailQueue(
      new PasswordResetConfig(testAuthConfig),
    );
    try {
      await assert.rejects(
        () => realQueue.enqueue("real-tcp-timeout@example.com", 60),
        (err) => err.status === 503,
      );
      timedOut = true;
      await new Promise((r) => setTimeout(r, 80));
      assert.equal(
        receivedAfterTimeout,
        0,
        "no Redis commands may be sent after producer timeout",
      );
    } finally {
      await realQueue.onModuleDestroy();
      for (const s of sockets) s.destroy();
      await new Promise((resolve) => tcpServer.close(resolve));
    }
  } finally {
    if (prevEnabled === undefined) delete process.env.MAIL_ENABLED;
    else process.env.MAIL_ENABLED = prevEnabled;
    if (prevRedis === undefined) delete process.env.REDIS_URL;
    else process.env.REDIS_URL = prevRedis;
  }

  const secret = "proxy-secret-key";
  const { createHmac } = await import("node:crypto");
  const sig = (ip) => createHmac("sha256", secret).update(ip).digest("hex");
  assert.equal(
    resolveTrustedClientTracker(
      {
        ip: "10.0.0.1",
        headers: {
          "x-dwell-client-ip": "198.51.100.7",
          "x-dwell-proxy-signature": sig("198.51.100.7"),
        },
      },
      secret,
      false,
    ),
    "bff:198.51.100.7",
  );
  // Two IPv6 addresses in the same /64 subnet must normalize to the exact same tracker across BFF, edge, and fallback
  const ipv6HostA = "2001:db8:abcd:0012::1";
  const ipv6HostB = "2001:db8:abcd:0012:ffff:1111:2222:3333";
  const trackerBffA = resolveTrustedClientTracker(
    {
      ip: "10.0.0.1",
      headers: {
        "x-dwell-client-ip": ipv6HostA,
        "x-dwell-proxy-signature": sig(ipv6HostA),
      },
    },
    secret,
    false,
  );
  const trackerBffB = resolveTrustedClientTracker(
    {
      ip: "10.0.0.1",
      headers: {
        "x-dwell-client-ip": ipv6HostB,
        "x-dwell-proxy-signature": sig(ipv6HostB),
      },
    },
    secret,
    false,
  );
  assert.equal(trackerBffA, "bff:2001:db8:abcd:12::/64");
  assert.equal(trackerBffB, trackerBffA);
  assert.equal(
    resolveTrustedClientTracker(
      { ip: "10.0.0.1", headers: { "x-real-ip": ipv6HostB } },
      secret,
      true,
    ),
    "edge:2001:db8:abcd:12::/64",
  );
  assert.equal(
    resolveTrustedClientTracker({ ip: ipv6HostA, headers: {} }, secret, false),
    "2001:db8:abcd:12::/64",
  );
  // Invalid IP strings must be rejected even if signed
  assert.equal(
    resolveTrustedClientTracker(
      {
        ip: "10.0.0.1",
        headers: {
          "x-dwell-client-ip": "not-an-ip",
          "x-dwell-proxy-signature": sig("not-an-ip"),
        },
      },
      secret,
      false,
    ),
    "10.0.0.1",
  );
  assert.equal(
    resolveTrustedClientTracker(
      {
        ip: "10.0.0.1",
        headers: {
          "x-dwell-client-ip": "198.51.100.7",
          "x-dwell-proxy-signature": "0".repeat(64),
          "x-forwarded-for": "1.2.3.4",
        },
      },
      secret,
      false,
    ),
    "10.0.0.1",
  );
});

test(
  "e2e: request → queued email → one-use reset → revoked sessions, email eligibility, expiry and races",
  { skip: !process.env.TEST_DATABASE_URL },
  async () => {
    const previous = process.env.DATABASE_URL;
    process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
    const queued = [],
      sent = [],
      ids = [];
    let app, db;
    try {
      const mod = await Test.createTestingModule({ imports: [AppModule] })
        .overrideProvider(AuthConfig)
        .useValue(testAuthConfig)
        .overrideProvider(ResetMailQueue)
        .useValue({ enqueue: async (email) => queued.push(payload(email)) })
        .overrideProvider(ResetMailSender)
        .useValue({
          send: async (email, token, id) => sent.push({ email, token, id }),
        })
        .compile();
      app = mod.createNestApplication({ logger: false });
      configureApp(app, readEnvironment({}));
      await app.listen(0, "127.0.0.1");
      db = app.get(PrismaService);
      const service = app.get(PasswordResetService),
        base = (await app.getUrl()) + "/api/v1/auth";
      async function req(path, body, token) {
        const res = await fetch(base + path, {
          method: body ? "POST" : "GET",
          headers: {
            ...(body ? { "Content-Type": "application/json" } : {}),
            ...(token ? { Authorization: "Bearer " + token } : {}),
          },
          ...(body ? { body: JSON.stringify(body) } : {}),
        });
        return { status: res.status, ...(await res.json()) };
      }
      const original = "Original password for reset testing 2026";
      const updated = " Updated password for reset testing 2026 ";
      async function account() {
        const email = `reset-${randomUUID()}@example.com`;
        const result = await req("/register", {
          fullName: "Password reset test",
          email,
          phone: "0912345678",
          password: original,
          initialRole: "TENANT",
        });
        assert.equal(result.status, 201);
        ids.push(result.data.id);
        return { email, id: result.data.id };
      }
      const user = await account(),
        disabled = await account();
      await db.user.update({
        where: { id: disabled.id },
        data: { disabledAt: new Date() },
      });
      const login1 = (
        await req("/login", { email: user.email, password: original })
      ).data;
      const login2 = (
        await req("/login", { email: user.email, password: original })
      ).data;
      const accepted = await req("/forgot-password", {
        email: " " + user.email.toUpperCase() + " ",
      });
      assert.equal(accepted.status, 202);
      assert.equal(queued[0].email, user.email);
      const unknown = await req("/forgot-password", {
        email: "missing-" + randomUUID() + "@example.com",
      });
      assert.equal(unknown.status, 404);
      assert.equal(unknown.error.code, "EMAIL_NOT_FOUND");
      assert.equal(unknown.error.message, "Email chưa được đăng ký.");
      assert.equal(queued.length, 1, "unknown email must not be queued");
      await assert.rejects(
        service.request(disabled.email),
        (error) => error.getResponse().code === "ACCOUNT_UNAVAILABLE",
      );
      assert.equal(queued.length, 1, "disabled account must not be queued");
      assert.equal(accepted.data.token, undefined);
      assert.equal(
        (
          await req("/forgot-password", {
            email: "bad",
            redirectUrl: "https://evil.example",
          })
        ).status,
        400,
      );
      assert.equal(
        (await req("/forgot-password", { email: user.email })).status,
        429,
      );
      await service.deliver(queued[0]);
      await service.deliver(queued[0]);
      await service.deliver(payload("unknown-worker@example.com"));
      await service.deliver(payload(disabled.email));
      assert.equal(sent.length, 1);
      assert.equal(sent[0].token, queued[0].token);
      const stored = await db.passwordReset.findUnique({
        where: { id: queued[0].id },
      });
      assert.equal(stored.tokenHash, hash(queued[0].token));
      assert.equal(stored.token, undefined);
      assert.ok(stored.sentAt);
      assert.ok(stored.expiresAt > Date.now());
      await service.deliver(payload(user.email));
      assert.equal(sent.length, 1, "cooldown must avoid extra mail");
      assert.equal(
        (
          await req("/reset-password", {
            token: queued[0].token,
            password: "short",
          })
        ).status,
        400,
      );
      assert.equal(
        (await req("/reset-password", { token: "invalid", password: updated }))
          .status,
        400,
      );
      const invalid = await req("/reset-password", {
        token: randomBytes(32).toString("base64url"),
        password: updated,
      });
      assert.equal(invalid.error.code, "INVALID_RESET_TOKEN");
      async function tokenFor(id, expiresAt = new Date(Date.now() + 60000)) {
        const token = randomBytes(32).toString("base64url");
        await db.passwordReset.create({
          data: { userId: id, tokenHash: hash(token), expiresAt },
        });
        return token;
      }
      const expired = await tokenFor(user.id, new Date(Date.now() - 1000));
      assert.equal(
        (await req("/reset-password", { token: expired, password: updated }))
          .error.code,
        "INVALID_RESET_TOKEN",
      );
      const other = await tokenFor(user.id);
      const reset = await req("/reset-password", {
        token: queued[0].token,
        password: updated,
      });
      assert.equal(reset.status, 200);
      assert.deepEqual(reset.data, { reset: true });
      for (const token of [login1.accessToken, login2.accessToken])
        assert.equal((await req("/me", undefined, token)).status, 401);
      assert.equal(
        (await req("/refresh", { refreshToken: login1.refreshToken })).status,
        401,
      );
      assert.equal(
        (await req("/login", { email: user.email, password: original })).status,
        401,
      );
      assert.equal(
        (await req("/login", { email: user.email, password: updated })).status,
        200,
      );
      assert.equal(
        (
          await req("/reset-password", {
            token: queued[0].token,
            password: original,
          })
        ).error.code,
        "INVALID_RESET_TOKEN",
      );
      await assert.rejects(service.reset(other, original));
      const race = await tokenFor(user.id);
      const results = await Promise.all(
        [service.reset(race, updated), service.reset(race, updated)].map((p) =>
          p.then(
            () => 200,
            (e) => e.getStatus(),
          ),
        ),
      );
      assert.deepEqual(results.sort(), [200, 400]);
      const disabledToken = await tokenFor(disabled.id);
      await assert.rejects(service.reset(disabledToken, updated));
      assert.equal(
        (await db.user.findUnique({ where: { id: user.id } })).phoneVerifiedAt,
        null,
        "reset must not verify unrelated phone",
      );
      const events = await db.authSession.count({
        where: { userId: user.id, revokedAt: null },
      });
      assert.equal(events, 0);
    } finally {
      if (db && ids.length)
        await db.user.deleteMany({ where: { id: { in: ids } } });
      await app?.close();
      if (previous === undefined) delete process.env.DATABASE_URL;
      else process.env.DATABASE_URL = previous;
    }
  },
);
