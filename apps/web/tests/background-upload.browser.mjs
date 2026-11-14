import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { validDraft } from '../../api/tests/listing-fixture.mjs';

const browser = await chromium.launch({ channel: 'chrome', args: ['--no-sandbox'] });
const listingId = 'e7ee9530-e101-4596-8a82-9426b5ebeda9';
const draft = await validDraft();
const videoBuffer = execFileSync('ffmpeg', [
  '-hide_banner',
  '-loglevel',
  'error',
  '-f',
  'lavfi',
  '-i',
  'color=c=blue:s=1280x720:r=1',
  '-t',
  '2',
  '-c:v',
  'libx264',
  '-preset',
  'ultrafast',
  '-pix_fmt',
  'yuv420p',
  '-f',
  'mp4',
  '-movflags',
  'frag_keyframe+empty_moov',
  'pipe:1',
]);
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
  const context = await browser.newContext({
    viewport: { width: 375, height: 900 },
    hasTouch: true,
    isMobile: true,
  });
  const page = await context.newPage();
  const errors = [],
    submissions = [],
    calls = [],
    puts = [];
  const ids = new Map();
  let releaseUpload, releaseComplete;
  const uploadGate = new Promise((resolve) => {
    releaseUpload = resolve;
  });
  const completeGate = new Promise((resolve) => {
    releaseComplete = resolve;
  });
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(() => localStorage.setItem('dwell_cookie_consent', 'essential'));
  await context.route('**/api/auth/**', async (route) => {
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
    } else if (/\/media\/[^/]+\/complete$/.test(path)) {
      data = { accepted: true };
    } else if (path.endsWith('/media') && request.method() === 'GET') {
      const requested = new URL(request.url()).searchParams.get('ids').split(',');
      data = requested.map(
        (id) =>
          assets.find((asset) => asset.id === id) || {
            ...assets[[...ids].find(([, value]) => value === id)?.[0] === 'overview.mp4' ? 5 : 0],
            id,
            url: `https://media-test.r2.dev/${id}.${[...ids].find(([, value]) => value === id)?.[0] === 'overview.mp4' ? 'mp4' : 'jpg'}`,
            name: [...ids].find(([, value]) => value === id)?.[0] || 'photo.jpg',
          },
      );
    } else if (path.endsWith('/complete')) {
      await completeGate;
      data = { ...listing, version: 11, state: 'processing', moderationStatus: 'processing' };
    } else if (path.endsWith(`/${listingId}`)) data = listing;
    await route.fulfill({
      json: { success: true, data, meta: { page: 1, total: 0, totalPages: 0, counts: {} } },
    });
  });
  await context.route('https://media-test.r2.dev/**', (route) =>
    route.fulfill({
      contentType: route.request().url().endsWith('.mp4') ? 'video/mp4' : 'image/svg+xml',
      body: route.request().url().endsWith('.mp4')
        ? videoBuffer
        : '<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720"/>',
    }),
  );
  await context.route('https://uploads.example.test/**', async (route) => {
    const id = new URL(route.request().url()).pathname.slice(1);
    puts.push(id);
    const name = [...ids].find(([, value]) => value === id)?.[0];
    if (name === 'front.jpg') await uploadGate;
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
  await page
    .getByLabel('Video tổng quan', { exact: true })
    .setInputFiles({ name: 'overview.mp4', mimeType: 'video/mp4', buffer: videoBuffer });
  assert.equal(await page.getByText('Hướng dẫn quay video', { exact: true }).count(), 0);
  assert.equal(await page.getByText('Tiêu chuẩn hình ảnh và video', { exact: true }).count(), 0);
  assert.equal(
    await page.getByRole('button', { name: 'Bắt đầu tải ảnh/video', exact: true }).count(),
    0,
  );
  assert.equal(calls.length, 0, 'selection and preview make no upload requests');
  const nav = page.getByRole('navigation', { name: 'Các bước đăng tin' }).getByRole('button');
  const dispatched = page.waitForRequest((request) =>
    /\/media\/[^/]+\/complete$/.test(new URL(request.url()).pathname),
  );
  await page
    .getByRole('button', { name: 'Tiếp tục: Tiền thuê và các khoản phí', exact: true })
    .click();
  await page.waitForURL('**step=4');
  await page.waitForFunction(() =>
    document.querySelector('input[aria-label="Tiền thuê mỗi tháng"]'),
  );
  await page.getByLabel('Tiền thuê mỗi tháng', { exact: true }).fill('3200000');
  assert.equal(
    await page.getByLabel('Tiền thuê mỗi tháng', { exact: true }).inputValue(),
    '3200000',
    'background transfer does not lock typing in the next step',
  );
  await dispatched;
  assert.equal(submissions.length, 0, 'background uploads never submit a listing');
  await page
    .getByRole('button', { name: 'Lưu nháp', exact: true })
    .filter({ visible: true })
    .click();
  assert.equal(
    await page
      .locator('section[aria-label="Thông báo"]')
      .getByText('Đã lưu nháp trên thiết bị.', { exact: true })
      .count(),
    0,
    'save waits for in-flight transfers',
  );
  releaseUpload();
  await page
    .locator('section[aria-label="Thông báo"]')
    .getByText('Đã lưu nháp trên thiết bị.', { exact: true })
    .waitFor();
  assert.equal(puts.length, 4, 'each new photo/video uploaded exactly once');
  assert.equal(
    calls.filter((path) => /\/media\/[^/]+\/complete$/.test(path)).length,
    4,
    'worker processing dispatched for each new file',
  );
  const saved = await page.evaluate(() => {
    const prefix = 'dwell:landlord:draft:';
    const key = Object.keys(localStorage).find((key) => key.startsWith(prefix));
    return { key, ...JSON.parse(localStorage.getItem(key)) };
  });
  assert.equal(saved.media.length, 8, 'draft stores both new and existing media references');
  assert.equal(saved.hasLocalFiles, false, 'saved media no longer needs local files');
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: '/tmp/dwell-background-upload-mobile.png', fullPage: true });
  // Reload the saved draft in a fresh tab; its previews must come from owned R2 assets.
  const restored = await context.newPage();
  restored.on('pageerror', (error) => errors.push(error.message));
  await restored.goto(
    `${process.env.WEB_TEST_URL || 'http://localhost:3001'}/landlord/listings/new?draft=${saved.key.split(':').at(-1)}&step=3`,
  );
  await restored.getByRole('img', { name: 'Toàn cảnh căn nhà', exact: true }).waitFor();
  await restored.waitForFunction(() =>
    [...document.querySelectorAll('main img')].some((img) =>
      img.getAttribute('src')?.includes('media-test.r2.dev'),
    ),
  );
  assert.equal(await restored.getByLabel('Video tổng quan', { exact: true }).count(), 1);
  assert.ok(
    (
      await restored.getByLabel('Xem trước video đã chọn', { exact: true }).getAttribute('src')
    ).includes(ids.get('overview.mp4')),
    'restored video uses its uploaded R2 asset',
  );
  await restored.close();
  await nav.nth(4).click();
  await page
    .getByRole('button', { name: 'Gửi duyệt bản cập nhật', exact: true })
    .filter({ visible: true })
    .click();
  await page.getByRole('region', { name: 'Tiến trình gửi tin' }).waitFor();
  await page.getByText('Đang xác nhận đã nhận đủ tệp…', { exact: true }).waitFor();
  assert.equal(
    await page.getByRole('heading', { name: 'Gửi tin thành công', exact: true }).count(),
    0,
    'success waits for server confirmation',
  );
  assert.equal(submissions.length, 1);
  assert.equal(submissions[0].files.length, 0, 'final submission reuses staged uploads');
  assert.equal(submissions[0].media.length, 8);
  assert.equal(puts.length, 4, 'final submission uploads no background file again');
  releaseComplete();
  await page.getByRole('heading', { name: 'Gửi tin thành công', exact: true }).waitFor();
  assert.deepEqual(errors, []);
  console.log(
    'Background upload: starts at step 4, dispatches processing, saves/restores asset references and reuses files at final submission.',
  );
} finally {
  await browser.close();
}
