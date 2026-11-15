// Requires a Web dev server; no real listing or media is submitted.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { validDraft } from '../../api/tests/listing-fixture.mjs';

const base = process.env.WEB_TEST_URL || 'http://localhost:3100';
const owner = 'a0000000-0000-4000-8000-000000000001';
const listingId = 'e7ee9530-e101-4596-8a82-9426b5ebeda9';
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
  name: `room-${i}.webp`,
}));
const listing = {
  id: listingId,
  version: 9,
  draft: await validDraft(),
  cover: 0,
  state: 'draft',
  moderationStatus: 'draft',
  canPublish: false,
  reason: null,
  updatedAt: new Date().toISOString(),
  assets,
  media: assets.map((asset, i) => ({ assetId: asset.id, slot: i === 5 ? 'video' : `photo-${i}` })),
};
const requests = [];
const errors = [];
const replacement = {
  ...assets[0],
  id: 'd0000000-0000-4000-8000-000000000099',
  name: 'replacement.png',
};
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true });
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(() => localStorage.setItem('dwell_cookie_consent', 'essential'));
  await page.route('**/api/auth/**', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    let data = [];
    if (url.pathname.endsWith('/session'))
      data = {
        id: owner,
        fullName: 'Media Test',
        email: 'media@example.test',
        phone: '0912345678',
        roles: ['LANDLORD'],
      };
    else if (url.pathname.endsWith('/summary')) data = { remainingCredits: 3 };
    else if (url.pathname.endsWith('/submissions') && request.method() === 'POST') {
      const body = request.postDataJSON();
      requests.push(body);
      if (body.media.some((ref) => ref.assetId === assets[0].id))
        return route.fulfill({
          status: 400,
          json: {
            success: false,
            error: {
              code: 'SUBMISSION_MEDIA_INVALID',
              message:
                'Tệp “room-0.webp” không đạt yêu cầu xử lý. Quay lại bước 3 để chọn lại tệp này; các tệp khác được giữ nguyên.',
            },
          },
        });
      data = {
        requestId: body.requestId,
        listing: { ...listing, version: 10, moderationStatus: 'uploading' },
        grants: [],
      };
    } else if (url.pathname.endsWith('/media') && request.method() === 'POST')
      data = { id: replacement.id, asset: replacement };
    else if (url.pathname.endsWith('/complete'))
      data = { ...listing, version: 11, state: 'processing', moderationStatus: 'processing' };
    else if (url.pathname.endsWith(`/${listingId}`)) data = listing;
    await route.fulfill({
      json: { success: true, data, meta: { total: 0, totalPages: 0, counts: {} } },
    });
  });
  await page.goto(`${base}/landlord/listings/new?edit=${listingId}&step=5`);
  await page.getByRole('button', { name: 'Gửi duyệt bản cập nhật', exact: true }).click();
  await page.waitForURL('**step=3');
  await page.getByText(/Tệp “room-0.webp” không đạt yêu cầu xử lý/).waitFor();
  assert.equal(requests.length, 1);
  assert.equal(await page.getByLabel('Ảnh Góc đối diện', { exact: true }).count(), 1);
  const encoded = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 1280;
    canvas.height = 720;
    const context = canvas.getContext('2d');
    context.fillStyle = '#193158';
    context.fillRect(0, 0, 1280, 720);
    return canvas.toDataURL('image/png').split(',')[1];
  });
  await page.getByLabel('Ảnh Toàn cảnh căn nhà', { exact: true }).setInputFiles({
    name: 'replacement.png',
    mimeType: 'image/png',
    buffer: Buffer.from(encoded, 'base64'),
  });
  await page.waitForFunction(() =>
    [...document.querySelectorAll('input[type="file"]')].every((input) => !input.disabled),
  );
  await page
    .getByRole('navigation', { name: 'Các bước đăng tin' })
    .getByRole('button')
    .nth(4)
    .click();
  await page.getByRole('button', { name: 'Gửi duyệt bản cập nhật', exact: true }).click();
  await page.getByRole('heading', { name: 'Gửi tin thành công', exact: true }).waitFor();
  assert.equal(requests.length, 2);
  const retry = requests[1];
  assert.notEqual(retry.requestId, requests[0].requestId);
  assert.equal(retry.media.find((ref) => ref.slot === 'photo-0').assetId, replacement.id);
  for (const ref of requests[0].media.filter((ref) => ref.slot !== 'photo-0'))
    assert.deepEqual(
      retry.media.find((item) => item.slot === ref.slot),
      ref,
      'valid files are preserved',
    );
  assert.deepEqual(errors, []);
  console.log(
    'PASS: rejected media returns to step 3 with its filename; replacing just that image allows submission',
  );
} finally {
  await browser.close();
}
