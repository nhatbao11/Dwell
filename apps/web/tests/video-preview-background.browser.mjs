import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--no-sandbox'],
});
try {
  const page = await browser.newPage();
  const calls = [],
    posts = [],
    errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('request', (r) => {
    if (r.method() === 'POST' && new URL(r.url()).pathname.startsWith('/api/auth/'))
      posts.push(r.url());
  });
  await page.addInitScript(() => localStorage.setItem('dwell_cookie_consent', 'essential'));
  await page.route('**/api/auth/**', async (route) => {
    const url = new URL(route.request().url());
    let data;
    if (url.pathname.endsWith('/location')) {
      calls.push(url);
      await route.abort();
      return;
    }
    data = url.pathname.includes('/session')
      ? {
          id: 'a0000000-0000-4000-8000-000000000001',
          fullName: 'Pin Test',
          email: 'pin@example.test',
          phone: '0900000000',
          roles: ['LANDLORD'],
          createdAt: new Date().toISOString(),
        }
      : url.pathname.includes('/summary')
        ? { remainingCredits: 3 }
        : [];
    await route
      .fulfill({
        json: { success: true, data, meta: { page: 1, total: 0, totalPages: 0, counts: {} } },
      })
      .catch(() => {});
  });
  await page.route('https://tile.openstreetmap.org/**', (r) =>
    r.fulfill({
      contentType: 'image/png',
      body: Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aWQAAAABJRU5ErkJggg==',
        'base64',
      ),
    }),
  );

  await page.addInitScript(() => {
    const NativeWorker = window.Worker;
    window.previewWorkers = [];
    window.Worker = class extends NativeWorker {
      constructor(url, options) {
        if (String(url).includes('media-preview-worker.js')) {
          const worker = {
            terminated: false,
            postMessage() {},
            terminate() {
              this.terminated = true;
            },
            onmessage: null,
            onerror: null,
          };
          window.previewWorkers.push(worker);
          return worker;
        }
        super(url, options);
      }
    };
  });
  await page.goto(
    `${process.env.WEB_TEST_URL || 'http://localhost:3001'}/landlord/listings/new?step=3`,
  );
  await page.getByLabel('Video tổng quan', { exact: true }).setInputFiles({
    name: 'hevc.mov',
    mimeType: 'video/quicktime',
    buffer: Buffer.from('unsupported video fixture'),
  });
  await page.waitForFunction(() => window.previewWorkers.length === 1);
  await page
    .getByRole('navigation', { name: 'Các bước đăng tin' })
    .getByRole('button')
    .nth(3)
    .click();
  await page.waitForURL('**step=4');
  const player = page.getByLabel('Xem trước video đã chọn', { exact: true });
  assert.equal(await player.count(), 1, 'video stays mounted when another step is open');
  await player.waitFor({ state: 'hidden' });
  assert.equal(await player.isVisible(), false, 'media UI is hidden outside step 3');
  assert.equal(
    await page.evaluate(() => window.previewWorkers[0].terminated),
    false,
    'conversion keeps running',
  );
  await page.evaluate(() => {
    const worker = window.previewWorkers[0];
    worker.onmessage({ data: { type: 'metadata', seconds: 33, width: 1920, height: 1080 } });
    worker.onmessage({ data: { type: 'complete', bytes: new Uint8Array([1, 2, 3]).buffer } });
  });
  await page
    .getByRole('navigation', { name: 'Các bước đăng tin' })
    .getByRole('button')
    .nth(2)
    .click();
  await page.waitForURL('**step=3');
  await page.getByText(/hevc.mov/).waitFor();
  assert.ok((await page.getByText(/33 giây/).count()) > 0, 'metadata is updated while away');
  assert.equal(
    await page.evaluate(() => window.previewWorkers.length),
    1,
    'returning does not restart conversion',
  );
  assert.equal(
    await page.evaluate(() => window.previewWorkers[0].terminated),
    true,
    'finished worker is released',
  );
  assert.equal(posts.length, 0);
  assert.deepEqual(errors, []);
  console.log({ conversionContinuesAcrossSteps: true, metadataUpdated: true, duplicateWorkers: 0 });
} finally {
  await browser.close();
}
