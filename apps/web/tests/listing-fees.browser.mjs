// Requires the Web dev server. All session and listing requests use fixtures.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { validDraft } from '../../api/tests/listing-fixture.mjs';

const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome',
  headless: true,
});
const base = process.env.WEB_TEST_URL || 'http://localhost:3012';
try {
  for (const width of [390, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    page.setDefaultTimeout(15000);
    const errors = [];
    let submittedBody;
    page.on('pageerror', (error) => errors.push(error.message));
    const draft = await validDraft();
    draft.fees = draft.fees.map((fee, index) => ({
      ...fee,
      mode: index === 1 ? 'USAGE' : 'FIXED',
      amount: '',
    }));
    const listingId = 'b0000000-0000-4000-8000-000000000001';
    const assets = Array.from({ length: 5 }, (_, index) => ({
      id: `asset-${index}`,
      kind: 'IMAGE',
      status: 'READY',
      url: '/images/listing-placeholder.svg',
      width: 1280,
      height: 720,
      size: 100,
      fingerprint: `hash-${index}`,
      name: `photo-${index}`,
    }));
    const listing = {
      id: listingId,
      version: 1,
      draft,
      cover: 0,
      state: 'draft',
      moderationStatus: 'draft',
      assets,
      media: assets.map((asset, index) => ({ slot: `photo-${index}`, assetId: asset.id })),
    };
    listing.media.push({ slot: 'extra-0', assetId: assets[0].id });
    await page.addInitScript(() => localStorage.setItem('dwell_cookie_consent', 'essential'));
    await page.route('**/api/auth/**', (route) => {
      const path = new URL(route.request().url()).pathname;
      let data = [];
      if (path.endsWith('/session'))
        data = {
          id: 'fee-test-owner',
          fullName: 'Test',
          roles: ['LANDLORD'],
          email: 'owner@example.test',
        };
      else if (path.endsWith('/submissions')) {
        submittedBody = route.request().postDataJSON();
        data = {
          requestId: submittedBody.requestId,
          listing,
          grants: submittedBody.media.map((ref) => ({ id: ref.assetId, slot: ref.slot })),
        };
      } else if (path.endsWith('/complete'))
        data = { ...listing, state: 'pending', moderationStatus: 'pending' };
      else if (path.endsWith(`/${listingId}`)) data = listing;
      else if (path.endsWith('/summary')) data = { usedCredits: 0 };
      else if (path.endsWith('/conversations') || path.endsWith('/appointments'))
        data = { items: [] };
      return route.fulfill({ json: { success: true, data, meta: { total: 0, counts: {} } } });
    });
    await page.goto(`${base}/landlord/listings/new?edit=${listingId}&step=4`);
    await page.getByLabel('Số tiền Điện', { exact: true }).waitFor();
    await page.getByLabel('Tiền thuê mỗi tháng', { exact: true }).fill('Thương lượng');
    await page.getByLabel('Tiền thuê mỗi tháng', { exact: true }).blur();
    assert.equal(
      await page.getByLabel('Tiền thuê mỗi tháng', { exact: true }).inputValue(),
      'Thương lượng',
    );
    await page.getByRole('button', { name: 'Thêm khoản phí khác', exact: true }).click();
    assert.equal(await page.getByLabel('Tên khoản phí bổ sung', { exact: true }).inputValue(), '');
    await page
      .getByRole('button', { name: 'Tiếp tục: Liên hệ và xem lại', exact: true })
      .filter({ visible: true })
      .click();
    await page.getByRole('heading', { name: 'Xem lại tin đăng', exact: true }).waitFor();
    assert.ok((await page.getByText('Chưa cung cấp', { exact: true }).count()) >= 5);
    assert.equal(await page.getByText('Khoản phí khác', { exact: true }).count(), 0);
    assert.equal(await page.getByText('Miễn phí', { exact: true }).count(), 0);
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      true,
    );
    await page
      .getByRole('button', { name: 'Gửi duyệt bản cập nhật', exact: true })
      .filter({ visible: true })
      .click();
    await page.getByRole('heading', { name: 'Gửi tin thành công', exact: true }).waitFor();
    assert.equal(submittedBody.draft.rent, 'Thương lượng');
    assert.ok(
      submittedBody.media.length > new Set(submittedBody.media.map((ref) => ref.assetId)).size,
    );
    assert.deepEqual(errors, []);
    await page.close();
  }
  console.log(
    'PASS: textual rent, optional fees and repeated photo assets submit on mobile and desktop',
  );
} finally {
  await browser.close();
}
