import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { readFile, mkdtemp, rm } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const catalog = JSON.parse(
  await readFile(
    new URL(
      '../../api/src/modules/listings/assets/vietnam-administrative-units.json',
      import.meta.url,
    ),
    'utf8',
  ),
);
const fixtureDirectory = await mkdtemp(join(tmpdir(), 'dwell-wizard-'));
const videoFixture = join(fixtureDirectory, 'room.mp4');
execFileSync(
  'ffmpeg',
  [
    '-hide_banner',
    '-loglevel',
    'error',
    '-f',
    'lavfi',
    '-i',
    'color=c=beige:s=1280x720:r=1',
    '-t',
    '32',
    '-c:v',
    'libx264',
    '-preset',
    'ultrafast',
    '-pix_fmt',
    'yuv420p',
    '-y',
    videoFixture,
  ],
  { stdio: 'pipe' },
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
  const mediaAssets = new Map();
  let failing = false,
    delayed = false;
  const owner = 'a0000000-0000-4000-8000-000000000001';
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('request', (r) => {
    if (
      r.method() === 'POST' &&
      new URL(r.url()).pathname.startsWith('/api/auth/') &&
      !new URL(r.url()).pathname.includes('/landlord/media')
    )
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
    else if (url.pathname.endsWith('/media') && route.request().method() === 'POST') {
      const body = route.request().postDataJSON();
      const id = `f0000000-0000-4000-8000-${String(mediaAssets.size + 1).padStart(12, '0')}`;
      mediaAssets.set(id, {
        ...body,
        id,
        kind: body.mime.startsWith('video/') ? 'VIDEO' : 'IMAGE',
        status: 'READY',
        url: '/images/listing-placeholder.svg',
        width: 1280,
        height: 720,
        seconds: 32,
      });
      data = {
        id,
        uploadUrl: `https://uploads.example.test/${id}`,
        headers: {},
        expiresAt: new Date(Date.now() + 3600000).toISOString(),
      };
    } else if (url.pathname.includes('/media/') && url.pathname.endsWith('/complete'))
      data = { accepted: true };
    else if (url.pathname.endsWith('/media'))
      data = (url.searchParams.get('ids') || '')
        .split(',')
        .map((id) => mediaAssets.get(id))
        .filter(Boolean);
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
        latitude: reverse || q.get('mode') === 'verify' ? Number(q.get('latitude')) : 10.7735,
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
  await page.route('https://uploads.example.test/**', (route) =>
    route.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*' }, body: '' }),
  );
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
  const nav = () => page.getByRole('navigation', { name: 'Các bước đăng tin' }).getByRole('button');
  const checkControlSizes = async () => {
    const sidebar = page.locator('main + aside');
    if (page.viewportSize().width < 640)
      assert.equal(
        await sidebar.isVisible(),
        false,
        'right sidebar is hidden on phones for every step',
      );
    if (page.viewportSize().width >= 1280)
      assert.equal(await sidebar.isVisible(), true, 'desktop retains the right sidebar');
    if (page.viewportSize().width >= 1024) return;
    const small = await page
      .locator('main input, main textarea')
      .evaluateAll((controls) =>
        controls
          .filter(
            (control) =>
              control.getClientRects().length &&
              !['checkbox', 'radio', 'file', 'hidden'].includes(control.type) &&
              parseFloat(getComputedStyle(control).fontSize) < 16,
          )
          .map((control) => control.id || control.name || control.tagName),
      );
    assert.deepEqual(small, [], 'editable mobile text controls avoid focus zoom');
  };
  const choose = async (control, name) => {
    await control.click();
    await page.getByRole('searchbox').fill(name);
    await page.getByRole('option', { name, exact: true }).click();
  };
  for (const name of ['Phòng trọ', 'Studio', 'Căn hộ dịch vụ', 'Villa', 'Biệt thự']) {
    await page.getByRole('radio', { name, exact: true }).waitFor();
  }
  assert.equal(await page.getByRole('radio', { name: 'Căn hộ', exact: true }).count(), 0);
  await page.getByRole('radio', { name: 'Studio', exact: true }).check();
  await page.getByRole('radio', { name: 'Chủ nhà', exact: true }).check();
  for (const width of [320, 375, 390, 414]) {
    await page.setViewportSize({ width, height: 812 });
    await page.getByRole('combobox', { name: /Phường\/Xã\/Đặc khu/ }).click();
    const popup = page.getByRole('listbox').locator('..');
    await page.getByRole('button', { name: 'Đóng danh sách', exact: true }).waitFor();
    // Let the sheet finish its slide before checking its viewport position.
    await page.waitForTimeout(350);
    const bounds = await popup.boundingBox();
    assert.ok(Math.abs(bounds.x) <= 1, `ward sheet starts at viewport edge at ${width}px`);
    assert.ok(Math.abs(bounds.width - width) <= 1, `ward sheet fits ${width}px`);
    assert.ok(bounds.y >= 0 && bounds.y + bounds.height <= 813, 'sheet stays inside viewport');
    await page.getByRole('searchbox').fill('Bến Thành');
    await page.getByRole('option', { name: 'Phường Bến Thành', exact: true }).waitFor();
    await page.screenshot({ path: `/tmp/dwell-step-one-ward-${width}.png` });
    await page.getByRole('button', { name: 'Đóng danh sách', exact: true }).click();
    assert.ok(
      (await page.getByRole('region', { name: 'Chọn vị trí căn trọ trên bản đồ' }).boundingBox())
        .height >= 280,
    );
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      true,
    );
  }
  await page.setViewportSize({ width: 1440, height: 1000 });
  await choose(page.getByRole('combobox', { name: /Phường\/Xã\/Đặc khu/ }), 'Phường Bến Thành');
  await page.getByLabel('Địa chỉ chi tiết', { exact: true }).fill('96 Nguyễn Trãi');
  await page
    .getByRole('button', { name: 'Tôi xác nhận ghim đúng vị trí bất động sản', exact: true })
    .click();
  const confirmed = await page.getByText(/Đã xác nhận vị trí:/).innerText();
  const geoCount = lookups.length;
  await page.setViewportSize({ width: 375, height: 1000 });
  await page
    .getByRole('button', { name: 'Tôi xác nhận ghim đúng vị trí bất động sản', exact: true })
    .scrollIntoViewIfNeeded();
  await page.screenshot({ path: '/tmp/dwell-step-one-mobile.png', fullPage: true });
  await page.getByLabel('Địa chỉ chi tiết', { exact: true }).focus();
  await checkControlSizes();
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page
    .getByRole('button', { name: 'Tiếp tục: Thông tin căn nhà', exact: true })
    .filter({ visible: true })
    .click();
  assert.equal(
    await page.getByLabel('Tiêu đề tin đăng', { exact: true }).inputValue(),
    'Studio - ',
  );
  await page
    .getByLabel('Tiêu đề tin đăng', { exact: true })
    .fill('Studio - Thoáng sáng, bếp và cửa sổ riêng - Bến Thành');
  await nav().nth(0).click();
  await page.getByRole('radio', { name: 'Phòng trọ', exact: true }).check();
  await nav().nth(1).click();
  assert.equal(
    await page.getByLabel('Tiêu đề tin đăng', { exact: true }).inputValue(),
    'Phòng trọ - Thoáng sáng, bếp và cửa sổ riêng - Bến Thành',
  );
  for (const type of ['Villa', 'Biệt thự']) {
    await nav().nth(0).click();
    await page.getByRole('radio', { name: type, exact: true }).check();
    await nav().nth(1).click();
    assert.equal(
      await page.getByLabel('Tiêu đề tin đăng', { exact: true }).inputValue(),
      `${type} - Thoáng sáng, bếp và cửa sổ riêng - Bến Thành`,
    );
    await page.getByLabel('Số phòng ngủ', { exact: true }).fill('6');
    await page.setViewportSize({ width: 375, height: 812 });
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      true,
    );
    await page.screenshot({
      path: `/tmp/dwell-${type === 'Villa' ? 'villa' : 'biet-thu'}-mobile.png`,
      fullPage: true,
    });
    await page.setViewportSize({ width: 1440, height: 1000 });
  }
  await nav().nth(0).click();
  await page.getByRole('radio', { name: 'Studio', exact: true }).check();
  await nav().nth(1).click();
  await page.getByLabel('Diện tích sử dụng', { exact: true }).fill('28');
  await page
    .getByLabel('Mô tả căn nhà', { exact: true })
    .fill(
      'Studio thoáng sáng có bếp riêng và cửa sổ lớn, khu nhà yên tĩnh, có chỗ để xe và gần trường học.',
    );
  await page.setViewportSize({ width: 375, height: 1000 });
  const equipment = page.getByRole('group', { name: 'Trang thiết bị hiện có', exact: true });
  assert.equal(
    await page.getByRole('radio', { name: 'Nội thất cơ bản', exact: true }).isChecked(),
    true,
    'basic furnishing is selected on first entry',
  );
  assert.equal(
    await equipment.locator('input:checked').count(),
    3,
    'basic equipment is selected before clicking or reloading',
  );
  for (const name of ['Máy lạnh', 'Tủ lạnh', 'Bếp nấu'])
    assert.equal(await equipment.getByRole('checkbox', { name, exact: true }).isChecked(), true);
  await page.getByRole('radio', { name: 'Nội thất cơ bản', exact: true }).click();
  for (const name of ['Máy lạnh', 'Tủ lạnh', 'Bếp nấu'])
    assert.equal(await equipment.getByRole('checkbox', { name, exact: true }).isChecked(), true);
  assert.equal(await equipment.locator('input:checked').count(), 3);
  await page.getByRole('radio', { name: 'Đầy đủ nội thất', exact: true }).click();
  assert.equal(await equipment.locator('input:checked').count(), 12);
  assert.equal(
    await equipment.getByRole('checkbox', { name: 'Khác', exact: true }).isChecked(),
    false,
  );
  await equipment.getByRole('checkbox', { name: 'Sofa', exact: true }).uncheck();
  assert.equal(
    await equipment.locator('input:checked').count(),
    11,
    'preset remains manually editable',
  );
  await page.getByRole('radio', { name: 'Đầy đủ nội thất', exact: true }).click();
  assert.equal(
    await equipment.locator('input:checked').count(),
    12,
    'reselecting reapplies preset',
  );
  await equipment.getByRole('checkbox', { name: 'Khác', exact: true }).check();
  await page.getByRole('textbox', { name: 'Thiết bị khác', exact: true }).fill('Kệ bếp');
  await page.getByRole('radio', { name: 'Không nội thất', exact: true }).click();
  assert.equal(await equipment.locator('input:checked').count(), 0);
  assert.equal(await page.getByRole('textbox', { name: 'Thiết bị khác', exact: true }).count(), 0);
  await page.getByRole('radio', { name: 'Nội thất cơ bản', exact: true }).click();
  assert.equal(await equipment.locator('input:checked').count(), 3);
  assert.equal(await nav().count(), 5, 'wizard has five steps ending with review');
  assert.equal(await page.getByRole('group', { name: 'Khách đến thăm', exact: true }).count(), 0);
  await page.getByRole('radio', { name: 'Có quy định giờ giấc', exact: true }).check();
  await page.getByLabel('Giờ đóng cửa', { exact: true }).fill('23:00');
  await page.getByLabel('Giờ mở cửa', { exact: true }).fill('05:00');
  await page.getByLabel('Ghi chú giờ giấc', { exact: true }).fill('Thông báo trước nếu về muộn.');
  await page.getByLabel('Ghi chú thú cưng', { exact: true }).fill('Mèo, tối đa 1 con.');
  await page.getByLabel('Số người ở tối đa', { exact: true }).fill('2');
  await page
    .getByRole('group', { name: 'Tiếng ồn', exact: true })
    .getByRole('radio', { name: 'Có khung giờ hạn chế tiếng ồn', exact: true })
    .check();
  await page.getByLabel('Bắt đầu giờ yên tĩnh', { exact: true }).fill('22:00');
  await page.getByLabel('Kết thúc giờ yên tĩnh', { exact: true }).fill('06:00');
  await page.getByLabel('Thời hạn hợp đồng', { exact: true }).selectOption('3');
  await page
    .getByRole('button', { name: 'Tiếp tục: Hình ảnh căn nhà', exact: true })
    .filter({ visible: true })
    .click();
  await page
    .getByText('Hợp đồng không ngắn hơn thời hạn thuê tối thiểu.', { exact: true })
    .last()
    .waitFor();
  await page.getByLabel('Thời hạn hợp đồng', { exact: true }).selectOption('12');
  for (const width of [375, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    await checkControlSizes();
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      true,
      `merged step 2 fits ${width}px`,
    );
    await page.screenshot({ path: `/tmp/dwell-step-two-merged-${width}.png`, fullPage: true });
  }
  await page.getByLabel('Tiêu đề tin đăng', { exact: true }).focus();
  await checkControlSizes();
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page
    .getByRole('button', { name: 'Tiếp tục: Hình ảnh căn nhà', exact: true })
    .filter({ visible: true })
    .click();
  const files = page.locator('input[type="file"][aria-label^="Ảnh "]');
  const names = [
    'Toàn cảnh căn nhà',
    'Góc đối diện',
    'Nhà vệ sinh',
    'Khu vực bếp hoặc tiện ích',
    'Lối vào hoặc khu vực chung',
  ];
  const image = async (index) => ({
    name: `room-${index}.png`,
    mimeType: 'image/png',
    buffer: Buffer.from(
      await page.evaluate((index) => {
        const canvas = document.createElement('canvas');
        canvas.width = 1280;
        canvas.height = 720;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = `rgb(${index * 35},80,150)`;
        ctx.fillRect(0, 0, 1280, 720);
        return canvas.toDataURL('image/png').split(',')[1];
      }, index),
      'base64',
    ),
  });
  for (let i = 0; i < 4; i++) {
    await files.nth(i).setInputFiles(await image(i));
    await page.getByRole('img', { name: names[i], exact: true }).waitFor();
  }
  await page
    .getByLabel('Thêm ảnh bổ sung', { exact: true })
    .first()
    .setInputFiles([await image(6), await image(7)]);
  await page.getByRole('img', { name: 'Ảnh bổ sung 2', exact: true }).waitFor();
  await page.getByLabel('Video tổng quan', { exact: true }).setInputFiles(videoFixture);
  await page.getByText(/00:32 · 32 giây/).waitFor();
  await nav().nth(0).click();
  await page.waitForTimeout(1200);
  assert.equal(
    await page.getByText(/Đã xác nhận vị trí:/).innerText(),
    confirmed,
    'returning retains exact confirmed pin',
  );
  assert.equal(lookups.length, geoCount, 'returning does not geocode again');
  assert.equal(
    await nav().nth(1).getAttribute('data-complete'),
    'true',
    'later completed step keeps its checkmark when viewing earlier step',
  );
  assert.equal(
    await page.evaluate(
      () =>
        Object.keys(localStorage).filter((key) => key.startsWith('dwell:landlord:draft')).length,
    ),
    0,
    'internal navigation does not need an explicit save',
  );
  await nav().nth(1).click();
  assert.equal(await page.getByLabel('Diện tích sử dụng', { exact: true }).inputValue(), '28');
  await nav().nth(2).click();
  await page.getByRole('heading', { name: 'Hình ảnh căn nhà', exact: true, level: 1 }).waitFor();
  assert.equal(await files.count(), 5);
  assert.equal(await page.getByRole('img', { name: 'Toàn cảnh căn nhà', exact: true }).count(), 1);
  assert.ok(await page.getByText(/00:32 · 32 giây/).count());
  assert.equal(await page.getByRole('img', { name: 'Ảnh bổ sung 2', exact: true }).count(), 1);
  for (const width of [1440, 1024, 768, 375]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.evaluate(() => window.scrollTo(0, 0));
    await checkControlSizes();
    await page.screenshot({ path: `/tmp/dwell-step-three-${width}.png`, fullPage: true });
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      true,
      `no overflow ${width}`,
    );
  }
  await files.nth(4).setInputFiles(await image(4));
  await page.getByRole('img', { name: names[4], exact: true }).waitFor();
  await page.getByRole('checkbox', { name: /Tôi xác nhận hình ảnh và video/ }).check();
  await page
    .getByRole('button', { name: 'Tiếp tục: Tiền thuê và các khoản phí', exact: true })
    .filter({ visible: true })
    .click();
  await page.getByRole('heading', { name: 'Tiền thuê và các khoản phí', exact: true }).waitFor();
  assert.equal(await page.getByText('Phí khác', { exact: true }).count(), 0);
  for (const [name, unit] of [
    ['Điện', 'đ/kWh'],
    ['Nước', 'đ/m³'],
    ['Gửi xe máy', 'đ/xe/tháng'],
  ]) {
    const selector = page.getByRole('combobox', { name: `Đơn vị ${name}`, exact: true });
    assert.equal(
      await selector.isVisible(),
      true,
      'unit remains visible before an amount is provided',
    );
    assert.equal(await selector.inputValue(), unit, `${name} starts with a meaningful unit`);
  }
  await page
    .getByRole('combobox', { name: 'Đơn vị Nước', exact: true })
    .selectOption('đ/người/tháng');
  await page.getByText('Đơn vị: đồng cho mỗi người mỗi tháng.', { exact: true }).waitFor();
  await page.getByRole('combobox', { name: 'Đơn vị Nước', exact: true }).selectOption('đ/m³');

  await page.getByRole('button', { name: 'Thêm khoản phí khác', exact: true }).click();
  const customName = page.getByRole('textbox', { name: 'Tên khoản phí bổ sung', exact: true });
  await customName.fill('Vệ sinh');
  const customAmount = page.getByRole('textbox', { name: 'Số tiền Vệ sinh', exact: true });
  assert.equal(await customAmount.isEnabled(), true, 'new fee amount is immediately editable');
  await customAmount.fill('0');
  await customAmount.blur();
  assert.equal(await customAmount.inputValue(), 'Miễn phí', 'explicit zero displays as free');
  const freeFeePreview = page
    .locator('aside')
    .last()
    .getByText('Vệ sinh', { exact: true })
    .first()
    .locator('..');
  assert.equal(await freeFeePreview.getByText('Miễn phí', { exact: true }).count(), 1);
  assert.equal(
    await freeFeePreview.locator('[data-mode]').count(),
    0,
    'free fee has no billing mode label',
  );
  await customAmount.fill('12345');
  await customAmount.blur();
  assert.equal(await customAmount.inputValue(), '12.345', 'free amount remains editable');
  await customAmount.fill('75000');
  assert.equal(await customAmount.inputValue(), '75000');
  await customAmount.blur();
  assert.equal(await customAmount.inputValue(), '75.000');
  await page.getByRole('button', { name: 'Thêm khoản phí khác', exact: true }).click();
  await customName.nth(1).fill('Thang máy');
  await page.getByRole('textbox', { name: 'Số tiền Thang máy', exact: true }).fill('50000');
  await page.getByRole('button', { name: 'Xóa khoản phí Vệ sinh', exact: true }).click();
  assert.equal(
    await customName.inputValue(),
    'Thang máy',
    'remaining custom fee stays editable after deletion',
  );
  await page.getByRole('button', { name: 'Xóa khoản phí Thang máy', exact: true }).click();
  const rentInput = page.getByLabel('Tiền thuê mỗi tháng', { exact: true });
  await rentInput.fill('4500000');
  assert.equal(await rentInput.inputValue(), '4.500.000', 'format immediately while typing');
  await rentInput.evaluate((input) => input.setSelectionRange(1, 1));
  await page.keyboard.type('2');
  assert.equal(await rentInput.inputValue(), '42.500.000');
  assert.equal(
    await rentInput.evaluate((input) => input.selectionStart),
    2,
    'editing in the middle keeps the caret in place',
  );
  await rentInput.fill('');
  const ime = await page.context().newCDPSession(page);
  await ime.send('Input.imeSetComposition', {
    text: '4500000',
    selectionStart: 7,
    selectionEnd: 7,
  });
  assert.equal(await rentInput.inputValue(), '4500000', 'IME preedit stays untouched');
  await ime.send('Input.insertText', { text: '4500000' });
  await rentInput.blur();
  assert.equal(
    await rentInput.inputValue(),
    '4.500.000',
    'formatted value remains after leaving input',
  );
  await ime.detach();
  await page
    .getByLabel('Cách tính Phí quản lý', { exact: true })
    .getByRole('button', { name: 'Cố định', exact: true })
    .click();
  await page.getByLabel('Số tiền Phí quản lý', { exact: true }).fill('200000');
  await page
    .getByLabel('Cách tính Điện', { exact: true })
    .getByRole('button', { name: 'Theo sử dụng', exact: true })
    .click();
  await page.getByLabel('Số tiền Điện', { exact: true }).fill('3800');
  await page.getByLabel('Cách tính tiền cọc', { exact: true }).selectOption('1 tháng tiền thuê');
  assert.equal(await page.getByLabel('Số tiền cọc', { exact: true }).inputValue(), '4.500.000');
  await page.getByLabel('Tiền thuê mỗi tháng', { exact: true }).fill('5000000');
  assert.equal(await page.getByLabel('Số tiền cọc', { exact: true }).inputValue(), '5.000.000');
  await page.getByLabel('Cách tính tiền cọc', { exact: true }).selectOption('Số tiền cụ thể');
  await page.getByLabel('Số tiền cọc', { exact: true }).fill('0');
  await page.getByLabel('Số tiền cọc', { exact: true }).blur();
  assert.equal(await page.getByLabel('Số tiền cọc', { exact: true }).inputValue(), 'Miễn phí');
  await page.getByLabel('Cách tính tiền cọc', { exact: true }).selectOption('1 tháng tiền thuê');
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.locator('aside').last().getByText('5.200.000 đ', { exact: true }).waitFor();
  await page.getByRole('button', { name: 'Mở bản xem trước đầy đủ' }).click();
  await page.getByRole('dialog').waitFor();
  await page.getByRole('button', { name: 'Đóng bản xem trước' }).click();
  for (const width of [375, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.evaluate(() => window.scrollTo(0, 0));
    await checkControlSizes();
    await page.screenshot({ path: `/tmp/dwell-step-four-${width}.png`, fullPage: true });
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      true,
      `step 4 fits ${width}px`,
    );
    const unitSizes = await page
      .getByRole('combobox', { name: /^Đơn vị / })
      .evaluateAll((selects) => selects.map((select) => getComputedStyle(select).fontSize));
    assert.ok(
      unitSizes.every((size) => size === (width < 640 ? '11px' : '13px')),
      `consistent compact units at ${width}px: ${unitSizes}`,
    );
    const depositSize = await page
      .getByLabel('Cách tính tiền cọc', { exact: true })
      .evaluate((select) => parseFloat(getComputedStyle(select).fontSize));
    assert.ok(depositSize <= 15, `deposit selector fits surrounding text at ${width}px`);
  }
  await nav().nth(1).click();
  await nav().nth(3).click();
  assert.equal(
    await page.getByLabel('Tiền thuê mỗi tháng', { exact: true }).inputValue(),
    '5.000.000',
  );
  assert.equal(await page.getByLabel('Số tiền Điện', { exact: true }).inputValue(), '3.800');
  await page
    .getByRole('button', { name: 'Tiếp tục: Liên hệ và xem lại', exact: true })
    .filter({ visible: true })
    .click();
  await page.getByRole('heading', { name: 'Xem lại tin đăng', exact: true, level: 1 }).waitFor();
  assert.equal(
    await page.getByText('Khách đến thăm', { exact: true }).count(),
    0,
    'visitor rule is absent from review',
  );
  await page
    .locator('main section')
    .filter({ has: page.getByRole('heading', { name: 'Điều kiện thuê', exact: true }) })
    .getByRole('button', { name: 'Sửa ở bước 2', exact: true })
    .click();
  assert.equal(await page.getByLabel('Giờ mở cửa', { exact: true }).inputValue(), '05:00');
  assert.equal(
    await page.getByLabel('Ghi chú giờ giấc', { exact: true }).inputValue(),
    'Thông báo trước nếu về muộn.',
  );
  assert.equal(await page.getByLabel('Số người ở tối đa', { exact: true }).inputValue(), '2');
  await nav().nth(4).click();
  const reviewMedia = page
    .locator('main section')
    .filter({ has: page.getByRole('heading', { name: 'Hình ảnh', exact: true }) });
  assert.equal(
    await reviewMedia.getByRole('img').count(),
    7,
    'review includes required and supplementary photos',
  );
  assert.equal(await reviewMedia.getByText('Ảnh bìa', { exact: true }).count(), 1);
  assert.equal(
    await page
      .locator('main')
      .innerText()
      .then((text) => text.includes('96 Nguyễn Trãi')),
    true,
    'review displays the published street address',
  );
  await page.getByLabel('Họ tên liên hệ', { exact: true }).fill('Nguyễn Văn An');
  await page.getByLabel('Số điện thoại liên hệ', { exact: true }).fill('123');
  await page.getByRole('checkbox', { name: /Tôi xác nhận thông tin trên/ }).check();
  await page
    .getByRole('button', { name: 'Gửi tin để duyệt', exact: true })
    .filter({ visible: true })
    .click();
  await page.getByText('Nhập số điện thoại Việt Nam hợp lệ.', { exact: true }).last().waitFor();
  await page.getByLabel('Số điện thoại liên hệ', { exact: true }).fill('0912345678');
  await page.getByRole('button', { name: 'Xem trước như người thuê', exact: true }).click();
  const tenantPreview = page.getByRole('dialog', { name: 'Xem trước tin đăng', exact: true });
  await tenantPreview.waitFor();
  assert.equal((await tenantPreview.innerText()).includes('0912345678'), false);
  assert.equal((await tenantPreview.innerText()).includes('96 Nguyễn Trãi'), true);
  await page.getByRole('button', { name: 'Đóng xem trước', exact: true }).click();
  for (const width of [375, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.evaluate(() => window.scrollTo(0, 0));
    await checkControlSizes();
    await page.screenshot({ path: `/tmp/dwell-step-five-${width}.png`, fullPage: true });
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      true,
      `step 5 fits ${width}px`,
    );
  }
  await page.getByRole('button', { name: 'Sửa ở bước 1', exact: true }).click();
  await page.getByText(/Đã xác nhận vị trí:/).waitFor();
  assert.equal(lookups.length, geoCount);
  await nav().nth(4).click();
  assert.equal(
    await page.getByLabel('Họ tên liên hệ', { exact: true }).inputValue(),
    'Nguyễn Văn An',
  );
  assert.equal(
    await page.getByRole('checkbox', { name: /Tôi xác nhận thông tin trên/ }).isChecked(),
    true,
  );
  assert.equal(await nav().count(), 5, 'posting has exactly five steps with no receipt step');
  await nav().nth(2).click();
  await page.getByRole('heading', { name: 'Hình ảnh căn nhà', exact: true, level: 1 }).waitFor();
  assert.equal(await nav().count(), 5, 'navigation keeps five steps when returning to edit media');
  await page.setViewportSize({ width: 375, height: 812 });
  await page
    .getByRole('button', { name: 'Lưu nháp', exact: true })
    .filter({ visible: true })
    .first()
    .click();
  await page
    .locator('section[aria-label="Thông báo"]')
    .getByText('Đã lưu nháp trên thiết bị.', { exact: true })
    .waitFor();
  const saved = await page.evaluate((owner) => {
    const index = JSON.parse(localStorage.getItem(`dwell:landlord:drafts:${owner}:index`));
    return {
      id: index[0].id,
      ...JSON.parse(localStorage.getItem(`dwell:landlord:draft:${owner}:local:${index[0].id}`)),
    };
  }, owner);
  assert.equal(saved.draft.locationConfirmed, true);
  assert.equal(saved.draft.curfewNote, 'Thông báo trước nếu về muộn.');
  assert.deepEqual([...saved.visitedSteps].sort(), [1, 2, 3, 4, 5]);
  await page.goto(
    `${process.env.WEB_TEST_URL || 'http://localhost:3001'}/landlord/listings/new?draft=${saved.id}&step=1`,
  );
  await page.getByText(/Đã xác nhận vị trí:/).waitFor();
  await page.waitForTimeout(1200);
  assert.equal(lookups.length, geoCount, 'restored draft also retains confirmation');
  assert.equal(await nav().nth(1).getAttribute('data-complete'), 'true');
  await page.getByLabel('Địa chỉ chi tiết', { exact: true }).fill('98 Nguyễn Trãi');
  assert.equal(
    await page.getByText(/Đã xác nhận vị trí:/).count(),
    0,
    'actual edits still invalidate confirmation',
  );
  assert.equal(posts.length, 0);
  assert.deepEqual(errors, []);
  console.log({
    unsavedFieldsAndMediaRetained: true,
    confirmedPinRetained: true,
    noRepeatGeocoding: true,
    progressPersistsAcrossNavigationAndSave: true,
    actualAddressEditInvalidates: true,
    responsiveMediaStep: true,
  });
} finally {
  await browser.close();
  await rm(fixtureDirectory, { recursive: true, force: true });
}
