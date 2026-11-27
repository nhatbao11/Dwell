import "reflect-metadata";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { Test } from "@nestjs/testing";
import { AppModule } from "../dist/app.module.js";
import { AuthConfig } from "../dist/config/auth.config.js";
import { PrismaService } from "../dist/database/prisma.service.js";
import { configureApp } from "../dist/configure-app.js";
import { readEnvironment } from "../dist/config/environment.js";
import { testAuthConfig } from "./auth-fixture.mjs";
import { bootstrapAdmin } from "../dist/commands/bootstrap-admin.js";

test("bootstrap refuses a second administrator without changing assignments", async () => {
  let writes = 0;
  const tx = {
    $executeRaw: async () => {},
    userRole: {
      count: async () => 1,
      create: async () => {
        writes++;
      },
    },
  };
  await assert.rejects(
    bootstrapAdmin(
      { $transaction: async (fn) => fn(tx) },
      "operator@example.com",
    ),
    /Đã có Admin/,
  );
  assert.equal(writes, 0);
});

test(
  "e2e: user management, internal/customer separation, account locks, session revocation and audit",
  { skip: !process.env.TEST_DATABASE_URL },
  async () => {
    const previous = process.env.DATABASE_URL;
    process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
    let app, prisma;
    const ids = [];
    try {
      const module = await Test.createTestingModule({ imports: [AppModule] })
        .overrideProvider(AuthConfig)
        .useValue(testAuthConfig)
        .compile();
      app = module.createNestApplication({ logger: false });
      configureApp(app, readEnvironment({}));
      await app.listen(0, "127.0.0.1");
      prisma = app.get(PrismaService);
      const base = await app.getUrl();
      async function req(path, method = "GET", token, body) {
        const res = await fetch(base + "/api/v1" + path, {
          method,
          headers: {
            ...(token ? { Authorization: "Bearer " + token } : {}),
            ...(body ? { "Content-Type": "application/json" } : {}),
          },
          ...(body ? { body: JSON.stringify(body) } : {}),
        });
        return { status: res.status, ...(await res.json()) };
      }
      const suffix = randomUUID();
      const password = "User management testing passphrase 2026";
      async function login(email) {
        const r = await req("/auth/login", "POST", undefined, {
          email,
          password,
        });
        assert.equal(r.status, 200);
        return r.data.accessToken;
      }
      async function account(name) {
        const email = `manage-${name}-${suffix}@example.com`;
        const r = await req("/auth/register", "POST", undefined, {
          email,
          password,
          fullName: `Manage ${name}`,
          phone: "0912345678",
          initialRole: "TENANT",
        });
        assert.equal(r.status, 201);
        ids.push(r.data.id);
        return { id: r.data.id, email, token: await login(email) };
      }
      const admin = await account("admin"),
        target = await account("staff"),
        customer = await account("customer");
      await prisma.$transaction(async (tx) => {
        await tx.userRole.deleteMany({ where: { userId: admin.id } });
        await tx.userRole.create({
          data: { userId: admin.id, roleCode: "ADMIN" },
        });
      });
      const body = {
        reason: "Thao tác quản trị trong kiểm thử tích hợp",
        currentPassword: password,
      };
      const root = "/admin/users";
      let rolePath = `${root}/${target.id}/roles/`;
      assert.equal((await req(root)).status, 401);
      assert.equal((await req(root, "GET", customer.token)).status, 403);
      assert.equal(
        (await req(`${root}?limit=1000`, "GET", admin.token)).status,
        400,
      );
      assert.equal(
        (await req(`${root}?role=UNKNOWN`, "GET", admin.token)).status,
        400,
      );
      const list = await req(`${root}?q=${suffix}&limit=1`, "GET", admin.token);
      assert.equal(list.data.length, 1);
      assert.equal(list.meta.total, 3);
      assert.equal("passwordHash" in list.data[0], false);
      assert.equal(
        (await req(`${root}?q=${suffix}&group=staff`, "GET", admin.token)).meta
          .total,
        1,
      );
      const counts = await req(`${root}/summary`, "GET", admin.token);
      assert.equal(counts.data.total, await prisma.user.count());
      assert.equal(
        counts.data.tenants,
        await prisma.user.count({
          where: { roles: { some: { roleCode: "TENANT" } } },
        }),
      );
      const emptyPage = await req(
        `${root}?q=${suffix}&page=99`,
        "GET",
        admin.token,
      );
      assert.deepEqual(emptyPage.data, []);
      assert.equal(emptyPage.meta.total, 3);
      assert.equal(
        (
          await req(
            `${root}?q=${encodeURIComponent("%' OR 1=1 --")}`,
            "GET",
            admin.token,
          )
        ).meta.total,
        0,
      );
      assert.equal(
        (await req(`${root}?q=${encodeURIComponent("%")}`, "GET", admin.token))
          .meta.total,
        0,
      );
      const phoneSearch = await req(
        `${root}?q=0912345678&limit=50`,
        "GET",
        admin.token,
      );
      assert.ok(phoneSearch.data.some((u) => u.id === customer.id));
      assert.equal(typeof list.data[0].phone, "string");
      assert.ok(list.data[0].lastLoginAt);
      assert.equal(list.data[0].sessions, undefined);
      assert.equal(
        (
          await req(
            `${root}?q=${suffix}&verification=unverified`,
            "GET",
            admin.token,
          )
        ).meta.total,
        3,
      );
      await prisma.user.update({
        where: { id: customer.id },
        data: { emailVerifiedAt: new Date() },
      });
      assert.equal(
        (
          await req(
            `${root}?q=${suffix}&verification=partial`,
            "GET",
            admin.token,
          )
        ).meta.total,
        1,
      );
      assert.equal(
        (
          await req(
            `${root}?q=${suffix}&verification=verified`,
            "GET",
            admin.token,
          )
        ).meta.total,
        0,
      );
      await prisma.user.update({
        where: { id: customer.id },
        data: { phoneVerifiedAt: new Date() },
      });
      assert.equal(
        (
          await req(
            `${root}?q=${suffix}&verification=verified`,
            "GET",
            admin.token,
          )
        ).meta.total,
        1,
      );
      assert.equal(
        (
          await req(
            `${root}?q=${suffix}&verification=needs_review`,
            "GET",
            admin.token,
          )
        ).meta.total,
        2,
      );
      const sorted = await req(
        `${root}?q=${suffix}&sort=oldest`,
        "GET",
        admin.token,
      );
      assert.ok(
        sorted.data.every(
          (u, i, rows) => !i || rows[i - 1].createdAt <= u.createdAt,
        ),
      );
      const detail = await req(`${root}/${target.id}`, "GET", admin.token);
      assert.equal(detail.data.activeSessions, 1);
      assert.equal(detail.data.passwordHash, undefined);
      assert.equal(
        (await req(rolePath + "COLLABORATOR", "PUT", admin.token, body)).error
          .code,
        "ACCOUNT_CONVERSION_CONFIRMATION",
      );
      assert.equal(
        (
          await req(rolePath + "COLLABORATOR", "PUT", admin.token, {
            ...body,
            currentPassword: "wrong password",
            confirmEmail: target.email,
          })
        ).status,
        403,
      );
      const conversion = await req(
        rolePath + "COLLABORATOR",
        "PUT",
        admin.token,
        { ...body, confirmEmail: target.email },
      );
      assert.equal(conversion.status, 200);
      assert.deepEqual(conversion.data.roles, ["COLLABORATOR"]);
      assert.match(conversion.data.id, /^CTV\d{3,}$/);
      target.id = conversion.data.id;
      ids.push(target.id);
      rolePath = `${root}/${target.id}/roles/`;
      assert.equal((await req("/auth/me", "GET", target.token)).status, 401);
      target.token = await login(target.email);
      assert.equal((await req(root, "GET", target.token)).status, 403);
      await assert.rejects(
        prisma.userRole.create({
          data: { userId: customer.id, roleCode: "LANDLORD" },
        }),
      );
      await assert.rejects(
        prisma.userRole.create({
          data: { userId: customer.id, roleCode: "ADMIN" },
        }),
      );
      await assert.rejects(
        prisma.userRole.create({
          data: { userId: target.id, roleCode: "TENANT" },
        }),
      );
      const promotion = await req(rolePath + "ADMIN", "PUT", admin.token, body);
      assert.deepEqual(promotion.data.roles, ["ADMIN"]);
      assert.match(promotion.data.id, /^EMP\d{3,}$/);
      target.id = promotion.data.id;
      ids.push(target.id);
      rolePath = `${root}/${target.id}/roles/`;
      assert.equal(
        (await req(rolePath + "ADMIN", "PUT", admin.token, body)).data.changed,
        false,
      );
      assert.equal((await req("/auth/me", "GET", target.token)).status, 401);
      target.token = await login(target.email);
      assert.equal(
        (
          await req(
            `${root}/${admin.id}/roles/COLLABORATOR`,
            "PUT",
            admin.token,
            body,
          )
        ).status,
        409,
      );
      assert.equal(
        (
          await req(`${root}/${admin.id}/status`, "PATCH", admin.token, {
            ...body,
            disabled: true,
          })
        ).status,
        409,
      );
      assert.equal(
        (
          await req(`${root}/${target.id}/status`, "PATCH", admin.token, {
            ...body,
            disabled: true,
          })
        ).status,
        200,
      );
      assert.equal((await req("/auth/me", "GET", target.token)).status, 401);
      assert.equal(
        (
          await req("/auth/login", "POST", undefined, {
            email: target.email,
            password,
          })
        ).status,
        401,
      );
      assert.equal(
        (await req(`${root}?q=${suffix}&status=disabled`, "GET", admin.token))
          .meta.total,
        1,
      );
      assert.equal(
        (
          await req(`${root}/${target.id}/status`, "PATCH", admin.token, {
            ...body,
            disabled: true,
          })
        ).data.changed,
        false,
      );
      assert.equal(
        (
          await req(`${root}/${target.id}/status`, "PATCH", admin.token, {
            ...body,
            disabled: false,
          })
        ).status,
        200,
      );
      assert.equal((await req("/auth/me", "GET", target.token)).status, 401);
      target.token = await login(target.email);
      const revoked = await req(
        `${root}/${target.id}/revoke-sessions`,
        "POST",
        admin.token,
        body,
      );
      assert.equal(revoked.data.revokedSessions, 1);
      assert.equal((await req("/auth/me", "GET", target.token)).status, 401);
      const history = await req(
        `${root}/${target.id}/history`,
        "GET",
        admin.token,
      );
      for (const action of [
        "GRANT",
        "REVOKE",
        "LOCK",
        "UNLOCK",
        "REVOKE_SESSIONS",
      ])
        assert.ok(history.data.some((row) => row.action === action));
      assert.equal(JSON.stringify(history).includes(password), false);
      const peerToken = await login(target.email);
      const crossChanges = await Promise.all([
        req(
          `${root}/${target.id}/roles/COLLABORATOR`,
          "PUT",
          admin.token,
          body,
        ),
        req(`${root}/${admin.id}/roles/COLLABORATOR`, "PUT", peerToken, body),
      ]);
      for (const res of crossChanges) {
        if (res.status === 200 && res.data?.id) {
          ids.push(res.data.id);
          target.id = res.data.id;
        }
      }
      assert.equal(
        crossChanges.filter((result) => result.status === 200).length,
        1,
      );
      assert.ok(
        crossChanges.some((result) => [401, 403].includes(result.status)),
      );
      assert.equal(
        await prisma.userRole.count({
          where: { userId: { in: [admin.id, target.id] }, roleCode: "ADMIN" },
        }),
        1,
      );
      await assert.rejects(bootstrapAdmin(prisma, target.email), /Đã có Admin/);
    } finally {
      if (prisma && ids.length) {
        await prisma.userAudit.deleteMany({
          where: {
            OR: [{ targetUserId: { in: ids } }, { actorUserId: { in: ids } }],
          },
        });
        await prisma.user.deleteMany({ where: { id: { in: ids } } });
      }
      await app?.close();
      if (previous === undefined) delete process.env.DATABASE_URL;
      else process.env.DATABASE_URL = previous;
    }
  },
);
