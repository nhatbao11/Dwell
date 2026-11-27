import { AuthConfig } from "../dist/config/auth.config.js";
import { testAuthConfig } from "./auth-fixture.mjs";
import "reflect-metadata";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { Test } from "@nestjs/testing";
import * as argon2 from "argon2";
import { AppModule } from "../dist/app.module.js";
import { PrismaService } from "../dist/database/prisma.service.js";
import { Prisma } from "../dist/generated/prisma/client.js";
import { AuthService } from "../dist/modules/auth/auth.service.js";
import { PasswordService } from "../dist/modules/auth/password.service.js";
import { configureApp } from "../dist/configure-app.js";
import { readEnvironment } from "../dist/config/environment.js";

const password = "Dwell learning password 2026";
function input(overrides = {}) {
  return {
    fullName: "Nguyễn Quốc Bảo",
    email: `${randomUUID()}@example.com`,
    phone: "0912345678",
    password,
    initialRole: "TENANT",
    ...overrides,
  };
}

test("unit: passwords use independently salted Argon2id hashes and preserve spaces", async () => {
  const service = new PasswordService();
  const original = ` ${password} `;
  const [first, second] = await Promise.all([
    service.hash(original),
    service.hash(original),
  ]);
  assert.match(first, /^\$argon2id\$/);
  assert.notEqual(first, second);
  assert.equal(await argon2.verify(first, original), true);
  assert.equal(await argon2.verify(first, original.trim()), false);
});

test("unit: registration normalizes identity, selects safe fields and translates DB conflicts", async () => {
  let query;
  const service = new AuthService(
    {
      user: {
        create: async (value) => {
          query = value;
          return { id: "test-id", roles: [{ roleCode: "TENANT" }] };
        },
      },
    },
    { hash: async () => "hashed-password" },
  );
  const result = await service.register(
    input({ email: "  BAO@example.com  ", fullName: "  Bảo  " }),
  );
  assert.equal(query.data.id, "TEN001");
  assert.equal(query.data.email, "bao@example.com");
  assert.equal(query.data.fullName, "Bảo");
  assert.equal(query.data.passwordHash, "hashed-password");
  assert.equal(query.select.passwordHash, undefined);
  assert.deepEqual(result.roles, ["TENANT"]);
  const conflict = new Prisma.PrismaClientKnownRequestError("duplicate", {
    code: "P2002",
    clientVersion: "7.10.1",
  });
  const failing = new AuthService(
    {
      user: {
        create: async () => {
          throw conflict;
        },
      },
    },
    { hash: async () => "hash" },
  );
  await assert.rejects(
    failing.register(input()),
    (error) =>
      error.getStatus() === 409 &&
      error.getResponse().code === "EMAIL_ALREADY_EXISTS",
  );
});

async function withApp(run) {
  const databaseUrl = process.env.TEST_DATABASE_URL;
  const previous = process.env.DATABASE_URL;
  process.env.DATABASE_URL = databaseUrl;
  let app;
  const emails = [];
  try {
    const module = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(AuthConfig)
      .useValue(testAuthConfig)
      .compile();
    app = module.createNestApplication({ logger: false });
    configureApp(app, readEnvironment({}));
    await app.listen(0, "127.0.0.1");
    const prisma = app.get(PrismaService);
    const base = await app.getUrl();
    const post = async (data) => {
      if (typeof data.email === "string")
        emails.push(data.email.trim().toLowerCase());
      return fetch(`${base}/api/v1/auth/register`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(data),
      });
    };
    await run({ prisma, post, app, base });
  } finally {
    if (app) {
      // Remove only identities created by this test; never clear existing tables.
      await app
        .get(PrismaService)
        .user.deleteMany({ where: { email: { in: emails } } });
      await app.close();
    }
    if (previous === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = previous;
  }
}
const dbOptions = { skip: !process.env.TEST_DATABASE_URL };

test(
  "e2e: HTTP registration persists a safe account with either public role",
  dbOptions,
  async () => {
    await withApp(async ({ prisma, post, base }) => {
      for (const initialRole of ["TENANT", "LANDLORD"]) {
        const data = input({
          initialRole,
          email: `  ${randomUUID().toUpperCase()}@EXAMPLE.COM  `,
        });
        const response = await post(data);
        assert.equal(response.status, 201);
        const body = await response.json();
        assert.equal(body.success, true);
        assert.match(
          body.data.id,
          initialRole === "LANDLORD" ? /^LOR\d{3,}$/ : /^TEN\d{3,}$/,
        );
        assert.equal(body.data.email, data.email.trim().toLowerCase());
        assert.deepEqual(body.data.roles, [initialRole]);
        assert.equal(body.data.emailVerifiedAt, null);
        assert.equal(body.data.phoneVerifiedAt, null);
        assert.equal(body.data.password, undefined);
        assert.equal(body.data.passwordHash, undefined);
        const stored = await prisma.user.findUniqueOrThrow({
          where: { id: body.data.id },
          include: { roles: true },
        });
        assert.equal(await argon2.verify(stored.passwordHash, password), true);
        assert.equal(stored.roles.length, 1);
      }
      const spec = await (await fetch(`${base}/api/docs-json`)).json();
      assert.ok(spec.paths["/api/v1/auth/register"].post.responses[201]);
      assert.equal(
        spec.components.schemas.RegisterDto.properties.password.writeOnly,
        true,
      );
    });
  },
);

test(
  "e2e: invalid types, short passwords, extra fields and privileged roles are rejected",
  dbOptions,
  async () => {
    await withApp(async ({ post }) => {
      for (const changes of [
        { initialRole: "ADMIN" },
        { password: "short" },
        { fullName: "   " },
        { email: 123 },
        { isVerified: true },
      ]) {
        const response = await post(input(changes));
        assert.equal(response.status, 400);
        assert.equal((await response.json()).error.code, "VALIDATION_ERROR");
      }
    });
  },
);

test(
  "e2e: concurrent normalized duplicates create exactly one account and one role",
  dbOptions,
  async () => {
    await withApp(async ({ prisma, post }) => {
      const data = input();
      const responses = await Promise.all([
        post(data),
        post({ ...data, email: data.email.toUpperCase() }),
      ]);
      assert.deepEqual(
        responses.map((value) => value.status).sort(),
        [201, 409],
      );
      const rejected = await responses
        .find((value) => value.status === 409)
        .json();
      assert.equal(rejected.error.code, "EMAIL_ALREADY_EXISTS");
      const accounts = await prisma.user.findMany({
        where: { email: data.email },
        include: { roles: true },
      });
      assert.equal(accounts.length, 1);
      assert.equal(accounts[0].roles.length, 1);
    });
  },
);

test(
  "e2e: a failed role assignment rolls back account creation",
  dbOptions,
  async () => {
    await withApp(async ({ prisma, app, post }) => {
      const data = input({ initialRole: "NONEXISTENT_ROLE" });
      // Track this identity for cleanup, and verify the public API rejects it first.
      assert.equal((await post(data)).status, 400);
      await assert.rejects(app.get(AuthService).register(data));
      assert.equal(
        await prisma.user.count({ where: { email: data.email } }),
        0,
      );
    });
  },
);

test(
  "e2e: sixth registration request within one minute is throttled",
  dbOptions,
  async () => {
    await withApp(async ({ post }) => {
      for (let i = 0; i < 5; i++)
        assert.equal((await post(input({ password: "short" }))).status, 400);
      assert.equal((await post(input())).status, 429);
    });
  },
);
