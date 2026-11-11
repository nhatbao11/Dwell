import "reflect-metadata";
import assert from "node:assert/strict";
import { randomUUID, createHash } from "node:crypto";
import { test } from "node:test";
import { Controller, Get, UseGuards } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { JwtService } from "@nestjs/jwt";
import {
  AuthConfig,
  readAuthSecrets,
  TOKEN_ISSUER,
  ACCESS_AUDIENCE,
} from "../dist/config/auth.config.js";
import { AuthModule } from "../dist/modules/auth/auth.module.js";
import { AppModule } from "../dist/app.module.js";
import { PrismaService } from "../dist/database/prisma.service.js";
import { JwtAuthGuard } from "../dist/modules/auth/guards/jwt-auth.guard.js";
import { RolesGuard } from "../dist/modules/auth/guards/roles.guard.js";
import { Roles } from "../dist/modules/auth/decorators/roles.decorator.js";
import { configureApp } from "../dist/configure-app.js";
import { readEnvironment } from "../dist/config/environment.js";
import { testAuthConfig } from "./auth-fixture.mjs";

const password = "Dwell learning password 2026";
const dbOptions = { skip: !process.env.TEST_DATABASE_URL };

class AdminProbe {
  read() {
    return { allowed: true };
  }
}
Controller("test-admin")(AdminProbe);
Get()(
  AdminProbe.prototype,
  "read",
  Object.getOwnPropertyDescriptor(AdminProbe.prototype, "read"),
);
UseGuards(JwtAuthGuard, RolesGuard)(AdminProbe);
Roles("ADMIN")(AdminProbe);

test("unit: JWT secrets are mandatory, long enough and independent", () => {
  assert.throws(() => readAuthSecrets({}), /32 bytes/);
  assert.throws(
    () =>
      readAuthSecrets({
        JWT_ACCESS_SECRET: "short",
        JWT_REFRESH_SECRET: "x".repeat(32),
      }),
    /32 bytes/,
  );
  assert.throws(
    () =>
      readAuthSecrets({
        JWT_ACCESS_SECRET: "x".repeat(32),
        JWT_REFRESH_SECRET: "x".repeat(32),
      }),
    /different/,
  );
  assert.deepEqual(
    readAuthSecrets({
      JWT_ACCESS_SECRET: testAuthConfig.accessSecret,
      JWT_REFRESH_SECRET: testAuthConfig.refreshSecret,
    }),
    testAuthConfig,
  );
});

async function withApp(run) {
  const previous = process.env.DATABASE_URL;
  process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
  const emails = [];
  let app;
  try {
    const module = await Test.createTestingModule({
      imports: [AppModule, AuthModule],
      controllers: [AdminProbe],
    })
      .overrideProvider(AuthConfig)
      .useValue(testAuthConfig)
      .compile();
    app = module.createNestApplication({ logger: false });
    configureApp(app, readEnvironment({}));
    await app.listen(0, "127.0.0.1");
    const base = await app.getUrl();
    const prisma = app.get(PrismaService);
    const request = async (
      path,
      { body, access, method = body === undefined ? "GET" : "POST" } = {},
    ) =>
      fetch(`${base}/api/v1/${path}`, {
        method,
        headers: {
          ...(body !== undefined ? { "content-type": "application/json" } : {}),
          ...(access ? { authorization: `Bearer ${access}` } : {}),
        },
        ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
      });
    const account = async () => {
      const email = `${randomUUID()}@example.com`;
      emails.push(email);
      const response = await request("auth/register", {
        body: {
          fullName: "Test Auth",
          email,
          phone: "0912345678",
          password,
          initialRole: "TENANT",
        },
      });
      assert.equal(response.status, 201);
      const user = (await response.json()).data;
      return { email, user };
    };
    const login = async (email) => {
      const response = await request("auth/login", {
        body: { email, password },
      });
      assert.equal(response.status, 200);
      assert.equal(response.headers.get("cache-control"), "no-store");
      const json = await response.json();
      assert.equal(json.success, true);
      assert.equal(json.data.user.passwordHash, undefined);
      assert.equal(json.data.user.disabledAt, undefined);
      return json.data;
    };
    await run({ request, prisma, account, login, app });
  } finally {
    if (app) {
      await app
        .get(PrismaService)
        .user.deleteMany({ where: { email: { in: emails } } });
      await app.close();
    }
    if (previous === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = previous;
  }
}

test(
  "e2e: register → login → me → refresh → logout; only token hashes are stored",
  dbOptions,
  async () => {
    await withApp(async ({ account, login, request, prisma }) => {
      const { email, user } = await account();
      const first = await login(`  ${email.toUpperCase()}  `);
      assert.equal(first.tokenType, "Bearer");
      assert.equal(first.expiresIn, 900);
      let me = await request("auth/me", { access: first.accessToken });
      assert.equal(me.status, 200);
      assert.equal((await me.json()).data.id, user.id);
      const rows = await prisma.refreshToken.findMany({
        where: { session: { userId: user.id } },
      });
      assert.equal(rows.length, 1);
      assert.equal(
        rows[0].tokenHash,
        createHash("sha256").update(first.refreshToken).digest("hex"),
      );
      assert.notEqual(rows[0].tokenHash, first.refreshToken);
      const response = await request("auth/refresh", {
        body: { refreshToken: first.refreshToken },
      });
      assert.equal(response.status, 200);
      const second = (await response.json()).data;
      assert.notEqual(first.accessToken, second.accessToken);
      assert.notEqual(first.refreshToken, second.refreshToken);
      assert.equal(first.refreshExpiresAt, second.refreshExpiresAt);
      const logout = await request("auth/logout", {
        access: second.accessToken,
        method: "POST",
      });
      assert.equal(logout.status, 200);
      assert.deepEqual(await logout.json(), {
        success: true,
        data: { loggedOut: true },
      });
      for (const access of [first.accessToken, second.accessToken])
        assert.equal((await request("auth/me", { access })).status, 401);
      assert.equal(
        (
          await request("auth/refresh", {
            body: { refreshToken: second.refreshToken },
          })
        ).status,
        401,
      );
    });
  },
);

test(
  "e2e: wrong password, unknown email and disabled account share a generic login error",
  dbOptions,
  async () => {
    await withApp(async ({ account, request, prisma }) => {
      const { email, user } = await account();
      const bodies = [];
      for (const credentials of [
        { email, password: "wrong password" },
        { email: "nonexistent@example.com", password },
      ]) {
        const response = await request("auth/login", { body: credentials });
        assert.equal(response.status, 401);
        bodies.push(await response.json());
      }
      await prisma.user.update({
        where: { id: user.id },
        data: { disabledAt: new Date() },
      });
      const disabled = await request("auth/login", {
        body: { email, password },
      });
      assert.equal(disabled.status, 401);
      bodies.push(await disabled.json());
      assert.deepEqual(bodies[0], bodies[1]);
      assert.deepEqual(bodies[1], bodies[2]);
      assert.equal(
        await prisma.authSession.count({ where: { userId: user.id } }),
        0,
      );
    });
  },
);

test(
  "e2e: guards reject missing, tampered, expired, wrong-audience and wrong-type tokens",
  dbOptions,
  async () => {
    await withApp(async ({ account, login, request, app }) => {
      const { email } = await account();
      const tokens = await login(email);
      const jwt = app.get(JwtService);
      const claims = jwt.decode(tokens.accessToken);
      const base = { sub: claims.sub, sid: claims.sid, type: "access" };
      const options = {
        secret: testAuthConfig.accessSecret,
        issuer: TOKEN_ISSUER,
        audience: ACCESS_AUDIENCE,
        jwtid: randomUUID(),
      };
      const expired = await jwt.signAsync(base, { ...options, expiresIn: -1 });
      const wrongAudience = await jwt.signAsync(base, {
        ...options,
        audience: "other-app",
        expiresIn: 900,
      });
      const wrongAlgorithm = await jwt.signAsync(base, {
        ...options,
        algorithm: "HS384",
        expiresIn: 900,
      });
      for (const access of [
        undefined,
        "invalid-token",
        tokens.refreshToken,
        `${tokens.accessToken}tampered`,
        expired,
        wrongAudience,
        wrongAlgorithm,
      ]) {
        assert.equal((await request("auth/me", { access })).status, 401);
      }
      assert.equal(
        (
          await request("auth/refresh", {
            body: { refreshToken: tokens.accessToken },
          })
        ).status,
        401,
      );
      const spec = await (
        await fetch(`${await app.getUrl()}/api/docs-json`)
      ).json();
      assert.ok(spec.paths["/api/v1/auth/me"].get.security);
      assert.ok(spec.components.securitySchemes.bearer);
    });
  },
);

test(
  "e2e: replaying a consumed refresh token commits revocation of its entire session",
  dbOptions,
  async () => {
    await withApp(async ({ account, login, request, prisma }) => {
      const { email, user } = await account();
      const first = await login(email);
      const rotated = await request("auth/refresh", {
        body: { refreshToken: first.refreshToken },
      });
      const next = (await rotated.json()).data;
      assert.equal(
        (
          await request("auth/refresh", {
            body: { refreshToken: first.refreshToken },
          })
        ).status,
        401,
      );
      assert.equal(
        (await request("auth/me", { access: next.accessToken })).status,
        401,
      );
      assert.equal(
        (
          await request("auth/refresh", {
            body: { refreshToken: next.refreshToken },
          })
        ).status,
        401,
      );
      const session = await prisma.authSession.findFirstOrThrow({
        where: { userId: user.id },
      });
      assert.ok(session.revokedAt);
    });
  },
);

test(
  "e2e: concurrent refresh requests cannot both consume one token",
  dbOptions,
  async () => {
    await withApp(async ({ account, login, request }) => {
      const { email } = await account();
      const first = await login(email);
      const responses = await Promise.all([
        request("auth/refresh", { body: { refreshToken: first.refreshToken } }),
        request("auth/refresh", { body: { refreshToken: first.refreshToken } }),
      ]);
      assert.deepEqual(
        responses.map((value) => value.status).sort(),
        [200, 401],
      );
      const issued = (
        await responses.find((value) => value.status === 200).json()
      ).data;
      // Strict replay protection: the losing request also revokes the new token family.
      assert.equal(
        (await request("auth/me", { access: issued.accessToken })).status,
        401,
      );
    });
  },
);

test(
  "e2e: logout affects one device; other sessions remain valid",
  dbOptions,
  async () => {
    await withApp(async ({ account, login, request }) => {
      const { email } = await account();
      const first = await login(email);
      const second = await login(email);
      assert.equal(
        (
          await request("auth/logout", {
            access: first.accessToken,
            method: "POST",
          })
        ).status,
        200,
      );
      assert.equal(
        (await request("auth/me", { access: second.accessToken })).status,
        200,
      );
      assert.equal(
        (
          await request("auth/refresh", {
            body: { refreshToken: second.refreshToken },
          })
        ).status,
        200,
      );
    });
  },
);

test(
  "e2e: expired or disabled sessions are rejected even while JWT signature remains valid",
  dbOptions,
  async () => {
    await withApp(async ({ account, login, request, prisma }) => {
      const { email, user } = await account();
      const first = await login(email);
      await prisma.authSession.updateMany({
        where: { userId: user.id },
        data: { expiresAt: new Date(0) },
      });
      assert.equal(
        (await request("auth/me", { access: first.accessToken })).status,
        401,
      );
      assert.equal(
        (
          await request("auth/refresh", {
            body: { refreshToken: first.refreshToken },
          })
        ).status,
        401,
      );
      const second = await login(email);
      await prisma.user.update({
        where: { id: user.id },
        data: { disabledAt: new Date() },
      });
      assert.equal(
        (await request("auth/me", { access: second.accessToken })).status,
        401,
      );
      assert.equal(
        (
          await request("auth/refresh", {
            body: { refreshToken: second.refreshToken },
          })
        ).status,
        401,
      );
    });
  },
);

test(
  "e2e: role guards enforce live database roles rather than stale JWT claims",
  dbOptions,
  async () => {
    await withApp(async ({ account, login, request, prisma }) => {
      const { email, user } = await account();
      const first = await login(email);
      assert.equal(
        (await request("test-admin", { access: first.accessToken })).status,
        403,
      );
      await prisma.$transaction(async (tx) => {
        await tx.userRole.deleteMany({ where: { userId: user.id } });
        await tx.userRole.create({
          data: { userId: user.id, roleCode: "ADMIN" },
        });
      });
      assert.equal(
        (await request("test-admin", { access: first.accessToken })).status,
        200,
      );
      const me = await request("auth/me", { access: first.accessToken });
      assert.ok((await me.json()).data.roles.includes("ADMIN"));
      await prisma.$transaction(async (tx) => {
        await tx.userRole.deleteMany({ where: { userId: user.id } });
        await tx.userRole.create({
          data: { userId: user.id, roleCode: "COLLABORATOR" },
        });
      });
      assert.equal(
        (await request("test-admin", { access: first.accessToken })).status,
        403,
      );
    });
  },
);

test(
  "e2e: login/refresh reject invalid DTOs and login is rate limited",
  dbOptions,
  async () => {
    await withApp(async ({ request }) => {
      for (let i = 0; i < 10; i++) {
        assert.equal(
          (
            await request("auth/login", {
              body: { email: 123, password: "p", role: "ADMIN" },
            })
          ).status,
          400,
        );
      }
      assert.equal(
        (
          await request("auth/login", {
            body: { email: "test@example.com", password },
          })
        ).status,
        429,
      );
      assert.equal(
        (
          await request("auth/refresh", {
            body: { refreshToken: "not-jwt", role: "ADMIN" },
          })
        ).status,
        400,
      );
    });
  },
);

test(
  "e2e: update profile and change password while keeping current session and revoking other sessions",
  dbOptions,
  async () => {
    await withApp(async ({ account, login, request }) => {
      const { email } = await account();
      const firstDevice = await login(email);
      const secondDevice = await login(email);

      const updateRes = await request("auth/profile", {
        method: "PATCH",
        access: firstDevice.accessToken,
        body: {
          fullName: "  Nguyễn Quốc Bảo Mới  ",
          phone: "0987654321",
        },
      });
      assert.equal(updateRes.status, 200);
      const updatedUser = (await updateRes.json()).data;
      assert.equal(updatedUser.fullName, "Nguyễn Quốc Bảo Mới");
      assert.equal(updatedUser.phone, "0987654321");

      const wrongPwRes = await request("auth/change-password", {
        method: "POST",
        access: firstDevice.accessToken,
        body: {
          currentPassword: "Wrong current password 2026",
          newPassword: "Updated learning password 2026",
        },
      });
      assert.equal(wrongPwRes.status, 400);

      const changePwRes = await request("auth/change-password", {
        method: "POST",
        access: firstDevice.accessToken,
        body: {
          currentPassword: password,
          newPassword: "Updated learning password 2026",
        },
      });
      assert.equal(changePwRes.status, 200);
      assert.deepEqual(await changePwRes.json(), {
        success: true,
        data: { changed: true },
      });

      assert.equal(
        (await request("auth/me", { access: firstDevice.accessToken })).status,
        200,
      );
      assert.equal(
        (await request("auth/me", { access: secondDevice.accessToken })).status,
        401,
      );
    });
  },
);
