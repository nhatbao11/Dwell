import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const browser = await chromium.launch({ channel: 'chrome', args: ['--no-sandbox'] });
try {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const page = await context.newPage();
  const mediaRequests = [];
  page.on('request', (request) => {
    if (
      request.method() === 'PUT' ||
      /\/api\/auth\/access\/landlord\/(media|listings\/submissions)/.test(request.url())
    )
      mediaRequests.push(request.url());
  });
  await page.addInitScript(() => {
    localStorage.setItem('dwell_cookie_consent', 'essential');
    window.previewWorkers = [];
    window.Worker = class {
      constructor() {
        window.previewWorkers.push(this);
      }
      postMessage() {}
      terminate() {}
    };
  });
  await page.route('**/api/auth/**', async (route) => {
    const path = new URL(route.request().url()).pathname;
    const data = path.endsWith('/session')
      ? {
          id: 'a0000000-0000-4000-8000-000000000001',
          fullName: 'Media Test',
          email: 'media@example.test',
          phone: '0912345678',
          roles: ['LANDLORD'],
        }
      : path.endsWith('/summary')
        ? { remainingCredits: 3 }
        : [];
    await route.fulfill({ json: { success: true, data, meta: { total: 0, counts: {} } } });
  });
  await page.goto(
    `${process.env.WEB_TEST_URL || 'http://localhost:3001'}/landlord/listings/new?step=3`,
  );
  await page.getByLabel('Video tổng quan', { exact: true }).setInputFiles({
    name: 'unsupported.mov',
    mimeType: 'video/quicktime',
    buffer: Buffer.from('unsupported codec fixture'),
  });
  const preview = page.getByRole('button', {
    name: 'Tạo bản xem trước trên thiết bị',
    exact: true,
  });
  await preview.waitFor();
  assert.equal(
    await page.evaluate(() => window.previewWorkers.length),
    0,
    'mobile selection never starts a heavy converter automatically',
  );
  assert.deepEqual(mediaRequests, [], 'selection does not upload or reserve storage');
  await preview.click();
  await page.waitForFunction(() => window.previewWorkers.length === 1);
  assert.deepEqual(mediaRequests, [], 'explicit local preview still sends no media');
  console.log('Mobile video selection: heavy preview requires a gesture, zero uploads.');
} finally {
  await browser.close();
}
