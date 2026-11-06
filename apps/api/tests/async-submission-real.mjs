/** Explicit opt-in: real R2 traffic, disposable local DB/Redis, synthetic files; never publishes. */
import "reflect-metadata";
import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { readFile, writeFile, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parse } from "dotenv";
import sharp from "sharp";
import { chromium } from "playwright";
import { Test } from "@nestjs/testing";
import { AppModule } from "../dist/app.module.js";
import { AuthConfig } from "../dist/config/auth.config.js";
import { testAuthConfig } from "./auth-fixture.mjs";
import { PrismaService } from "../dist/database/prisma.service.js";
import { StorageService } from "../dist/modules/listings/storage.service.js";
import { MediaService } from "../dist/modules/listings/media.service.js";
import { configureApp } from "../dist/configure-app.js";
import { readEnvironment } from "../dist/config/environment.js";
import { validDraft } from "./listing-fixture.mjs";
if (process.env.RUN_REAL_MEDIA_FLOW !== "1")
  throw new Error(
    "Opt in with RUN_REAL_MEDIA_FLOW=1; this test uses real R2 operations.",
  );
for (const key of ["TEST_DATABASE_URL", "TEST_MEDIA_REDIS_URL"])
  assert.ok(
    ["127.0.0.1", "localhost"].includes(new URL(process.env[key]).hostname),
    "Requires disposable local DB/Redis",
  );
const local = parse(await readFile(new URL("../.env", import.meta.url)));
for (const key of [
  "R2_ACCOUNT_ID",
  "R2_ACCESS_KEY_ID",
  "R2_SECRET_ACCESS_KEY",
  "R2_BUCKET",
  "R2_PUBLIC_ORIGIN",
  "MEDIA_ENABLED",
  "MEDIA_STORAGE_BUDGET_BYTES",
])
  if (local[key]) process.env[key] = local[key];
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
process.env.REDIS_URL = process.env.TEST_MEDIA_REDIS_URL;
delete process.env.DATABASE_CA_CERT;
let app, db, browser, owner, folder;
const result = {
  fixture: "5 synthetic 1920x1080 JPEG photos + 30s H264 video",
  database: "disposable local PostGIS",
  redis: "disposable local Redis",
  storage: "real R2",
  browser: "Chrome Ubuntu",
  published: false,
};
try {
  folder = await mkdtemp(join(tmpdir(), "dwell-live-submit-"));
  const paths = [];
  for (let i = 0; i < 5; i++) {
    const path = join(folder, `phone-${i}.jpg`);
    await sharp(randomBytes(1920 * 1080 * 3), {
      raw: { width: 1920, height: 1080, channels: 3 },
    })
      .jpeg({ quality: 90 })
      .toFile(path);
    paths.push(path);
  }
  const video = process.env.VIDEO_PREVIEW_FIXTURES + "/phone.mp4";
  result.inputBytes = (
    await Promise.all(
      [...paths, video].map(async (p) => (await readFile(p)).length),
    )
  ).reduce((a, b) => a + b, 0);
  const module = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(AuthConfig)
    .useValue(testAuthConfig)
    .compile();
  app = module.createNestApplication({ logger: false });
  configureApp(app, readEnvironment({}));
  await app.listen(0, "127.0.0.1");
  db = app.get(PrismaService);
  const base = (await app.getUrl()) + "/api/v1";
  const request = async (path, body) => {
    const r = await fetch(base + path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await r.json();
    assert.ok(
      r.ok,
      JSON.stringify({ status: r.status, code: data.error?.code }),
    );
    return data.data;
  };
  const email = `flow-${randomUUID()}@example.test`,
    password = "Real R2 local test password 2026";
  owner = await request("/auth/register", {
    fullName: "Synthetic flow test",
    email,
    password,
    phone: "0912345678",
    initialRole: "LANDLORD",
  });
  const login = await request("/auth/login", { email, password });
  console.log("STAGE worker-start");
  await app.get(MediaService).startWorker();
  console.log("STAGE browser-start");
  browser = await chromium.launch({
    channel: "chrome",
    headless: true,
    args: ["--no-sandbox"],
  });
  const page = await browser.newPage({
    viewport: { width: 1280, height: 1000 },
  });
  const draft = await validDraft();
  const errors = [],
    posts = [],
    puts = [];
  await page.addInitScript(
    ({ owner, draft }) => {
      localStorage.setItem(
        `dwell:landlord:draft:${owner.id}:new`,
        JSON.stringify({
          draft,
          cover: 0,
          serverId: null,
          serverVersion: 0,
          hasLocalFiles: false,
        }),
      );
    },
    { owner, draft },
  );
  page.on("pageerror", (e) => errors.push(e.message));
  let clicked = 0;
  page.on("request", (req) => {
    if (
      req.method() === "PUT" &&
      req.url().includes(".r2.cloudflarestorage.com")
    )
      puts.push(Date.now());
  });
  await page.route("**/api/auth/**", async (route) => {
    const req = route.request(),
      url = new URL(req.url());
    if (url.pathname === "/api/auth/session") {
      await route.fulfill({ json: { success: true, data: owner } });
      return;
    }
    if (!url.pathname.startsWith("/api/auth/access/")) {
      await route.fulfill({ status: 404, json: { success: false } });
      return;
    }
    const path = url.pathname.replace("/api/auth/access", "") + url.search;
    const started = Date.now();
    const res = await fetch(base + path, {
      method: req.method(),
      headers: {
        Authorization: `Bearer ${login.accessToken}`,
        "Content-Type": "application/json",
      },
      ...(req.method() === "GET" ? {} : { body: req.postData() }),
    });
    const body = await res.text();
    if (req.method() === "POST")
      posts.push({
        path,
        status: res.status,
        ms: Date.now() - started,
        elapsedMs: Date.now() - clicked,
      });
    await route.fulfill({
      status: res.status,
      contentType: "application/json",
      body,
    });
  });
  console.log("STAGE page-open");
  await page.goto(
    `${process.env.VIDEO_PREVIEW_BASE_URL || "http://localhost:3001"}/landlord/listings/new?step=3`,
  );
  const labels = [
    "Toàn cảnh căn nhà",
    "Góc đối diện",
    "Nhà vệ sinh",
    "Khu vực bếp hoặc tiện ích",
    "Lối vào hoặc khu vực chung",
  ];
  for (let i = 0; i < labels.length; i++) {
    await page
      .getByLabel(`Ảnh ${labels[i]}`, { exact: true })
      .setInputFiles(paths[i]);
    await page.waitForFunction(
      () =>
        !document.querySelector('input[aria-label="Video tổng quan"]').disabled,
    );
  }
  await page
    .getByLabel("Video tổng quan", { exact: true })
    .setInputFiles(video);
  await page
    .getByRole("navigation", { name: "Các bước đăng tin" })
    .getByRole("button", { name: /Liên hệ và xem lại/ })
    .click();
  console.log("STAGE submit");
  clicked = Date.now();
  await page
    .getByRole("button", { name: "Gửi tin để duyệt", exact: true })
    .click();
  try {
    await page
      .getByRole("heading", { name: "Đã gửi tin để duyệt", exact: true })
      .waitFor({ timeout: 120000 });
  } catch (error) {
    console.log(
      JSON.stringify({
        posts,
        puts: puts.length,
        alerts: await page.getByRole("alert").allTextContents(),
        status: await page.locator("main").innerText(),
      }),
    );
    throw error;
  }
  result.acceptedMs = Date.now() - clicked;
  result.posts = posts;
  result.r2Puts = puts.length;
  result.pageErrors = errors;
  const row = await db.listing.findFirst({ where: { ownerId: owner.id } });
  const first = await db.listingRevision.findFirst({
    where: { listingId: row.id },
    orderBy: { revision: "desc" },
  });
  result.statusAtReceipt = first.status;
  assert.equal(posts.length, 2);
  assert.equal(puts.length, 6);
  assert.deepEqual(errors, []);
  assert.ok(["processing", "pending"].includes(first.status));
  console.log("RECEIVED", JSON.stringify(result));
  const deadline = Date.now() + 180000;
  let final = first;
  while (final.status === "processing" && Date.now() < deadline) {
    await new Promise((r) => setTimeout(r, 1000));
    final = await db.listingRevision.findUnique({ where: { id: first.id } });
  }
  result.readyMs = Date.now() - clicked;
  result.finalStatus = final.status;
  assert.equal(final.status, "pending");
  assert.equal(
    await db.listingPublication.count({ where: { listingId: row.id } }),
    0,
  );
  await writeFile(
    new URL(
      "../../../docs/backend/async-submission-results.json",
      import.meta.url,
    ),
    JSON.stringify(result, null, 2) + "\n",
  );
  console.log("COMPLETE", JSON.stringify(result));
} catch (error) {
  console.error("REAL FLOW FAILED", error);
  throw error;
} finally {
  console.log("STAGE cleanup");
  await browser?.close();
  if (app) {
    await app.get(MediaService).onModuleDestroy();
    if (owner && db) {
      const assets = await db.mediaAsset.findMany({
        where: { ownerId: owner.id },
      });
      const keys = [
        ...new Set(
          assets.flatMap((a) =>
            [a.stagingKey, a.mediaKey, a.thumbnailKey].filter(Boolean),
          ),
        ),
      ];
      if (keys.length) await app.get(StorageService).removeMany(keys);
      await db.listingRevision.deleteMany({
        where: { listing: { ownerId: owner.id } },
      });
      await db.listing.deleteMany({ where: { ownerId: owner.id } });
      await db.mediaAsset.deleteMany({ where: { ownerId: owner.id } });
      await db.user.delete({ where: { id: owner.id } });
    }
    await app.close();
  }
  if (folder) await rm(folder, { recursive: true, force: true });
}
