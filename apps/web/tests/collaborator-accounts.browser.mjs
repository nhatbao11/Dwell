import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--no-sandbox'],
});
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(() => localStorage.setItem('dwell_cookie_consent', 'essential'));
  const users = [];
  const requests = [];
  await page.route('**/api/auth/**', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    let data = [];
    if (url.pathname.endsWith('/session'))
      data = {
        id: 'admin-test',
        fullName: 'Admin Test',
        email: 'admin@example.test',
        roles: ['ADMIN'],
      };
    else if (url.pathname.endsWith('/users/collaborators')) {
      assert.equal(request.method(), 'POST');
      const input = request.postDataJSON();
      requests.push(input);
      assert.equal(input.currentPassword, 'Admin test password 2026');
      assert.equal(input.initialRole, undefined);
      data = {
        id: `ctv-${requests.length}`,
        fullName: input.fullName,
        email: input.email,
        phone: input.phone,
        roles: ['COLLABORATOR'],
        disabledAt: null,
        createdAt: new Date().toISOString(),
      };
      users.unshift(data);
    } else if (url.pathname.endsWith('/users')) {
      if (url.searchParams.has('role')) assert.equal(url.searchParams.get('role'), 'COLLABORATOR');
      await route.fulfill({
        json: {
          success: true,
          data: users,
          meta: { total: users.length, page: 1, limit: 10, totalPages: 1 },
        },
      });
      return;
    }
    await route.fulfill({ json: { success: true, data } });
  });
  for (const width of [375, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    for (const path of ['/admin/users', '/admin/collaborators']) {
      await page.goto(`${process.env.WEB_TEST_URL || 'http://localhost:3001'}${path}`);
      const create = page.getByRole('button', { name: 'Tạo tài khoản CTV', exact: true });
      await create.waitFor();
      await create.click();
      const form = page.getByRole('dialog', { name: 'Tạo tài khoản CTV', exact: true });
      await form.waitFor();
      await form.getByRole('button', { name: 'Hủy', exact: true }).click();
      await form.waitFor({ state: 'hidden' });
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        true,
      );
    }
    await page.goto(
      `${process.env.WEB_TEST_URL || 'http://localhost:3001'}/admin/collaborators/directory`,
    );
    await page.getByRole('button', { name: 'Tạo tài khoản CTV', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Tạo tài khoản CTV', exact: true });
    await dialog.getByLabel('Họ và tên', { exact: true }).fill(`CTV Test ${width}`);
    await dialog.getByLabel('Email đăng nhập', { exact: true }).fill(`ctv-${width}@example.test`);
    await dialog.getByLabel('Số điện thoại', { exact: true }).fill('0912345678');
    await dialog
      .getByLabel('Mật khẩu ban đầu cho CTV', { exact: true })
      .fill('CTV initial password 2026');
    await dialog
      .getByLabel('Lý do cấp tài khoản', { exact: true })
      .fill('Cấp tài khoản cho CTV đã tuyển');
    await dialog
      .getByLabel('Mật khẩu hiện tại của Admin', { exact: true })
      .fill('Admin test password 2026');
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      true,
    );
    if (width === 375) {
      await page.context().setOffline(true);
      const offline = page.getByRole('dialog', { name: 'Không có kết nối mạng', exact: true });
      await offline.waitFor();
      await offline.getByRole('button', { name: 'Thử lại', exact: true }).click();
      await offline
        .getByText('Vẫn chưa kết nối được. Bạn thử kiểm tra mạng nhé.', { exact: true })
        .waitFor();
      await page.keyboard.press('Escape');
      assert.equal(await offline.isVisible(), true);
      assert.equal(requests.length, 0);
      await page.screenshot({ path: '/tmp/dwell-offline-375.png' });
      await page.context().setOffline(false);
      await offline.waitFor({ state: 'hidden' });
      assert.equal(
        await dialog.getByLabel('Họ và tên', { exact: true }).inputValue(),
        `CTV Test ${width}`,
      );
      assert.equal(
        await dialog.getByLabel('Mật khẩu ban đầu cho CTV', { exact: true }).inputValue(),
        'CTV initial password 2026',
      );
    }
    await page.screenshot({ path: `/tmp/dwell-create-ctv-${width}.png` });
    await dialog.getByRole('button', { name: 'Tạo và cấp tài khoản', exact: true }).click();
    await dialog.waitFor({ state: 'hidden' });
    await page.getByRole('link', { name: `CTV Test ${width}`, exact: true }).waitFor();
    assert.equal(await page.getByText('Hồ sơ đăng ký', { exact: true }).count(), 0);
  }
  assert.equal(requests.length, 2);
  assert.deepEqual(errors, []);
  console.log({
    adminCreatesCTV: true,
    directoryRefreshes: true,
    noPublicApplication: true,
    offlineScreen: true,
    reconnectPreservesForm: true,
    mobileAndDesktop: true,
  });
} finally {
  await browser.close();
}
