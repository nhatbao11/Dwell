// Requires the Web dev server. Registration and listing data use fixtures only.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { validDraft } from '../../api/tests/listing-fixture.mjs';
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome',
  headless: true,
});
const base = process.env.WEB_TEST_URL || 'http://localhost:3100';
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  let registration;
  await page.route('**/api/auth/**', (route) => {
    if (route.request().url().endsWith('/register')) {
      registration = route.request().postDataJSON();
      return route.fulfill({ json: { success: true, data: { email: registration.email } } });
    }
    return route.fulfill({
      status: 401,
      json: { success: false, error: { code: 'UNAUTHORIZED' } },
    });
  });
  await page.route('**/api/track', (route) => route.fulfill({ json: { success: true } }));
  await page.addInitScript(() => localStorage.setItem('dwell_cookie_consent', 'essential'));
  await page.goto(`${base}/register`);
  const phone = page.getByLabel('Số điện thoại', { exact: true });
  await phone.pressSequentially('0912345678');
  assert.equal(await phone.inputValue(), '0912 345 678');
  await phone.evaluate((el) => el.setSelectionRange(5, 6));
  await phone.pressSequentially('9');
  assert.equal(await phone.inputValue(), '0912 945 678');
  assert.equal(await phone.evaluate((el) => el.selectionStart), 6);
  await phone.fill('0912345678');
  await phone.evaluate((el) => el.setSelectionRange(4, 4));
  await phone.press('Delete');
  await phone.press('Delete');
  assert.equal(await phone.inputValue(), '0912 456 78', 'Delete can pass a reinserted space');
  await phone.fill('+84912345678');
  assert.equal(await phone.inputValue(), '+84 912 345 678');
  await phone.fill('0912345678');
  await page.getByLabel('Họ và tên', { exact: true }).fill('Người dùng kiểm thử');
  await page.getByLabel('Email', { exact: true }).fill('format@example.test');
  await page.getByLabel('Mật khẩu', { exact: true }).fill('Format test password 123!');
  await page.getByLabel('Nhắc lại mật khẩu', { exact: true }).fill('Format test password 123!');
  await page.locator('#register-consent').check();
  await page.getByRole('button', { name: 'Tạo tài khoản', exact: true }).click();
  await page.waitForURL('**/login?**');
  assert.equal(registration.phone, '0912345678', 'API phone stays normalized');
  await page.close();

  const costsPage = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const owner = 'a0000000-0000-4000-8000-000000000001';
  const listingId = 'b0000000-0000-4000-8000-000000000001';
  const draft = await validDraft();
  draft.fees = draft.fees.map((fee) => ({ ...fee, mode: 'FIXED', amount: '0' }));
  const assets = Array.from({ length: 6 }, (_, i) => ({
    id: `asset-${i}`,
    kind: i === 5 ? 'VIDEO' : 'IMAGE',
    status: 'READY',
    url: '/images/listing-placeholder.svg',
    width: 1280,
    height: 720,
    seconds: i === 5 ? 32 : null,
    size: 100,
    fingerprint: `hash-${i}`,
    name: `file-${i}`,
  }));
  const listing = {
    id: listingId,
    version: 1,
    draft,
    cover: 0,
    state: 'draft',
    moderationStatus: 'draft',
    assets,
    media: assets.map((asset, i) => ({
      slot: i === 5 ? 'video' : `photo-${i}`,
      assetId: asset.id,
    })),
  };
  await costsPage.addInitScript(() => localStorage.setItem('dwell_cookie_consent', 'essential'));
  await costsPage.route('**/api/auth/**', (route) => {
    const path = new URL(route.request().url()).pathname;
    let data = [];
    if (path.endsWith('/session'))
      data = {
        id: owner,
        fullName: 'Chủ nhà thử nghiệm',
        roles: ['LANDLORD'],
        email: 'owner@example.test',
      };
    else if (path.endsWith(`/${listingId}`)) data = listing;
    else if (path.endsWith('/summary')) data = { usedCredits: 0 };
    else if (path.endsWith('/conversations') || path.endsWith('/appointments'))
      data = { items: [] };
    return route.fulfill({ json: { success: true, data, meta: { total: 0, counts: {} } } });
  });
  await costsPage.goto(`${base}/landlord/listings/new?edit=${listingId}&step=4`);
  const rent = costsPage.getByLabel('Tiền thuê mỗi tháng', { exact: true });
  await rent.fill('');
  await rent.pressSequentially('3500000');
  assert.equal(await rent.inputValue(), '3.500.000');
  await rent.evaluate((el) => el.setSelectionRange(1, 1));
  await rent.pressSequentially('2');
  assert.equal(await rent.inputValue(), '32.500.000');
  assert.equal(await rent.evaluate((el) => el.selectionStart), 2);
  await rent.press('Backspace');
  assert.equal(await rent.inputValue(), '3.500.000');
  await rent.fill('123456789');
  assert.equal(await rent.inputValue(), '123.456.789');
  await rent.fill('');
  const ime = await costsPage.context().newCDPSession(costsPage);
  await ime.send('Input.imeSetComposition', {
    text: '3500000',
    selectionStart: 7,
    selectionEnd: 7,
  });
  assert.equal(await rent.inputValue(), '3500000', 'do not disrupt IME preedit');
  await ime.send('Input.insertText', { text: '3500000' });
  assert.equal(await rent.inputValue(), '3.500.000', 'format when IME commits');
  await rent.evaluate((el) => el.setSelectionRange(1, 1));
  await rent.press('Delete');
  await rent.press('Delete');
  assert.equal(await rent.inputValue(), '300.000', 'Delete can pass a reinserted dot');
  await rent.fill('3500000');
  const electricity = costsPage.getByLabel('Số tiền Điện', { exact: true });
  await electricity.fill('');
  await electricity.pressSequentially('3500');
  assert.equal(await electricity.inputValue(), '3.500');
  const deposit = costsPage.getByLabel('Số tiền cọc', { exact: true });
  await deposit.fill('1234567');
  assert.equal(await deposit.inputValue(), '1.234.567');
  await costsPage.getByRole('button', { name: 'Lưu nháp', exact: true }).first().click();
  await costsPage.waitForFunction(
    (owner) =>
      Object.keys(localStorage).some((key) =>
        key.startsWith(`dwell:landlord:draft:${owner}:local:`),
      ),
    owner,
  );
  const saved = await costsPage.evaluate((owner) => {
    const key = Object.keys(localStorage).find((key) =>
      key.startsWith(`dwell:landlord:draft:${owner}:local:`),
    );
    return key ? JSON.parse(localStorage.getItem(key)).draft : null;
  }, owner);
  assert.equal(saved.rent, '3500000');
  assert.equal(saved.deposit, '1234567');
  assert.equal(saved.fees.find((fee) => fee.name === 'Điện').amount, '3500');
  await costsPage.close();
  console.log(
    'PASS: live phone/money grouping, caret edits, paste, IME, normalized registration and raw saved amounts',
  );
} finally {
  await browser.close();
}
