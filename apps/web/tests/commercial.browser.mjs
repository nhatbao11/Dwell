// Run after npm run build --workspace=@dwell/web. All authenticated API calls use local fixtures.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright';

const reserve = createServer();
reserve.listen(0, '127.0.0.1');
await once(reserve, 'listening');
const port = reserve.address().port;
await new Promise((resolve) => reserve.close(resolve));
const web = `http://127.0.0.1:${port}`;
const server = spawn(
  process.execPath,
  [
    '../../node_modules/next/dist/bin/next',
    'start',
    '--hostname',
    '127.0.0.1',
    '--port',
    String(port),
  ],
  { cwd: new URL('..', import.meta.url), stdio: ['ignore', 'pipe', 'pipe'] },
);
let logs = '';
server.stdout.on('data', (c) => (logs += c));
server.stderr.on('data', (c) => (logs += c));
let browser;
try {
  for (let i = 0; i < 100; i++) {
    if (server.exitCode !== null) throw Error(logs);
    try {
      if ((await fetch(web)).ok) break;
    } catch {}
    await delay(100);
  }
  const executablePath =
    process.env.CHROME_PATH || '/home/bao/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome';
  try {
    browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--no-sandbox'] });
  } catch {
    browser = await chromium.launch({ executablePath, headless: true, args: ['--no-sandbox'] });
  }
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const owner = {
    id: '10000000-0000-4000-8000-000000000001',
    fullName: 'Chủ mặt bằng',
    email: 'owner@example.test',
    phone: '0912345678',
    roles: ['LANDLORD'],
    emailVerifiedAt: null,
    phoneVerifiedAt: null,
    createdAt: new Date().toISOString(),
  };
  let draftBody,
    submittedBody,
    prepareCalls = 0,
    completeCalls = 0,
    uploaded = 0;
  const listing = (body, state = 'draft') => ({
    ...body,
    id: '20000000-0000-4000-8000-000000000001',
    version: 1,
    state,
    moderationStatus: state,
    canPublish: false,
    reason: null,
    updatedAt: new Date().toISOString(),
    assets: [],
  });
  await page.route('**/api/auth/**', async (route) => {
    const req = route.request(),
      url = new URL(req.url()),
      path = url.pathname;
    const ok = (data) => route.fulfill({ json: { success: true, data } });
    if (path === '/api/auth/session') return ok(owner);
    if (path.endsWith('/administrative-units'))
      return ok(
        url.searchParams.has('provinceCode')
          ? [
              {
                code: '26734',
                name: 'Phường Bến Thành',
                provinceCode: '79',
                latitude: 10.7736,
                longitude: 106.6916,
              },
            ]
          : [{ code: '79', name: 'Thành phố Hồ Chí Minh', latitude: 10.7736, longitude: 106.6916 }],
      );
    if (path.endsWith('/location'))
      return ok({
        latitude: 10.7736,
        longitude: 106.6916,
        address: '96 Nguyễn Trãi',
        ward: 'Phường Bến Thành',
        district: '',
        province: 'Thành phố Hồ Chí Minh',
        label: '96 Nguyễn Trãi',
        precision: 'address',
      });
    if (path.endsWith('/submissions') && req.method() === 'POST') {
      prepareCalls++;
      submittedBody = req.postDataJSON();
      if (prepareCalls === 1)
        return route.fulfill({
          status: 503,
          json: {
            success: false,
            error: { code: 'UNAVAILABLE', message: 'Tạm thời chưa gửi được, hãy thử lại.' },
          },
        });
      return ok({
        requestId: submittedBody.requestId,
        listing: listing(submittedBody, 'uploading'),
        grants: submittedBody.files.map((file, index) => ({
          slot: file.slot,
          id: `asset-${index}`,
          uploadUrl: `${web}/fixture-upload/${index}`,
          headers: { 'Content-Type': file.mime },
        })),
      });
    }
    if (/\/submissions\/[^/]+\/complete$/.test(path)) {
      completeCalls++;
      return ok(listing(submittedBody, 'processing'));
    }
    if (path.endsWith('/landlord/listings/media') && req.method() === 'POST') {
      return route.fulfill({
        status: 503,
        json: {
          success: false,
          error: { code: 'UNAVAILABLE', message: 'Background media skipped in fixture' },
        },
      });
    }
    if (path.endsWith('/landlord/listings') && req.method() === 'POST') {
      draftBody = req.postDataJSON();
      return ok(listing(draftBody));
    }
    return ok([]);
  });
  await page.route('**/fixture-upload/*', async (route) => {
    uploaded++;
    await route.fulfill({ status: 200, body: '' });
  });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'onLine', { value: true });
    localStorage.setItem('dwell_cookie_consent', 'essential');
  });
  await page.route('https://*.tile.openstreetmap.org/**', (route) => route.abort());
  await page.goto(`${web}/landlord/listings/new?kind=commercial`, { waitUntil: 'networkidle' });
  await page.getByRole('heading', { name: 'Đăng tin cho thuê mặt bằng', exact: true }).waitFor();
  const cookies = page.getByRole('button', { name: 'Đã hiểu', exact: true });
  if (await cookies.isVisible()) await cookies.click();
  assert.equal(await page.getByText('Số người ở tối đa', { exact: true }).count(), 0);
  assert.equal(await page.getByText('Phòng ngủ', { exact: true }).count(), 0);
  for (const width of [375, 768, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      true,
      `fits ${width}px`,
    );
    await page.screenshot({ path: `/tmp/dwell-commercial-${width}.png`, fullPage: true });
  }
  await page.getByRole('button', { name: 'Gửi duyệt', exact: true }).click();
  await page.getByText('Thêm ít nhất 3 ảnh thực tế khác nhau.', { exact: true }).waitFor();
  assert.equal(prepareCalls, 0);
  await page
    .getByLabel('Tiêu đề', { exact: false })
    .fill('Mặt bằng mặt tiền rộng rãi tại Bến Thành');
  await page.getByLabel('Diện tích sử dụng (m²)', { exact: false }).fill('80');
  await page
    .getByLabel('Mô tả', { exact: false })
    .fill('Mặt bằng mặt tiền rộng thoáng, có lối đi riêng và thuận tiện mở cửa hàng kinh doanh.');
  const rentInput = page.getByLabel('Giá thuê mỗi tháng (đ)', { exact: false });
  await rentInput.fill('15000000');
  assert.equal(await rentInput.inputValue(), '15.000.000');
  await page.getByRole('combobox', { name: /Phường\/Xã\/Đặc khu/ }).click();
  await page.getByRole('option', { name: /Phường Bến Thành/ }).click();
  await page.getByLabel('Địa chỉ chi tiết', { exact: false }).fill('96 Nguyễn Trãi');
  const confirm = page.getByRole('button', {
    name: 'Tôi xác nhận ghim đúng vị trí mặt bằng',
    exact: true,
  });
  await confirm.waitFor();
  for (let i = 0; i < 30 && !(await confirm.isEnabled()); i++) await delay(100);
  await confirm.click();
  await page.getByText(/Đã xác nhận vị trí:/).waitFor();
  await page
    .getByLabel('Thêm ảnh mặt bằng', { exact: true })
    .setInputFiles([
      new URL('../public/images/student-room.jpg', import.meta.url).pathname,
      new URL('../public/images/boarding-balcony.jpg', import.meta.url).pathname,
      new URL('../public/images/metro-studio.jpg', import.meta.url).pathname,
    ]);
  await page.getByLabel('Tôi xác nhận thông tin mặt bằng và giá thuê là chính xác.').check();
  await page
    .getByLabel('Tôi có quyền sử dụng các hình ảnh/video và đồng ý gửi để kiểm duyệt.')
    .check();
  await page.getByRole('button', { name: 'Lưu nháp', exact: true }).click();
  await page
    .getByText(/Đã lưu bản nháp/)
    .first()
    .waitFor();
  assert.equal(draftBody.draft.type, 'Mặt bằng');
  await page.getByRole('button', { name: 'Gửi duyệt', exact: true }).click();
  await page.getByRole('alert').filter({ hasText: 'Có lỗi. Vui lòng thử lại.' }).waitFor();
  const requestId = submittedBody.requestId;
  await page.getByRole('button', { name: 'Gửi duyệt', exact: true }).click();
  await page.getByRole('heading', { name: 'Gửi tin thành công', exact: true }).waitFor();
  assert.equal(submittedBody.requestId, requestId, 'retry retains idempotency key');
  assert.equal(submittedBody.files.length, 3);
  assert.equal(
    submittedBody.files.some((file) => file.slot === 'video'),
    false,
  );
  assert.equal(completeCalls, 1);
  assert.equal(uploaded, 3);
  assert.deepEqual(errors, []);
  console.log(
    'Commercial browser passed: responsive form, validation, save draft, three photos, optional video, submission retry.',
  );
} catch (error) {
  console.error(logs.slice(-2000));
  throw error;
} finally {
  await browser?.close();
  server.kill('SIGTERM');
}
