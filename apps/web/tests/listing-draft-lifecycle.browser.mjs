import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { validDraft } from '../../api/tests/listing-fixture.mjs';

const baseUrl = process.env.WEB_TEST_URL || 'http://localhost:3001';
const owner = 'a0000000-0000-4000-8000-000000000001';
const listingId = 'e7ee9530-e101-4596-8a82-9426b5ebeda9';
const draft = await validDraft();
const assets = Array.from({ length: 6 }, (_, i) => ({
  id: `d0000000-0000-4000-8000-00000000000${i}`,
  kind: i === 5 ? 'VIDEO' : 'IMAGE',
  status: 'READY',
  url: '/images/listing-placeholder.svg',
  width: 1280,
  height: 720,
  seconds: i === 5 ? 33 : null,
  size: 100,
  fingerprint: `hash-${i}`,
  name: `file-${i}`,
}));
const listing = {
  id: listingId,
  version: 9,
  draft,
  cover: 0,
  state: 'draft',
  moderationStatus: 'draft',
  canPublish: false,
  reason: null,
  updatedAt: new Date().toISOString(),
  assets,
  media: assets.map((a, i) => ({ assetId: a.id, slot: i === 5 ? 'video' : `photo-${i}` })),
};
const submissions = [];
let currentListing = listing;
const executablePath =
  process.env.CHROME_PATH || '/home/bao/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome';
let browser;
try {
  browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--no-sandbox'],
  });
} catch {
  browser = await chromium.launch({
    executablePath,
    headless: true,
    args: ['--no-sandbox'],
  });
}
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (dialog) => dialog.dismiss());
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'onLine', { value: true });
    localStorage.setItem('dwell_cookie_consent', 'essential');
  });
  await page.route('**/api/auth/**', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    let data;
    if (url.pathname.endsWith('/session'))
      data = {
        id: owner,
        fullName: 'Draft Test',
        email: 'draft@example.test',
        phone: '0912345678',
        roles: ['LANDLORD'],
      };
    else if (url.pathname.endsWith('/summary')) data = { remainingCredits: 3 };
    else if (url.pathname.endsWith('/submissions') && request.method() === 'POST') {
      const body = request.postDataJSON();
      submissions.push(body);
      data = {
        requestId: body.requestId,
        listing: { ...listing, version: 10, moderationStatus: 'uploading' },
        grants: [],
      };
    } else if (url.pathname.endsWith('/complete')) {
      currentListing = {
        ...listing,
        version: 11,
        state: 'processing',
        moderationStatus: 'processing',
      };
      data = currentListing;
    } else if (url.pathname.endsWith(`/${listingId}`)) data = currentListing;
    else data = [];
    await route.fulfill({
      json: { success: true, data, meta: { page: 1, total: 0, totalPages: 0, counts: {} } },
    });
  });
  await page.route('https://tile.openstreetmap.org/**', (route) => route.abort());
  const openNew = () => page.goto(`${baseUrl}/landlord/listings/new`);
  const nav = () => page.getByRole('navigation', { name: 'Các bước đăng tin' }).getByRole('button');
  const localKeys = () =>
    page.evaluate(() =>
      Object.keys(localStorage).filter((k) => k.startsWith('dwell:landlord:draft')),
    );
  await openNew();
  await page.getByLabel('Địa chỉ chi tiết', { exact: true }).fill('Nháp không lưu');
  await page.waitForTimeout(1200);
  assert.deepEqual(await localKeys(), [], 'typing does not autosave');
  await page.getByRole('link', { name: 'Thoát', exact: true }).click();
  await page.getByRole('button', { name: 'Tiếp tục sửa', exact: true }).click();
  assert.equal(
    await page.getByLabel('Địa chỉ chi tiết', { exact: true }).inputValue(),
    'Nháp không lưu',
  );
  await page.getByRole('link', { name: 'Thoát', exact: true }).click();
  await page.getByRole('button', { name: 'Không lưu', exact: true }).click();
  await page.waitForURL('**/landlord/listings');
  assert.equal(await page.getByRole('region', { name: 'Nháp trên thiết bị' }).count(), 0);
  await openNew();
  assert.equal(await page.getByLabel('Địa chỉ chi tiết', { exact: true }).inputValue(), '');
  await page.getByLabel('Địa chỉ chi tiết', { exact: true }).fill('Nháp A');
  await nav().nth(3).click();
  await page.waitForURL('**step=4');
  await page.getByRole('link', { name: 'Thoát', exact: true }).click();
  await page
    .getByRole('dialog', { name: 'Lưu bản nháp?', exact: true })
    .getByRole('button', { name: 'Lưu nháp', exact: true })
    .click();
  await page.waitForURL('**/landlord/listings');
  await page.getByText('Nháp trên thiết bị · 1', { exact: true }).waitFor();
  const firstHref = await page
    .getByRole('link', { name: 'Mở nháp', exact: true })
    .getAttribute('href');
  await openNew();
  assert.equal(
    await page.getByLabel('Địa chỉ chi tiết', { exact: true }).inputValue(),
    '',
    'new does not restore A',
  );
  await page.getByLabel('Địa chỉ chi tiết', { exact: true }).fill('Nháp B');
  await page.getByRole('link', { name: 'Thoát', exact: true }).click();
  await page
    .getByRole('dialog', { name: 'Lưu bản nháp?', exact: true })
    .getByRole('button', { name: 'Lưu nháp', exact: true })
    .click();
  await page.waitForURL('**/landlord/listings');
  await page.getByText('Nháp trên thiết bị · 2', { exact: true }).waitFor();
  await page.goto(`${baseUrl}${firstHref}`);
  await nav().nth(0).click();
  await page.waitForURL('**step=1');
  assert.equal(await page.getByLabel('Địa chỉ chi tiết', { exact: true }).inputValue(), 'Nháp A');
  await page.getByRole('link', { name: 'Thoát', exact: true }).click();
  await page.getByRole('button', { name: 'Không lưu', exact: true }).click();
  await page.waitForURL('**/landlord/listings');
  await page.getByText('Nháp trên thiết bị · 1', { exact: true }).waitFor();
  // A local snapshot may have a stale server version; editing fetches the current one.
  const resume = 'b0000000-0000-4000-8000-000000000002';
  await page.evaluate(
    ({ owner, resume, listingId, draft }) => {
      localStorage.setItem(
        `dwell:landlord:draft:${owner}:local:${resume}`,
        JSON.stringify({
          draft,
          serverId: listingId,
          serverVersion: 1,
          cover: 0,
          hasLocalFiles: false,
          step: 7,
        }),
      );
    },
    { owner, resume, listingId, draft },
  );
  await page.goto(`${baseUrl}/landlord/listings/new?draft=${resume}&step=7`);
  await page.getByRole('button', { name: 'Gửi duyệt bản cập nhật', exact: true }).click();
  await page.getByRole('heading', { name: 'Gửi tin thành công', exact: true }).waitFor();
  assert.equal(submissions.length, 1);
  assert.equal(submissions[0].listingId, listingId);
  assert.equal(submissions[0].version, 9, 'fresh server version replaces stale local version');
  assert.equal(
    await page.evaluate(
      ({ owner, resume }) => localStorage.getItem(`dwell:landlord:draft:${owner}:local:${resume}`),
      { owner, resume },
    ),
    null,
  );
  assert.equal(
    await page.getByRole('link', { name: 'Quay về trang chủ', exact: true }).getAttribute('href'),
    '/',
  );
  assert.equal(
    await page.locator('main a, main button').count(),
    2,
    'receipt has exactly two actions',
  );
  assert.equal(
    await page.getByRole('button', { name: 'Cập nhật trạng thái', exact: true }).count(),
    0,
  );
  assert.equal(await page.getByRole('link', { name: 'Chỉnh sửa tin', exact: true }).count(), 0);
  await page
    .getByText('Tin của bạn đang chờ duyệt và sẽ hiển thị sau khi được chấp thuận.', {
      exact: true,
    })
    .waitFor();
  await page.evaluate(() =>
    Promise.all(document.getAnimations().map((animation) => animation.finished)),
  );
  for (const width of [375, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.evaluate(() => scrollTo(0, 0));
    await page.screenshot({ path: `/tmp/dwell-step-seven-${width}.png`, fullPage: true });
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      true,
      `submitted screen fits ${width}px`,
    );
    assert.equal(await page.locator('aside').count(), 0, 'receipt has no sidebars');
  }
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.getByRole('button', { name: 'Đăng tin mới', exact: true }).click();
  await page.waitForURL('**/landlord/listings/new');
  await page.getByLabel('Địa chỉ chi tiết', { exact: true }).waitFor();
  assert.equal(await page.getByLabel('Địa chỉ chi tiết', { exact: true }).inputValue(), '');
  await nav().nth(1).click();
  await page.waitForURL('**step=2');
  assert.equal(await page.getByLabel('Tiêu đề tin đăng', { exact: true }).inputValue(), '');
  await nav().nth(2).click();
  await page.waitForURL('**step=3');
  assert.equal(await page.getByLabel('Xem trước video đã chọn', { exact: true }).count(), 0);
  // A second, genuinely new submission must not reuse the previous listing identity.
  const fresh = 'c0000000-0000-4000-8000-000000000003';
  await page.evaluate(
    ({ owner, fresh, draft }) => {
      localStorage.setItem(
        `dwell:landlord:draft:${owner}:local:${fresh}`,
        JSON.stringify({
          draft,
          serverId: null,
          serverVersion: 0,
          cover: 0,
          hasLocalFiles: true,
          step: 3,
        }),
      );
    },
    { owner, fresh, draft },
  );
  await page.goto(`${baseUrl}/landlord/listings/new?draft=${fresh}&step=3`);
  const inputs = page.locator('input[type="file"][aria-label^="Ảnh "]');
  await inputs.first().waitFor({ state: 'attached' });
  for (let i = 0; i < 5; i++) {
    const encoded = await page.evaluate((i) => {
      const canvas = document.createElement('canvas');
      canvas.width = 1280;
      canvas.height = 720;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = `rgb(${i * 40}, 50, 100)`;
      ctx.fillRect(0, 0, 1280, 720);
      return canvas.toDataURL('image/png').split(',')[1];
    }, i);
    await inputs.nth(i).setInputFiles({
      name: `room-${i}.png`,
      mimeType: 'image/png',
      buffer: Buffer.from(encoded, 'base64'),
    });
    await page.waitForFunction(() =>
      [...document.querySelectorAll('input[type="file"]')].every((input) => !input.disabled),
    );
  }
  await page.getByLabel('Video tổng quan', { exact: true }).setInputFiles({
    name: 'room.mp4',
    mimeType: 'video/mp4',
    buffer: Buffer.from('original-video'),
  });
  await nav().nth(4).click();
  await page.waitForURL('**step=5');
  await page.getByRole('button', { name: 'Gửi tin để duyệt', exact: true }).click();
  await page.getByRole('heading', { name: 'Gửi tin thành công', exact: true }).waitFor();
  assert.equal(submissions.length, 2);
  assert.equal(
    submissions[1].listingId,
    undefined,
    'new listing never carries the previous listing id',
  );
  assert.equal(submissions[1].version, 0);
  assert.equal(submissions[1].files.length, 6);
  assert.notEqual(submissions[1].requestId, submissions[0].requestId);
  await page.getByRole('link', { name: 'Quay về trang chủ', exact: true }).click();
  await page.waitForURL(baseUrl + '/');
  await page.getByRole('link', { name: 'Đăng tin cho thuê', exact: true }).first().click();
  await page
    .getByRole('button', { name: /Cho thuê nhà ở/ })
    .first()
    .click();
  await page.waitForURL('**/landlord/listings/new');
  await page.getByLabel('Địa chỉ chi tiết', { exact: true }).fill('Kiểm tra nút quay lại');
  await page.evaluate(() => window.history.back());
  await page.getByRole('heading', { name: 'Lưu bản nháp?', exact: true }).waitFor();
  await page.getByRole('button', { name: 'Tiếp tục sửa', exact: true }).click();
  assert.equal(
    await page.getByLabel('Địa chỉ chi tiết', { exact: true }).inputValue(),
    'Kiểm tra nút quay lại',
  );
  await page.getByRole('link', { name: 'Thoát', exact: true }).click();
  await page.getByRole('button', { name: 'Không lưu', exact: true }).click();
  await page.waitForURL('**/landlord/listings');
  assert.deepEqual(errors, []);
  console.log({
    noAutosave: true,
    namedDraftsIsolated: true,
    discardDeletesOnlySelected: true,
    freshServerVersion: true,
    successResetsForm: true,
    secondSubmissionHasNoOldId: true,
    browserBackAsksBeforeLeaving: true,
  });
} finally {
  await browser.close();
}
