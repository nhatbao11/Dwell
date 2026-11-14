import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const browser = await chromium.launch({ channel: 'chrome', args: ['--no-sandbox'] });
const base = process.env.WEB_TEST_URL || 'http://localhost:3001';
const listings = Array.from({ length: 51 }, (_, i) => ({
  id: `b0000000-0000-4000-8000-${String(i + 1).padStart(12, '0')}`,
  title: `Tin đã lưu số ${i + 1}`,
  typeLabel: 'Phòng trọ',
  areaSqm: 25,
  basePriceMonthly: 3000000 + i * 10000,
  depositAmount: null,
  maxTenants: 2,
  minimumLeaseMonths: 6,
  availableFrom: null,
  updatedAt: '2026-11-14T00:00:00Z',
  costNote: 'Chủ nhà khai báo',
  property: {
    propertyType: 'BOARDING_HOUSE',
    province: 'Thành phố Hồ Chí Minh',
    district: '',
    ward: 'Phường Thủ Đức',
  },
  image: { src: '/images/listing-placeholder.svg', alt: 'Phòng trọ', credit: 'Chủ nhà' },
  amenities: [],
  fees: [],
  ...(i === 2
    ? {}
    : {
        location:
          i < 2
            ? { latitude: 10.8, longitude: 106.7 }
            : { latitude: 10.8 + i * 0.001, longitude: 106.7 + i * 0.001 },
      }),
}));
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const errors = [],
    requests = [],
    detailRequests = [];
  let mapFailure = false;
  const contactRequests = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(() => localStorage.setItem('dwell_cookie_consent', 'essential'));
  await page.route('https://*.tile.openstreetmap.org/**', (route) =>
    route.fulfill({
      contentType: 'image/png',
      body: Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l9sAAAAASUVORK5CYII=',
        'base64',
      ),
    }),
  );
  let detailUnavailable = false;
  await page.route('**/api/rentals/*', async (route) => {
    const id = new URL(route.request().url()).pathname.split('/').pop();
    detailRequests.push(id);
    if (detailUnavailable) {
      await route.fulfill({
        status: 404,
        json: { success: false, error: { code: 'NOT_FOUND', message: 'Không còn công khai' } },
      });
      return;
    }
    const listing = listings.find((item) => item.id === id);
    await route.fulfill({
      json: {
        success: true,
        data: {
          ...listing,
          property: {
            ...listing.property,
            addressLine: `${listings.indexOf(listing) + 1} Đường kiểm thử`,
          },
          furnishingDescription: 'Nội thất cơ bản',
        },
      },
    });
  });
  await page.route('**/api/auth/**', async (route) => {
    const url = new URL(route.request().url());
    let data = [],
      meta;
    if (url.pathname.endsWith('/session'))
      data = {
        id: 'a0000000-0000-4000-8000-000000000001',
        fullName: 'Người thuê kiểm thử',
        email: 'tenant@example.test',
        roles: ['TENANT'],
      };
    else if (
      url.pathname.endsWith('/communications/conversations') &&
      route.request().method() === 'POST'
    ) {
      contactRequests.push(route.request().postDataJSON());
      await route.fulfill({
        status: 503,
        json: {
          success: false,
          error: { code: 'TEMPORARY', message: 'Liên hệ tạm thời gián đoạn' },
        },
      });
      return;
    } else if (url.pathname.endsWith('/saved/listings')) {
      const limit = Number(url.searchParams.get('limit')),
        current = Number(url.searchParams.get('page'));
      requests.push({ limit, page: current });
      if (limit === 50 && mapFailure) {
        await route.fulfill({
          status: 503,
          json: { success: false, error: { code: 'TEMPORARY', message: 'Thử lại' } },
        });
        return;
      }
      data = listings
        .slice((current - 1) * limit, current * limit)
        .map((listing) => ({ id: listing.id, savedAt: '2026-11-14T00:00:00Z', listing }));
      meta = {
        page: current,
        limit,
        total: listings.length,
        totalPages: Math.ceil(listings.length / limit),
      };
    }
    await route.fulfill({ json: { success: true, data, ...(meta ? { meta } : {}) } });
  });
  await page.goto(`${base}/saved`);
  await page.getByRole('link', { name: 'Tin đã lưu số 1', exact: true }).first().waitFor();
  assert.equal(await page.locator('.leaflet-container').count(), 0, 'map is lazy loaded');
  assert.equal(await page.getByRole('button', { name: 'Danh sách', exact: true }).count(), 0);
  assert.equal(detailRequests.length, 0);
  assert.equal(
    requests.some((r) => r.limit === 50),
    false,
  );
  await page.getByRole('button', { name: 'Xem trên bản đồ', exact: true }).click();
  await page
    .getByText('49 tin có vị trí trên bản đồ · 50/51 tin đã tải', { exact: true })
    .waitFor();
  await page
    .getByText(
      '1 tin chưa có tọa độ nên chưa thể đánh dấu. Bạn vẫn xem được các tin này trong Danh sách.',
      { exact: true },
    )
    .waitFor();
  assert.equal(
    await page
      .locator('.leaflet-marker-icon')
      .evaluateAll((pins) => pins.reduce((sum, pin) => sum + Number(pin.dataset.listingCount), 0)),
    49,
  );
  await page
    .getByRole('button', { name: /tin trong khu vực này/ })
    .first()
    .click();
  const dialog = page.getByRole('dialog', { name: 'Tin đã lưu trên bản đồ', exact: true });
  await dialog
    .getByText('1 Đường kiểm thử, Phường Thủ Đức, Thành phố Hồ Chí Minh', { exact: true })
    .waitFor();
  assert.deepEqual(
    [...new Set(detailRequests)],
    [listings[0].id],
    'fetch only the selected listing detail',
  );
  await dialog.getByLabel('Chọn tin trong khu vực', { exact: true }).selectOption(listings[1].id);
  await dialog
    .getByText('2 Đường kiểm thử, Phường Thủ Đức, Thành phố Hồ Chí Minh', { exact: true })
    .waitFor();
  assert.equal(
    await dialog.getByRole('link', { name: 'Xem chi tiết', exact: true }).getAttribute('href'),
    `/rooms/${listings[1].id}`,
  );
  assert.equal(await dialog.getByRole('button', { name: 'Liên hệ', exact: true }).count(), 1);
  assert.equal(await dialog.getByText('Tiền cọc', { exact: true }).count(), 0);
  assert.equal(await dialog.getByText('Thuê tối thiểu', { exact: true }).count(), 0);
  await dialog.getByRole('button', { name: 'Liên hệ', exact: true }).click();
  await dialog.getByRole('alert').filter({ hasText: 'Liên hệ tạm thời gián đoạn' }).waitFor();
  assert.deepEqual(contactRequests, [{ listingId: listings[1].id }]);
  const clustersBefore = await page.locator('.leaflet-marker-icon').count();
  await dialog.getByRole('button', { name: 'Phóng to khu vực này', exact: true }).click();
  await page.waitForFunction(
    (before) => document.querySelectorAll('.leaflet-marker-icon').length > before,
    clustersBefore,
  );
  await page.getByRole('button', { name: 'Xem tất cả vị trí', exact: true }).click();
  await page.getByRole('button', { name: 'Tải thêm vị trí đã lưu', exact: true }).click();
  await page
    .getByText('50 tin có vị trí trên bản đồ · 51/51 tin đã tải', { exact: true })
    .waitFor();
  assert.equal(
    await page
      .locator('.leaflet-marker-icon')
      .evaluateAll((pins) => pins.reduce((sum, pin) => sum + Number(pin.dataset.listingCount), 0)),
    50,
  );
  assert.equal(
    await page.getByRole('button', { name: 'Tải thêm vị trí đã lưu', exact: true }).count(),
    0,
  );
  for (const width of [375, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.getByRole('button', { name: 'Xem tất cả vị trí', exact: true }).click();
    const box = await page
      .getByRole('region', { name: 'Bản đồ các tin đã lưu', exact: true })
      .boundingBox();
    assert.ok(box.height >= 260 && box.width >= 280, `usable map at ${width}`);
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      true,
      `no overflow at ${width}`,
    );
    assert.equal(
      await dialog.evaluate((element) => element.scrollWidth <= element.clientWidth),
      true,
      `dialog fits ${width}`,
    );
    await dialog.screenshot({ path: `/tmp/dwell-saved-map-${width}.png` });
  }
  await dialog.getByRole('button', { name: 'Đóng bản đồ', exact: true }).click();
  await dialog.waitFor({ state: 'hidden' });
  await page.getByRole('link', { name: 'Tin đã lưu số 1', exact: true }).first().waitFor();
  assert.equal(await page.locator('.leaflet-container').count(), 0);
  mapFailure = true;
  await page.getByRole('button', { name: 'Xem trên bản đồ', exact: true }).click();
  await page.getByRole('button', { name: 'Thử lại', exact: true }).waitFor();
  mapFailure = false;
  await page.getByRole('button', { name: 'Thử lại', exact: true }).click();
  await page
    .getByText('49 tin có vị trí trên bản đồ · 50/51 tin đã tải', { exact: true })
    .waitFor();
  detailUnavailable = true;
  await page
    .getByRole('button', { name: /tin trong khu vực này/ })
    .first()
    .click();
  await dialog
    .getByText('Tin này không còn công khai hoặc phòng không còn trống.', { exact: true })
    .waitFor();
  assert.equal(
    await dialog
      .getByText('1 Đường kiểm thử, Phường Thủ Đức, Thành phố Hồ Chí Minh', { exact: true })
      .count(),
    0,
  );
  detailUnavailable = false;
  await dialog.getByRole('button', { name: 'Tải lại thông tin', exact: true }).click();
  await dialog
    .getByText('1 Đường kiểm thử, Phường Thủ Đức, Thành phố Hồ Chí Minh', { exact: true })
    .waitFor();
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'hidden' });
  await page.getByRole('link', { name: 'Tin đã lưu số 1', exact: true }).first().waitFor();
  assert.deepEqual(errors, []);
  console.log({
    savedMapDialog: true,
    publicFullAddress: true,
    withdrawnListing: true,
    paginatedMap: true,
    overlappingPins: true,
    missingCoordinates: true,
    retry: true,
    responsive: true,
  });
} finally {
  await browser.close();
}
