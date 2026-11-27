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

test(
  "only Admin provisions CTV accounts with atomic role/audit, private credentials and no public signup",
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
      const suffix = randomUUID();
      const password = "Collaborator account test password 2026";
      async function req(path, method = "POST", body, token) {
        const response = await fetch(`${base}/api/v1${path}`, {
          method,
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          ...(body ? { body: JSON.stringify(body) } : {}),
        });
        return { status: response.status, ...(await response.json()) };
      }
      async function register(name) {
        const email = `${name}-${suffix}@example.test`;
        const result = await req("/auth/register", "POST", {
          fullName: name,
          email,
          phone: "0912345678",
          password,
          initialRole: "TENANT",
        });
        assert.equal(result.status, 201);
        ids.push(result.data.id);
        const login = await req("/auth/login", "POST", { email, password });
        return { id: result.data.id, token: login.data.accessToken };
      }
      const admin = await register("admin");
      const tenant = await register("tenant");
      await prisma.$transaction(async (tx) => {
        await tx.userRole.deleteMany({ where: { userId: admin.id } });
        await tx.userRole.create({
          data: { userId: admin.id, roleCode: "ADMIN" },
        });
      });
      const email = `ctv-${suffix}@example.test`;
      const input = {
        fullName: "  CTV được cấp  ",
        email: email.toUpperCase(),
        phone: "0987654321",
        password,
        currentPassword: password,
        reason: "Admin tạo tài khoản cho cộng tác viên mới",
      };
      const path = "/admin/users/collaborators";
      assert.equal((await req(path, "POST", input)).status, 401);
      assert.equal((await req(path, "POST", input, tenant.token)).status, 403);
      assert.equal(
        (
          await req(
            path,
            "POST",
            { ...input, currentPassword: "incorrect" },
            admin.token,
          )
        ).status,
        403,
      );
      assert.equal(
        (
          await req(
            path,
            "POST",
            { ...input, initialRole: "ADMIN" },
            admin.token,
          )
        ).status,
        400,
      );
      assert.equal(
        (await req(path, "POST", { ...input, password: "short" }, admin.token))
          .status,
        400,
      );
      assert.equal(await prisma.user.count({ where: { email } }), 0);
      const result = await req(path, "POST", input, admin.token);
      assert.equal(result.status, 201);
      assert.match(result.data.id, /^CTV\d{3,}$/);
      ids.push(result.data.id);
      assert.deepEqual(result.data.roles, ["COLLABORATOR"]);
      assert.equal(result.data.email, email);
      assert.equal(result.data.fullName, "CTV được cấp");
      for (const field of [
        "password",
        "passwordHash",
        "accessToken",
        "refreshToken",
      ])
        assert.equal(result.data[field], undefined);
      assert.equal(result.data.emailVerifiedAt, null);
      assert.equal(result.data.phoneVerifiedAt, null);
      assert.equal(
        await prisma.authSession.count({ where: { userId: result.data.id } }),
        0,
      );
      const audit = await prisma.userAudit.findMany({
        where: { targetUserId: result.data.id },
      });
      assert.equal(audit.length, 1);
      assert.equal(audit[0].actorUserId, admin.id);
      assert.equal(audit[0].details.accountCreated, true);
      assert.equal(JSON.stringify(audit).includes(password), false);
      assert.equal((await req(path, "POST", input, admin.token)).status, 409);
      const login = await req("/auth/login", "POST", { email, password });
      assert.equal(login.status, 200);
      assert.deepEqual(login.data.user.roles, ["COLLABORATOR"]);
      assert.equal(
        (
          await req(
            path,
            "POST",
            { ...input, email: `another-${email}` },
            login.data.accessToken,
          )
        ).status,
        403,
      );
      const publicSignup = await req("/auth/register", "POST", {
        fullName: "Tự đăng ký CTV",
        email: `public-${email}`,
        phone: "0912345678",
        password,
        initialRole: "COLLABORATOR",
      });
      assert.equal(publicSignup.status, 400);
      assert.equal(
        await prisma.user.count({ where: { email: `public-${email}` } }),
        0,
      );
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
