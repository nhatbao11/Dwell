import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { validDraft } from '../../api/tests/listing-fixture.mjs';

const browser = await chromium.launch({ channel: 'chrome', args: ['--no-sandbox'] });
const listingId = 'e7ee9530-e101-4596-8a82-9426b5ebeda9';
const draft = await validDraft();
const assets = Array.from({ length: 6 }, (_, i) => ({
  id: `d0000000-0000-4000-8000-00000000000${i}`,
  kind: i === 5 ? 'VIDEO' : 'IMAGE',
  status: 'READY',
  url: '/images/listing-placeholder.svg',
  width: 1280,
  height: 720,
  seconds: i === 5 ? 32 : null,
  size: 100,
  fingerprint: `saved-${i}`,
  name: `saved-${i}`,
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
  media: assets.map((asset, i) => ({ assetId: asset.id, slot: i === 5 ? 'video' : `photo-${i}` })),
};
try {
  const page = await browser.newPage({
    viewport: { width: 375, height: 900 },
    hasTouch: true,
    isMobile: true,
  });
  const errors = [],
    submissions = [],
    calls = [],
    puts = [];
  const ids = new Map();
  let releaseUpload,
    releaseComplete,
    fail = true;
  const uploadGate = new Promise((resolve) => {
    releaseUpload = resolve;
  });
  const completeGate = new Promise((resolve) => {
    releaseComplete = resolve;
  });
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(() => localStorage.setItem('dwell_cookie_consent', 'essential'));
  await page.route('**/api/auth/**', async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    if (request.method() === 'POST') calls.push(path);
    let data = [];
    if (path.endsWith('/session'))
      data = {
        id: 'a0000000-0000-4000-8000-000000000001',
        fullName: 'Upload Test',
        email: 'upload@example.test',
        phone: '0912345678',
        roles: ['LANDLORD'],
      };
    else if (path.endsWith('/summary')) data = { remainingCredits: 3 };
    else if (path.endsWith('/media') && request.method() === 'POST') {
      const body = request.postDataJSON();
      if (!ids.has(body.name))
        ids.set(body.name, `f0000000-0000-4000-8000-${String(ids.size + 1).padStart(12, '0')}`);
      const id = ids.get(body.name);
      data = {
        id,
        expiresAt: new Date(Date.now() + 3600000).toISOString(),
        uploadUrl: `https://uploads.example.test/${id}`,
        headers: { 'Content-Type': body.mime },
      };
    } else if (path.endsWith('/submissions') && request.method() === 'POST') {
      const body = request.postDataJSON();
      submissions.push(body);
      data = {
        requestId: body.requestId,
        listing: { ...listing, version: 10, moderationStatus: 'uploading' },
        grants: body.media.map((ref) => ({
          id: ref.assetId,
          slot: ref.slot,
          uploadUrl: `https://uploads.example.test/${ref.assetId}`,
        })),
      };
    } else if (path.endsWith('/complete')) {
      await completeGate;
      data = { ...listing, version: 11, state: 'processing', moderationStatus: 'processing' };
    } else if (path.endsWith(`/${listingId}`)) data = listing;
    await route.fulfill({
      json: { success: true, data, meta: { page: 1, total: 0, totalPages: 0, counts: {} } },
    });
  });
  await page.route('https://uploads.example.test/**', async (route) => {
    const id = new URL(route.request().url()).pathname.slice(1);
    puts.push(id);
    const name = [...ids].find(([, value]) => value === id)?.[0];
    if (name === 'front.jpg') await uploadGate;
    if (name === 'extra-1.jpg' && fail) {
      fail = false;
      await route.fulfill({
        status: 500,
        headers: { 'access-control-allow-origin': '*' },
        body: '',
      });
    } else
      await route.fulfill({
        status: 200,
        headers: { 'access-control-allow-origin': '*' },
        body: '',
      });
  });
  await page.goto(
    `${process.env.WEB_TEST_URL || 'http://localhost:3001'}/landlord/listings/new?edit=${listingId}&step=3`,
  );
  await page.addStyleTag({ content: 'nextjs-portal {display:none !important}' });
  const image = async (name, color) => ({
    name,
    mimeType: 'image/jpeg',
    buffer: Buffer.from(
      await page.evaluate((color) => {
        const canvas = document.createElement('canvas');
        canvas.width = 1280;
        canvas.height = 720;
        const context = canvas.getContext('2d');
        context.fillStyle = color;
        context.fillRect(0, 0, 1280, 720);
        return Array.from(atob(canvas.toDataURL('image/jpeg').split(',')[1]), (c) =>
          c.charCodeAt(0),
        );
      }, color),
    ),
  });
  await page
    .getByLabel('Ảnh Toàn cảnh căn nhà', { exact: true })
    .setInputFiles(await image('front.jpg', '#112233'));
  await page.getByRole('img', { name: 'Toàn cảnh căn nhà', exact: true }).waitFor();
  await page
    .getByLabel('Thêm ảnh bổ sung', { exact: true })
    .setInputFiles([await image('extra-1.jpg', '#334455'), await image('extra-2.jpg', '#556677')]);
  const panel = page.getByRole('region', { name: 'Tải ảnh/video trước khi gửi tin' });
  const start = panel.getByRole('button', { name: 'Bắt đầu tải ảnh/video', exact: true });
  await start.waitFor();
  assert.equal(calls.length, 0, 'selection and preview make no upload requests');
  await start.click();
  await panel.getByRole('button', { name: 'Thử lại extra-1.jpg', exact: true }).waitFor();
  const nav = page.getByRole('navigation', { name: 'Các bước đăng tin' }).getByRole('button');
  await nav.nth(3).click();
  await page.getByLabel('Tiền thuê mỗi tháng', { exact: true }).fill('3200000');
  assert.equal(
    await page.getByLabel('Tiền thuê mỗi tháng', { exact: true }).inputValue(),
    '3.200.000',
    'background transfer does not lock the next step',
  );
  await panel.getByRole('button', { name: 'Thử lại extra-1.jpg', exact: true }).click();
  releaseUpload();
  await panel.getByText('Đã tải 3/3 tệp · 100% dung lượng.', { exact: true }).waitFor();
  assert.equal(submissions.length, 0, 'uploading alone never submits a listing');
  assert.ok(
    calls.every((path) => path.endsWith('/media')),
    'staging never calls media complete',
  );
  const first = ids.get('front.jpg');
  assert.equal(puts.filter((id) => id === first).length, 1, 'retry keeps successful/ongoing files');
  assert.equal(puts.length, 4, 'only the failed file was retried');
  await nav.nth(2).click();
  assert.equal(await panel.getByText('Đã tải lên · chưa gửi duyệt', { exact: true }).count(), 3);
  const callsBeforeReplacement = calls.length;
  await page
    .getByLabel('Ảnh Toàn cảnh căn nhà', { exact: true })
    .setInputFiles(await image('replacement.jpg', '#778899'));
  await panel.getByRole('button', { name: 'Tải các tệp còn lại', exact: true }).waitFor();
  assert.equal(
    calls.length,
    callsBeforeReplacement,
    'a replacement requires another explicit upload action',
  );
  await panel.getByRole('button', { name: 'Tải các tệp còn lại', exact: true }).click();
  await panel.getByText('Đã tải 3/3 tệp · 100% dung lượng.', { exact: true }).waitFor();
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await page.screenshot({ path: '/tmp/dwell-background-upload-mobile.png', fullPage: true });
  await nav.nth(5).click();
  await page
    .getByRole('button', { name: 'Gửi duyệt bản cập nhật', exact: true })
    .filter({ visible: true })
    .click();
  await page.getByRole('region', { name: 'Tiến trình gửi tin' }).waitFor();
  await page.getByText('Đang xác nhận đã nhận đủ tệp…', { exact: true }).waitFor();
  assert.equal(
    await page.getByRole('heading', { name: 'Đã gửi tin để duyệt', exact: true }).count(),
    0,
    'success waits for server confirmation',
  );
  assert.equal(submissions.length, 1);
  assert.equal(submissions[0].files.length, 0, 'final submission reuses staged uploads');
  assert.equal(submissions[0].media.length, 8);
  assert.equal(puts.length, 5, 'final submission uploads no staged file again');
  assert.equal(
    submissions[0].media.some((ref) => ref.assetId === first),
    false,
    'removed receipt is not submitted',
  );
  releaseComplete();
  await page.getByRole('heading', { name: 'Đã gửi tin để duyệt', exact: true }).waitFor();
  assert.deepEqual(errors, []);
  console.log(
    'Background upload: explicit start, editing while uploading, per-file retry, reuse at final submit, durable receipt and mobile layout passed.',
  );
} finally {
  await browser.close();
}
