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
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const errors = [],
    posts = [],
    lookups = [];
  let failing = false,
    delayed = false;
  const owner = 'a0000000-0000-4000-8000-000000000001';
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('request', (r) => {
    if (r.method() === 'POST' && new URL(r.url()).pathname.includes('/landlord/listings'))
      posts.push(r.url());
  });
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
  // The development cache badge overlaps the sticky save button.
  // Browser errors are still captured by pageerror above.
  await page.addStyleTag({ content: 'nextjs-portal { display: none; }' });
  const province = page.getByRole('combobox', { name: /Tỉnh\/Thành phố/ });
  const ward = page.getByRole('combobox', { name: /Phường\/Xã\/Đặc khu/ });
  const address = page.getByLabel('Địa chỉ chi tiết', { exact: true });
  const confirm = page.getByRole('button', {
    name: 'Tôi xác nhận ghim đúng vị trí căn trọ',
    exact: true,
  });
  const next = page
    .getByRole('button', { name: 'Tiếp tục: Thông tin căn nhà', exact: true })
    .filter({ visible: true });
  await province.waitFor();
  await province.click();
  assert.equal(await page.getByRole('option').count(), 34);
  await page.getByRole('searchbox').fill('da nang');
  assert.equal(await page.getByRole('option').count(), 1);
  await page.getByRole('option', { name: 'Thành phố Đà Nẵng', exact: true }).click();
  assert.match(await province.innerText(), /Đà Nẵng/);
  const choose = async (control, name) => {
    await control.click();
    await page.getByRole('searchbox').fill(name);
    await page.getByRole('option', { name, exact: true }).click();
  };
  await choose(province, 'Thành phố Hồ Chí Minh');
  await ward.click();
  assert.equal(await page.getByRole('option').count(), 168);
  await page.getByRole('searchbox').fill('ben thanh');
  await page.getByRole('searchbox').press('Enter');
  assert.match(await ward.innerText(), /Bến Thành/);
  assert.equal(await page.getByRole('textbox', { name: /Quận/ }).count(), 0);
  assert.equal(await confirm.isDisabled(), true);
  await next.click();
  await page.getByRole('alert').filter({ hasText: 'Nhập địa chỉ chi tiết' }).waitFor();
  await address.fill('96 Nguyễn Trãi');
  await page.waitForFunction(() => document.querySelector('.dwell-location-picker-pin'));
  await confirm.click();
  await page.getByText(/Đã xác nhận vị trí:/).waitFor();
  assert.ok(lookups.some((q) => q.mode === 'forward' && q.ward === 'Phường Bến Thành'));
  assert.ok(lookups.some((q) => q.mode === 'verify'));
  await page.getByRole('button', { name: 'Lưu nháp', exact: true }).first().click();
  const readDraft = () =>
    page.evaluate((owner) => {
      const index = JSON.parse(localStorage.getItem(`dwell:landlord:drafts:${owner}:index`));
      return JSON.parse(localStorage.getItem(`dwell:landlord:draft:${owner}:local:${index[0].id}`))
        .draft;
    }, owner);
  assert.equal((await readDraft()).locationConfirmed, true);
  await address.fill('98 Nguyễn Trãi');
  assert.equal(await page.getByText(/Đã xác nhận vị trí:/).count(), 0);
  assert.equal(await confirm.isDisabled(), true);
  await page
    .getByText('Chỉ tìm thấy tên đường, chưa xác định được số nhà.', { exact: false })
    .waitFor();
  await page.getByRole('button', { name: 'Lưu nháp', exact: true }).first().click();
  const editedDraft = await readDraft();
  assert.equal(editedDraft.latitude, 10.7737, 'editing the address finds a new suggested pin');
  assert.equal(editedDraft.address, '98 Nguyễn Trãi');
  assert.equal(editedDraft.locationConfirmed, false);
  const map = page.getByRole('region', { name: 'Chọn vị trí căn trọ trên bản đồ' });
  await map.click({ position: { x: 200, y: 160 } });
  await page
    .getByText('Đã cập nhật tỉnh/thành và phường/xã theo ghim.', { exact: false })
    .waitFor();
  assert.equal(
    await address.inputValue(),
    '98 Nguyễn Trãi',
    'moving the pin preserves the detailed address',
  );
  const forwardsAfterPick = lookups.filter((q) => q.mode === 'forward').length;
  await page.waitForTimeout(850);
  assert.equal(
    lookups.filter((q) => q.mode === 'forward').length,
    forwardsAfterPick,
    'reverse area updates must not start a forward lookup',
  );
  await page
    .getByRole('combobox', { name: /Phường\/Xã\/Đặc khu/ })
    .filter({ hasText: 'Phường Hoàn Kiếm' })
    .waitFor();
  assert.match(await province.innerText(), /Hà Nội/);
  assert.equal(
    await page.getByText(/Đã xác nhận vị trí:/).count(),
    0,
    'moving map requires confirmation',
  );
  await confirm.click();
  await page.getByText(/Đã xác nhận vị trí:/).waitFor();
  assert.ok(
    lookups.some(
      (q) =>
        q.mode === 'verify' && q.province === 'Thành phố Hà Nội' && q.address === '98 Nguyễn Trãi',
    ),
  );
  await choose(province, 'Thành phố Hồ Chí Minh');
  assert.equal(await page.getByText(/Đã xác nhận vị trí:/).count(), 0);
  assert.match(await ward.innerText(), /Chọn/);
  await choose(ward, 'Phường Bến Thành');
  failing = true;
  await address.fill('Địa chỉ không xác minh được');
  await page
    .getByRole('alert')
    .filter({ hasText: 'Không xác minh được vị trí thử nghiệm.' })
    .waitFor();
  assert.equal(await confirm.isDisabled(), true);
  failing = false;
  delayed = true;
  await address.fill('96 Nguyễn Trãi');
  await page.waitForTimeout(800);
  await choose(province, 'Thành phố Hà Nội');
  await page.waitForTimeout(1500);
  assert.equal(await confirm.isDisabled(), true, 'stale response cannot restore old confirmation');
  assert.match(await province.innerText(), /Hà Nội/);
  assert.match(await ward.innerText(), /Chọn/);
  delayed = false;
  await choose(ward, 'Phường Hoàn Kiếm');
  await address.fill('12 Tràng Tiền');
  await confirm.waitFor({ state: 'visible' });
  await page.waitForFunction(() => document.querySelector('.dwell-location-picker-pin'));
  await confirm.click();
  await page.getByText(/Đã xác nhận vị trí:/).waitFor();
  await page.getByRole('radio', { name: 'Studio', exact: true }).check();
  await page.getByRole('radio', { name: 'Chủ nhà', exact: true }).check();
  for (const width of [1440, 1024, 768, 375]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.screenshot({ path: `/tmp/dwell-location-${width}.png`, fullPage: true });
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      true,
      `no horizontal overflow at ${width}`,
    );
    await province.click();
    assert.ok(await page.getByRole('searchbox').isVisible());
    await page.getByRole('searchbox').press('Escape');
  }
  await next.click();
  await page.getByRole('heading', { name: 'Thông tin căn nhà', exact: true }).waitFor();
  assert.equal(posts.length, 0, 'editing location never writes a server listing');
  assert.deepEqual(errors, []);
  console.log({
    provinces: 34,
    wards: 3321,
    searchableDropdowns: true,
    addressUpdatesPin: true,
    pinPreservesDetailedAddress: true,
    requiredAddressAndConfirmation: true,
    staleResponsesIgnored: true,
    responsive: true,
  });
} finally {
  await browser.close();
}
