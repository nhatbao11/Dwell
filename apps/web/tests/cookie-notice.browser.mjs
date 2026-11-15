// Requires the Web dev server. Uses isolated browser profiles and fixture sessions.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const base = process.env.WEB_TEST_URL || 'http://localhost:3100';
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome',
  headless: true,
});
async function setup(context) {
  await context.route('**/api/auth/**', (route) =>
    route.fulfill({ status: 401, json: { success: false, error: { code: 'UNAUTHORIZED' } } }),
  );
  await context.route('**/api/track', (route) => route.fulfill({ json: { success: true } }));
  const page = await context.newPage();
  return {
    page,
    notice: page.getByRole('region', { name: 'Thông báo sử dụng Cookie', exact: true }),
  };
}
try {
  const first = await browser.newContext();
  const { page, notice } = await setup(first);
  await page.goto(`${base}/login`);
  await notice.waitFor();
  assert.equal(
    await page.evaluate(() => localStorage.getItem('dwell_cookie_consent')),
    null,
    'seeing a notice does not imply consent',
  );
  await page.reload();
  await page.getByLabel('Mật khẩu', { exact: true }).waitFor();
  assert.equal(
    await notice.count(),
    0,
    'second visit does not ask, including when first notice was not acknowledged',
  );
  await page.goto(`${base}/register`);
  await page.getByLabel('Số điện thoại', { exact: true }).waitFor();
  assert.equal(await notice.count(), 0);
  const state = await first.storageState();
  await first.close();
  const returned = await browser.newContext({ storageState: state });
  const next = await setup(returned);
  await next.page.goto(`${base}/login`);
  await next.page.getByLabel('Mật khẩu', { exact: true }).waitFor();
  assert.equal(await next.notice.count(), 0, 'persisted browser profile does not ask again');
  await returned.close();

  const fresh = await browser.newContext();
  const acknowledged = await setup(fresh);
  await acknowledged.page.goto(`${base}/login`);
  await acknowledged.notice.getByRole('button', { name: 'Đã hiểu', exact: true }).click();
  await acknowledged.notice.waitFor({ state: 'hidden' });
  assert.equal(
    await acknowledged.page.evaluate(() => localStorage.getItem('dwell_cookie_consent')),
    'accepted',
  );
  await acknowledged.page.reload();
  await acknowledged.page.getByLabel('Mật khẩu', { exact: true }).waitFor();
  assert.equal(await acknowledged.notice.count(), 0);
  await fresh.close();

  const blocked = await browser.newContext();
  await blocked.addInitScript(() => {
    Storage.prototype.getItem = () => {
      throw new Error('Storage unavailable');
    };
    Storage.prototype.setItem = () => {
      throw new Error('Storage unavailable');
    };
  });
  const fallback = await setup(blocked);
  await fallback.page.goto(`${base}/login`);
  await fallback.notice.waitFor();
  assert.ok((await blocked.cookies()).some((cookie) => cookie.name === 'dwell_cookie_notice_seen'));
  await fallback.page.reload();
  await fallback.page.getByLabel('Mật khẩu', { exact: true }).waitFor();
  assert.equal(
    await fallback.notice.count(),
    0,
    'cookie fallback remembers the first visit without localStorage',
  );
  await blocked.close();
  console.log(
    'PASS: first visit only, reload/navigation/profile persistence, acknowledgement and storage fallback',
  );
} finally {
  await browser.close();
}
