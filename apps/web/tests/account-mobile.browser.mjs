import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const browser = await chromium.launch({ channel: 'chrome', args: ['--no-sandbox'] });
const base = process.env.WEB_TEST_URL || 'http://localhost:3001';
try {
  for (const width of [320, 375, 390, 768]) {
    const context = await browser.newContext({ viewport: { width, height: 800 }, hasTouch: true });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    const user = {
      id: 'a0000000-0000-4000-8000-000000000001',
      fullName: 'Kiểm tra tài khoản',
      email: 'mobile@example.test',
      phone: '0912345678',
      roles: ['TENANT'],
    };
    await page.route('**/api/auth/**', async (route) => {
      const path = new URL(route.request().url()).pathname;
      let data = [];
      if (path.endsWith('/session') || path.endsWith('/profile')) data = user;
      if (path.endsWith('/change-password')) data = { changed: true };
      await route.fulfill({ json: { success: true, data } });
    });
    await page.goto(`${base}/account/settings`);
    await page.getByRole('button', { name: 'Chỉnh sửa', exact: true }).click();
    const dialog = page.getByRole('dialog');
    await dialog.waitFor();
    const close = dialog.getByRole('button', { name: 'Đóng', exact: true });
    assert.ok((await close.boundingBox()).width <= 60, 'close button keeps its own width');
    const name = dialog.getByLabel('Họ và tên', { exact: true });
    await name.fill('Tên đã chỉnh sửa');
    assert.ok(parseFloat(await name.evaluate((el) => getComputedStyle(el).fontSize)) >= 16);
    if (width < 640) {
      // Simulate the visual viewport event fired when a software keyboard reduces the view.
      await page.evaluate(() => {
        Object.defineProperty(visualViewport, 'height', { configurable: true, value: 320 });
        visualViewport.dispatchEvent(new Event('resize'));
      });
      await page.waitForFunction(() => {
        const el = document.querySelector('dialog[open]');
        return getComputedStyle(el).maxHeight === '304px';
      });
      assert.ok((await dialog.boundingBox()).height <= 305, 'form scrolls inside visible viewport');
      await page.evaluate(() => {
        delete visualViewport.height;
        visualViewport.dispatchEvent(new Event('resize'));
      });
    }
    await dialog.getByRole('button', { name: 'Lưu thay đổi', exact: true }).click();
    await dialog.waitFor({ state: 'hidden' });
    // Native close after saving must also reset React state, allowing the same editor to reopen.
    await page.getByRole('button', { name: 'Chỉnh sửa', exact: true }).click();
    await dialog.waitFor();
    await dialog.getByRole('button', { name: 'Đóng', exact: true }).click();
    await dialog.waitFor({ state: 'hidden' });
    await page.getByRole('button', { name: 'Đổi mật khẩu', exact: true }).click();
    await dialog.waitFor();
    const show = dialog.getByRole('button', { name: 'Hiện mật khẩu hiện tại', exact: true });
    assert.ok(
      (await show.boundingBox()).width <= 60,
      'password visibility button stays beside input',
    );
    await dialog
      .getByLabel('Mật khẩu hiện tại', { exact: true })
      .fill('Current test password 2026');
    await show.click();
    assert.equal(
      await dialog.getByLabel('Mật khẩu hiện tại', { exact: true }).getAttribute('type'),
      'text',
    );
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      true,
    );
    await page.screenshot({ path: `/tmp/dwell-account-mobile-${width}.png`, fullPage: true });
    assert.deepEqual(errors, []);
    await context.close();
  }
  console.log(
    'Account dialogs: widths, keyboard viewport, native-close/reopen, password visibility passed.',
  );
} finally {
  await browser.close();
}
