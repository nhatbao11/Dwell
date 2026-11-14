import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--no-sandbox'],
});
try {
  const page = await browser.newPage();
  let roles = [];
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(() => localStorage.setItem('dwell_cookie_consent', 'essential'));
  await page.route('**/api/auth/**', async (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith('/session')) {
      await route.fulfill({
        json: {
          success: true,
          data: {
            id: 'offline-test',
            fullName: 'Test Offline',
            email: 'offline@example.test',
            roles,
          },
        },
      });
    } else {
      await route.fulfill({
        json: { success: true, data: [], meta: { total: 0, totalPages: 0, page: 1, limit: 10 } },
      });
    }
  });
  for (const width of [375, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const [path, assignedRoles] of [
      ['/', []],
      ['/login', []],
      ['/account', ['TENANT']],
      ['/landlord', ['LANDLORD']],
      ['/admin/users', ['ADMIN']],
      ['/collaborator', ['COLLABORATOR']],
    ]) {
      roles = assignedRoles;
      await page.goto(`${process.env.WEB_TEST_URL || 'http://localhost:3001'}${path}`);
      // Wait for hydration and the global connection listener before changing the network.
      await page.getByRole('button').first().waitFor();
      await page.evaluate(
        () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
      );
      const location = page.url();
      await page.context().setOffline(true);
      const screen = page.getByRole('dialog', { name: 'Không có kết nối mạng', exact: true });
      await screen.waitFor();
      assert.equal(
        await screen.evaluate((element) => element.matches(':modal')),
        true,
        `${path} blocks interaction while offline`,
      );
      await screen.getByRole('button', { name: 'Thử lại', exact: true }).click();
      await screen
        .getByText('Vẫn chưa kết nối được. Bạn thử kiểm tra mạng nhé.', { exact: true })
        .waitFor();
      assert.equal(
        await screen.evaluate((element) => element.scrollWidth <= element.clientWidth),
        true,
        `${path} fits ${width}px`,
      );
      await page.context().setOffline(false);
      await screen.waitFor({ state: 'hidden' });
      assert.equal(page.url(), location, 'reconnection preserves the current route');
    }
  }
  assert.deepEqual(errors, []);
  console.log({
    public: true,
    auth: true,
    tenant: true,
    landlord: true,
    admin: true,
    collaborator: true,
    mobileAndDesktop: true,
    reconnectWithoutNavigation: true,
  });
} finally {
  await browser.close();
}
