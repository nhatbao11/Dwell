import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { join } from 'node:path';

const fixtures = process.env.VIDEO_PREVIEW_FIXTURES;
if (!fixtures)
  throw new Error(
    'Set VIDEO_PREVIEW_FIXTURES to a folder containing the four documented video fixtures.',
  );
(async () => {
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--no-sandbox'],
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    const posts = [],
      errors = [],
      engines = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('request', (r) => {
      if (r.method() === 'POST') posts.push(r.url());
      if (r.url().includes('ffmpeg-core.wasm')) engines.push(r.url());
    });
    page.on('console', (m) => {
      if (m.type() === 'error') console.log('console', m.text());
    });
    await page.route('**/api/auth/**', async (route) => {
      const url = route.request().url();
      const data = url.includes('/session')
        ? {
            id: 'a0000000-0000-4000-8000-000000000001',
            fullName: 'Preview Test',
            email: 'preview@example.test',
            phone: '0900000000',
            roles: ['LANDLORD'],
            emailVerifiedAt: null,
            phoneVerifiedAt: null,
          }
        : url.includes('/summary')
          ? { totalCredits: 3, usedCredits: 0, remainingCredits: 3 }
          : [];
      await route.fulfill({
        json: {
          success: true,
          data,
          meta: { page: 1, limit: 20, total: 0, totalPages: 0, counts: {} },
        },
      });
    });
    await page.goto(
      `${process.env.VIDEO_PREVIEW_BASE_URL || 'http://localhost:3001'}/landlord/listings/new?step=3`,
    );
    const input = page.getByLabel('Video tổng quan', { exact: true });
    await input.waitFor({ state: 'attached', timeout: 60000 });
    for (const file of ['phone.mp4', 'phone.mov', 'hevc-audio.mov', 'phone-hevc10.mov']) {
      const start = Date.now();
      await input.setInputFiles(join(fixtures, file));
      const video = page.getByLabel('Xem trước video đã chọn', { exact: true });
      await video.waitFor({ state: 'visible', timeout: 2000 });
      await page.waitForFunction(
        () => {
          const v = document.querySelector('video');
          return v && v.videoWidth > 0 && v.videoHeight > 0 && v.readyState >= 2;
        },
        null,
        { timeout: 160000 },
      );
      const before = await video.evaluate((v) => ({
        paused: v.paused,
        autoplay: v.autoplay,
        width: v.videoWidth,
        height: v.videoHeight,
        src: v.src,
      }));
      assert.equal(before.paused, true);
      assert.equal(before.autoplay, false);
      await video.evaluate((v) => v.play());
      await page.waitForFunction(() => {
        const v = document.querySelector('video');
        return v.currentTime > 0.3 && v.getVideoPlaybackQuality().totalVideoFrames > 0;
      });
      const after = await video.evaluate((v) => ({
        width: v.videoWidth,
        height: v.videoHeight,
        frames: v.getVideoPlaybackQuality().totalVideoFrames,
        error: v.error?.code ?? null,
      }));
      assert.equal(after.error, null);
      assert.equal(posts.length, 0);
      assert.deepEqual(errors, []);
      if (!file.includes('hevc')) assert.equal(engines.length, 0);
      else {
        assert.ok(after.width <= 640);
        assert.ok(after.height <= 640);
        assert.ok((await page.getByText(/(30|33) giây/).count()) > 0);
        assert.equal(
          await page
            .getByRole('alert')
            .filter({ hasText: /tối thiểu HD/ })
            .count(),
          0,
        );
      }
      console.log(
        JSON.stringify({
          file,
          ms: Date.now() - start,
          ...after,
          posts: posts.length,
          engineLoads: engines.length,
        }),
      );
      await video.evaluate((v) => v.pause());
    }
    // Cached File retains its preview within the tab, and draft save never sends media.
    await page.getByRole('button', { name: 'Lưu nháp', exact: true }).first().click();
    assert.equal(posts.length, 0);
    // Cancel a conversion by deleting the selection. A late worker must not resurrect it.
    await input.setInputFiles(join(fixtures, 'hevc-audio.mov'));
    await page.getByRole('status').filter({ hasText: 'Đang chuẩn bị video' }).waitFor();
    await page.getByRole('button', { name: 'Xóa video', exact: true }).click();
    await page.waitForTimeout(1000);
    assert.equal(await page.locator('video').count(), 0);
    await page.setViewportSize({ width: 375, height: 812 });
    await input.setInputFiles(join(fixtures, 'phone.mp4'));
    const mobileVideo = page.getByLabel('Xem trước video đã chọn', { exact: true });
    await mobileVideo.waitFor();
    const bounds = await mobileVideo.boundingBox();
    assert.ok(bounds.width <= 375);
    assert.equal(posts.length, 0);
    assert.deepEqual(errors, []);
    console.log('SUCCESS', JSON.stringify({ posts, pageErrors: errors }));
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
