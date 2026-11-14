import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const directory = await mkdtemp(join(tmpdir(), 'dwell-admin-review-'));
const videoPath = join(directory, 'review.mp4');
execFileSync('ffmpeg', [
  '-loglevel',
  'error',
  '-f',
  'lavfi',
  '-i',
  'color=c=beige:s=640x360:r=1',
  '-t',
  '2',
  '-c:v',
  'libx264',
  '-pix_fmt',
  'yuv420p',
  videoPath,
]);
const videoBytes = await readFile(videoPath);
const browser = await chromium.launch({ channel: 'chrome', args: ['--no-sandbox'] });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const id = 'a0000000-0000-4000-8000-000000000001';
  const review = {
    id,
    revision: 1,
    status: 'pending',
    submittedAt: new Date().toISOString(),
    cover: 2,
    owner: {
      id: 'owner-1',
      fullName: 'Chủ nhà kiểm thử',
      phone: '0912345678',
      email: 'owner@example.test',
    },
    draft: {
      title: 'Phòng trọ kiểm thử duyệt tin',
      type: 'Phòng trọ',
      description: 'Mô tả đầy đủ của phiên bản gửi duyệt.',
      province: 'Thành phố Hồ Chí Minh',
      ward: 'Phường Thủ Đức',
      district: '',
      address: '123 Đường kiểm thử',
      latitude: 10.8,
      longitude: 106.7,
      area: '30',
      rent: '3500000',
      deposit: '3500000',
      bedrooms: '1',
      bathroom: 'Riêng',
      kitchen: 'Riêng',
      furnishing: 'Nội thất cơ bản',
      equipment: ['Máy lạnh'],
      amenities: ['Chỗ để xe máy'],
      loft: 'Không',
      balcony: 'Có',
      window: 'Có',
      entrance: 'Riêng',
      fees: [{ id: 'fee-0', name: 'Điện', mode: 'USAGE', unit: 'đ/kWh', amount: '3500' }],
      minLease: '6',
      maxTenants: '2',
      contractMonths: '12',
      renewal: 'Có thể gia hạn',
      noticeDays: '30',
      availability: 'now',
      availableDate: '',
      pets: 'Có',
      petsNote: '',
      smoking: 'Không',
      curfew: 'Có quy định giờ giấc',
      closeTime: '23:00',
      openTime: '05:00',
      cooking: 'Có',
      noise: 'Có khung giờ hạn chế',
      quietStart: '22:00',
      quietEnd: '06:00',
      depositPolicy: 'Hoàn cọc theo hợp đồng',
      otherRules: 'Giữ vệ sinh chung',
      contactName: 'Người nhận liên hệ',
      phone: '0987654321',
      email: 'contact@example.test',
    },
    media: [
      ...Array.from({ length: 5 }, (_, i) => ({ slot: `photo-${i}`, assetId: `photo-${i}` })),
      { slot: 'video', assetId: 'video-1' },
    ],
    assets: [
      ...Array.from({ length: 5 }, (_, i) => ({
        id: `photo-${i}`,
        kind: 'IMAGE',
        status: 'READY',
        url: `/images/listing-placeholder.svg?image=${i}`,
      })),
      { id: 'video-1', kind: 'VIDEO', status: 'READY', url: '/admin-review.mp4', seconds: 125 },
    ],
    checks: [],
    reason: null,
  };
  let decisions = 0;
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => localStorage.setItem('dwell_cookie_consent', 'essential'));
  await page.route('**/admin-review.mp4', (route) =>
    route.fulfill({ contentType: 'video/mp4', body: videoBytes }),
  );
  await page.route('**/api/auth/**', async (route) => {
    const url = new URL(route.request().url());
    let data = [];
    if (url.pathname.endsWith('/session'))
      data = {
        id: 'admin-1',
        fullName: 'Admin Test',
        roles: ['ADMIN'],
        email: 'admin@example.test',
      };
    else if (url.pathname.endsWith('/decision')) {
      const body = route.request().postDataJSON();
      assert.equal(body.decision, 'approved');
      assert.deepEqual(body.checks, Array(6).fill('pass'));
      decisions++;
      review.status = 'approved';
      review.checks = body.checks;
      data = review;
    } else if (url.pathname.endsWith(`/listings/${id}`)) data = review;
    await route.fulfill({ json: { success: true, data } });
  });
  await page.goto(`${process.env.WEB_TEST_URL || 'http://localhost:3001'}/admin/moderation/${id}`);
  await page.getByRole('heading', { name: review.draft.title, exact: true }).waitFor();
  const video = page.getByLabel('Video tổng quan căn nhà', { exact: true });
  await video.evaluate(
    (element) =>
      element.readyState >= 1 ||
      new Promise((resolve, reject) => {
        element.addEventListener('loadedmetadata', resolve, { once: true });
        element.addEventListener('error', reject, { once: true });
      }),
  );
  await page.getByText('Video tổng quan · 2:05', { exact: true }).waitFor();
  for (const width of [375, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    const box = await video.boundingBox();
    assert.ok(box.width >= (width < 640 ? 250 : 400), `large video at ${width}px`);
    assert.ok(box.height >= 140, `usable video height at ${width}px`);
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      true,
      `no overflow at ${width}px`,
    );
    await video.scrollIntoViewIfNeeded();
    if (width >= 1280) {
      const checklist = await page
        .getByRole('heading', { name: 'Checklist kiểm duyệt', exact: true })
        .locator('..')
        .boundingBox();
      assert.ok(checklist.y >= 68, 'sticky checklist stays below the admin header');
    }
    await page.screenshot({ path: `/tmp/dwell-admin-review-${width}.png`, fullPage: true });
  }
  await page.getByText('123 Đường kiểm thử', { exact: true }).waitFor();
  await page.getByText('23:00 – 05:00', { exact: true }).waitFor();
  await page.getByText('contact@example.test', { exact: true }).waitFor();
  await page.getByText('Giữ vệ sinh chung', { exact: true }).waitFor();
  const cover = page.getByRole('button', { name: 'Xem ảnh 3', exact: true });
  assert.equal(await cover.getByText('Ảnh đại diện', { exact: true }).count(), 1);
  for (const button of await page.getByRole('button', { name: 'Đạt', exact: true }).all())
    await button.click();
  await page.getByRole('button', { name: 'Phê duyệt và công khai', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('textbox').fill('Đã kiểm tra đủ nội dung và hình ảnh video.');
  await dialog.getByRole('button', { name: 'Xác nhận quyết định', exact: true }).click();
  await page.getByText('Đã duyệt và công khai tin.', { exact: true }).last().waitFor();
  assert.equal(decisions, 1);
  await page.reload();
  await page.getByRole('heading', { name: review.draft.title, exact: true }).waitFor();
  assert.equal(
    await page.getByRole('button', { name: 'Đạt', exact: true, pressed: true }).count(),
    6,
  );
  assert.deepEqual(errors, []);
  console.log({
    responsiveReviewVideo: true,
    actualDraftFields: true,
    approvedChecksRestored: true,
    approvalFlow: true,
  });
} finally {
  await browser.close();
  await rm(directory, { recursive: true, force: true });
}
