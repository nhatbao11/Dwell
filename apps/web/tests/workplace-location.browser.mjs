// Requires the Web dev server. Location APIs and GPS use deterministic fixtures.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome',
  headless: true,
});
const page = await browser.newPage({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
});
const errors = [];
const forwards = [];
const searches = [];
const user = { id: 'test', fullName: 'Test', roles: ['TENANT'], email: 'test@example.test' };
const wards = [
  {
    code: '26743',
    name: 'Phường Bến Thành',
    provinceCode: '79',
    latitude: 10.7724,
    longitude: 106.6981,
  },
  { code: '26746', name: 'Phường Sài Gòn', provinceCode: '79', latitude: 10.78, longitude: 106.7 },
];
let reverseWard = wards[0];
page.on('pageerror', (error) => errors.push(error.message));
await page.route('**/api/auth/**', (route) =>
  route.fulfill({
    json: { success: true, data: route.request().url().endsWith('/session') ? user : [] },
  }),
);
await page.route('**/api/administrative-units?**', (route) =>
  route.fulfill({ json: { success: true, data: wards } }),
);
await page.route('**/api/workplace?**', async (route) => {
  const url = new URL(route.request().url());
  if (url.searchParams.get('mode') === 'reverse')
    return route.fulfill({
      json: {
        success: true,
        data: { province: { code: '79', name: 'Thành phố Hồ Chí Minh' }, ward: reverseWard },
      },
    });
  if (url.searchParams.get('mode') === 'address') {
    forwards.push(url);
    if (url.searchParams.get('address').includes('không tìm được'))
      return route.fulfill({
        status: 400,
        json: { success: false, error: { message: 'Chưa tìm được địa chỉ.' } },
      });
    return route.fulfill({
      json: {
        success: true,
        data: { latitude: 10.7724, longitude: 106.6981, precision: 'address' },
      },
    });
  }
  searches.push(url);
  return route.fulfill({ json: { success: true, data: [] } });
});
await page.addInitScript(() =>
  Object.defineProperty(navigator, 'geolocation', {
    value: {
      getCurrentPosition(success) {
        success({ coords: { latitude: 10.775, longitude: 106.695 } });
      },
    },
  }),
);
try {
  await page.goto(`${process.env.TEST_WEB_URL || 'http://localhost:3100'}/account/search`, {
    waitUntil: 'domcontentloaded',
  });
  const dialog = page.getByRole('dialog', { name: 'Chọn vị trí cần tìm quanh' });
  await dialog.waitFor();
  const confirm = dialog.getByRole('button', { name: 'Xác nhận vị trí', exact: true });
  assert.equal(await confirm.isDisabled(), true);
  assert.equal(searches.length, 0);
  const province = dialog.getByRole('combobox', { name: /Tỉnh \/ Thành phố/ });
  await province.click();
  const list = dialog.getByRole('listbox', { name: 'Tỉnh / Thành phố' });
  await list.waitFor();
  const triggerBox = await province.boundingBox();
  const listBox = await list.boundingBox();
  assert.ok(listBox.y >= triggerBox.y + triggerBox.height, 'province menu drops below its trigger');
  await list.getByRole('option', { name: 'Thành phố Hồ Chí Minh', exact: true }).click();
  await dialog.locator('.leaflet-container').waitFor();
  assert.equal(
    await dialog.locator('.dwell-location-picker-pin').count(),
    0,
    'region center is not a selected address',
  );
  assert.equal(await confirm.isDisabled(), true);
  const ward = dialog.getByRole('combobox', { name: /Phường \/ Xã/ });
  await ward.click();
  await dialog.getByRole('option', { name: 'Phường Bến Thành', exact: true }).click();
  const address = dialog.getByLabel('Địa chỉ cụ thể', { exact: true });
  await address.fill('96 Nguyễn Huệ');
  await dialog.locator('.dwell-location-picker-pin').waitFor();
  await page.waitForFunction(
    () =>
      ![...document.querySelectorAll('button')].find((el) => el.textContent === 'Xác nhận vị trí')
        ?.disabled,
  );
  assert.equal(forwards.length, 1);
  assert.equal(forwards[0].searchParams.get('ward'), 'Phường Bến Thành');
  reverseWard = wards[1];
  await dialog.locator('.leaflet-container').click({ position: { x: 160, y: 160 } });
  await page.waitForFunction(
    () => document.querySelector('input[name="workplace-ward"]')?.value === '26746',
  );
  assert.equal(
    await address.inputValue(),
    '96 Nguyễn Huệ',
    'map reverse lookup preserves the typed street address',
  );
  await page.waitForTimeout(900);
  assert.equal(forwards.length, 1, 'reverse sync must not trigger a new forward lookup');
  await dialog.getByRole('button', { name: 'Vị trí hiện tại', exact: true }).click();
  await page.waitForFunction(
    () =>
      document.querySelector('input[name="workplace-ward"]')?.value === '26746' &&
      ![...document.querySelectorAll('button')].find((el) => el.textContent === 'Xác nhận vị trí')
        ?.disabled,
  );
  assert.equal(await address.inputValue(), '96 Nguyễn Huệ');
  await address.fill('địa chỉ không tìm được');
  await dialog.getByText('Chưa tìm được địa chỉ.', { exact: true }).waitFor();
  assert.equal(
    await confirm.isDisabled(),
    true,
    'failed changed address must not confirm a stale point',
  );
  await address.fill('96 Nguyễn Huệ');
  await dialog.locator('.dwell-location-picker-pin').waitFor();
  const resultsResponse = page.waitForResponse(
    (response) =>
      response.url().includes('/api/workplace?') &&
      !new URL(response.url()).searchParams.has('mode'),
  );
  await confirm.click();
  await resultsResponse;
  assert.equal(searches.at(-1).searchParams.get('latitude'), '10.7724');
  assert.equal(searches.at(-1).searchParams.get('longitude'), '106.6981');
  assert.deepEqual(errors, []);
  console.log(
    'PASS: inline dropdowns, area viewport, address geocoding, map/GPS reverse sync, preserved input and failed-address handling',
  );
} finally {
  await browser.close();
}
