import { AuthConfig } from "../dist/config/auth.config.js";
import { testAuthConfig } from "./auth-fixture.mjs";
import "reflect-metadata";
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { Body, Controller, Post, Get } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { IsString } from "class-validator";
import { PrismaService } from "../dist/database/prisma.service.js";
import { AppModule } from "../dist/app.module.js";
import { configureApp } from "../dist/configure-app.js";
import { readEnvironment } from "../dist/config/environment.js";

// Test-only routes exercise global validation/error handling; never ship these in AppModule.
class ProbeDto {}
IsString()(ProbeDto.prototype, "name");
class ProbeController {
  echo(body) {
    return body;
  }
  fail() {
    throw new Error("private database connection secret");
  }
}
Controller("test-probe")(ProbeController);
const echo = Object.getOwnPropertyDescriptor(ProbeController.prototype, "echo");
Post()(ProbeController.prototype, "echo", echo);
Body()(ProbeController.prototype, "echo", 0);
Reflect.defineMetadata(
  "design:paramtypes",
  [ProbeDto],
  ProbeController.prototype,
  "echo",
);
Get("fail")(
  ProbeController.prototype,
  "fail",
  Object.getOwnPropertyDescriptor(ProbeController.prototype, "fail"),
);

let app;
let base;
before(async () => {
  const module = await Test.createTestingModule({
    imports: [AppModule],
    controllers: [ProbeController],
  })
    .overrideProvider(AuthConfig)
    .useValue(testAuthConfig)
    .overrideProvider(PrismaService)
    .useValue({})
    .compile();
  app = module.createNestApplication({ logger: false });
  configureApp(app, readEnvironment({ WEB_ORIGINS: "http://localhost:3000" }));
  await app.listen(0, "127.0.0.1");
  base = await app.getUrl();
});
after(async () => {
  await app?.close();
});

test("HTTP liveness returns the documented success envelope", async () => {
  const response = await fetch(`${base}/api/v1/health`);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {
    success: true,
    data: { status: "ok" },
  });
});
test("unknown routes use the common error envelope", async () => {
  const response = await fetch(`${base}/api/v1/missing`);
  assert.equal(response.status, 404);
  const body = await response.json();
  assert.equal(body.success, false);
  assert.equal(body.error.code, "NOT_FOUND");
  assert.equal(body.stack, undefined);
});
test("global validation rejects extra properties and invalid types", async () => {
  for (const input of [{ name: "Bao", role: "ADMIN" }, { name: 123 }]) {
    const response = await fetch(`${base}/api/v1/test-probe`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(input),
    });
    assert.equal(response.status, 400);
    const body = await response.json();
    assert.equal(body.error.code, "VALIDATION_ERROR");
    assert.ok(body.error.details.length);
  }
  const response = await fetch(`${base}/api/v1/test-probe`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ name: "Bao" }),
  });
  assert.deepEqual(await response.json(), {
    success: true,
    data: { name: "Bao" },
  });
});
test("unknown server exceptions do not expose sensitive error messages", async () => {
  const response = await fetch(`${base}/api/v1/test-probe/fail`);
  assert.equal(response.status, 500);
  assert.deepEqual(await response.json(), {
    success: false,
    error: { code: "INTERNAL_ERROR", message: "Internal server error" },
  });
});
test("CORS allows the configured browser origin, not arbitrary origins; native requests still work", async () => {
  const allowed = await fetch(`${base}/api/v1/health`, {
    headers: { origin: "http://localhost:3000" },
  });
  assert.equal(
    allowed.headers.get("access-control-allow-origin"),
    "http://localhost:3000",
  );
  const other = await fetch(`${base}/api/v1/health`, {
    headers: { origin: "https://untrusted.example" },
  });
  assert.equal(other.headers.get("access-control-allow-origin"), null);
  const native = await fetch(`${base}/api/v1/health`);
  assert.equal(native.status, 200);
});
test("OpenAPI documents the versioned health endpoint and response envelope", async () => {
  const response = await fetch(`${base}/api/docs-json`);
  assert.equal(response.status, 200);
  const spec = await response.json();
  assert.ok(spec.paths["/api/v1/health"].get);
  assert.ok(spec.components.schemas.HealthResponseDto.properties.success);
  assert.equal((await fetch(`${base}/api/docs`)).status, 200);
});
