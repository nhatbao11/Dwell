import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const catalog = JSON.parse(
  await readFile(
    new URL(
      '../../api/src/modules/listings/assets/vietnam-administrative-units.json',
      import.meta.url,
    ),
    'utf8',
  ),
);
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--no-sandbox'],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
    isMobile: true,
    hasTouch: true,
  });
  const errors = [],
    posts = [],
    lookups = [];
  let failing = false,
    delayed = false;
  const owner = 'a0000000-0000-4000-8000-000000000001';
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('request', (r) => {
    if (r.method() === 'POST' && new URL(r.url()).pathname.startsWith('/api/auth/'))
      posts.push(r.url());
  });
  await page.addInitScript(() => localStorage.setItem('dwell_cookie_consent', 'essential'));
  await page.route('**/api/auth/**', async (route) => {
    const url = new URL(route.request().url());
    let data = [];
    if (url.pathname.endsWith('/session'))
      data = {
        id: owner,
        fullName: 'Location Test',
        email: 'location@example.test',
        phone: '0912345678',
        roles: ['LANDLORD'],
        createdAt: new Date().toISOString(),
      };
    else if (url.pathname.endsWith('/summary')) data = { remainingCredits: 3 };
    else if (url.pathname.endsWith('/administrative-units'))
      data = url.searchParams.has('provinceCode')
        ? catalog.wards.filter((w) => w.provinceCode === url.searchParams.get('provinceCode'))
        : catalog.provinces;
    else if (url.pathname.endsWith('/location')) {
      const q = url.searchParams;
      lookups.push(Object.fromEntries(q));
      if (delayed) await new Promise((resolve) => setTimeout(resolve, 1200));
      if (failing) {
        await route
          .fulfill({
            status: 503,
            json: {
              success: false,
              error: {
                code: 'SERVICE_UNAVAILABLE',
                message: 'Không xác minh được vị trí thử nghiệm.',
              },
            },
          })
          .catch(() => {});
        return;
      }
      const reverse = q.get('mode') === 'reverse';
      data = {
        province: reverse ? 'Thành phố Hà Nội' : q.get('province'),
        ward: reverse ? 'Phường Hoàn Kiếm' : q.get('ward'),
        district: '',
        address: reverse ? '' : q.get('address'),
        latitude:
          reverse || q.get('mode') === 'verify'
            ? Number(q.get('latitude'))
            : q.get('address')?.startsWith('98')
              ? 10.7737
              : 10.7735,
        longitude: reverse || q.get('mode') === 'verify' ? Number(q.get('longitude')) : 106.6915,
        label: 'Địa chỉ thử nghiệm',
        precision: reverse || q.get('mode') === 'verify' ? 'area' : 'street',
      };
    }
    await route
      .fulfill({
        json: { success: true, data, meta: { page: 1, total: 0, totalPages: 0, counts: {} } },
      })
      .catch(() => {});
  });
  await page.route('https://tile.openstreetmap.org/**', (route) =>
    route.fulfill({
      contentType: 'image/png',
      body: Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aWQAAAABJRU5ErkJggg==',
        'base64',
      ),
    }),
  );
  await page.goto(
    `${process.env.WEB_TEST_URL || 'http://localhost:3001'}/landlord/listings/new?step=1`,
  );
  await page.addStyleTag({ content: 'nextjs-portal {display:none !important}' });
  const map = page.getByRole('region', { name: 'Chọn vị trí căn trọ trên bản đồ' });
  const confirm = page.getByRole('button', {
    name: 'Tôi xác nhận ghim đúng vị trí căn trọ',
    exact: true,
  });
  await page.locator('.leaflet-control-zoom').waitFor();
  for (const width of [320, 375, 390, 430, 768]) {
    await page.setViewportSize({ width, height: 812 });
    await page.getByLabel('Địa chỉ chi tiết', { exact: true }).focus();
    await map.scrollIntoViewIfNeeded();
    for (const [label, control] of [
      ['map', map],
      ['confirm', confirm],
    ]) {
      const box = await control.boundingBox();
      console.log({ width, label, x: box.x, right: box.x + box.width });
      assert.ok(box.x >= 0 && box.x + box.width <= width + 1, `${label} fits ${width}px`);
    }
    const font = await page
      .getByLabel('Địa chỉ chi tiết', { exact: true })
      .evaluate((el) => getComputedStyle(el).fontSize);
    assert.ok(parseFloat(font) >= 16, `address input avoids mobile focus zoom (actual ${font})`);
    await page.screenshot({ path: `/tmp/dwell-map-frame-${width}.png` });
  }
  await page.setViewportSize({ width: 1024, height: 900 });
  await map.click();
  await page
    .getByText('Đã cập nhật tỉnh/thành và phường/xã theo ghim.', { exact: false })
    .waitFor();
  const offset = async () =>
    page.evaluate(() => {
      const host = document.querySelector('.leaflet-container').getBoundingClientRect();
      const pin = document.querySelector('.leaflet-interactive').getBoundingClientRect();
      return {
        x: pin.x + pin.width / 2 - (host.x + host.width / 2),
        y: pin.y + pin.height / 2 - (host.y + host.height / 2),
      };
    });
  console.log('pin before resize', await offset());
  await page.setViewportSize({ width: 375, height: 812 });
  await page.waitForTimeout(350);
  const drift = await offset();
  console.log('pin after resize', drift);
  assert.ok(
    Math.abs(drift.x) <= 3 && Math.abs(drift.y) <= 3,
    'resizing preserves the selected map center',
  );
  assert.deepEqual(errors, []);
  console.log('Mobile map frame, confirm button, focus size and center passed.');
} finally {
  await browser.close();
}
