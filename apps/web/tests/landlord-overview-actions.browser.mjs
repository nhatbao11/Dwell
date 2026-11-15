// Requires the Web dev server. No real listings or appointments are written.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { validDraft } from '../../api/tests/listing-fixture.mjs';
const draft = await validDraft();
const owner = 'a0000000-0000-4000-8000-000000000001';
const rows = [
  'approved',
  'published',
  'pending',
  'media_failed',
  'changes_requested',
  'rejected',
].map((moderationStatus, index) => ({
  id: `listing-${index}`,
  version: 1,
  draft: { ...draft, title: `Phòng trọ - Tin kiểm thử ${index} - Bến Thành` },
  state:
    moderationStatus === 'approved'
      ? 'approved'
      : moderationStatus === 'published'
        ? 'published'
        : 'draft',
  moderationStatus,
  reason: index >= 4 ? `Phản hồi admin cho tin ${index}` : null,
  media: [],
  assets: [],
  cover: 0,
  updatedAt: new Date().toISOString(),
}));
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome',
  headless: true,
});
try {
  for (const width of [390, 1440])
    for (const hasFeedback of [true, false]) {
      const page = await browser.newPage({ viewport: { width, height: 900 } });
      const errors = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await page.addInitScript(() => localStorage.setItem('dwell_cookie_consent', 'essential'));
      const listings = hasFeedback ? rows : rows.slice(0, 4);
      await page.route('**/api/auth/**', (route) => {
        const url = new URL(route.request().url());
        let data = [];
        if (url.pathname.endsWith('/session'))
          data = { id: owner, fullName: 'Test', email: 'test@example.test', roles: ['LANDLORD'] };
        else if (url.pathname.endsWith('/summary')) data = { usedCredits: 0 };
        else if (url.pathname.endsWith('/landlord/listings')) data = listings;
        else if (url.pathname.endsWith('/conversations')) data = { items: [], nextCursor: null };
        else if (url.pathname.endsWith('/appointments'))
          data = {
            items: [
              {
                id: 'appointment',
                conversationId: 'conversation',
                listingId: rows[0].id,
                status: 'PENDING',
                proposedById: 'tenant',
                scheduledAt: new Date(Date.now() + 86400000).toISOString(),
              },
            ],
            nextCursor: null,
          };
        return route.fulfill({
          json: {
            success: true,
            data,
            meta: { total: listings.length, counts: { all: listings.length } },
          },
        });
      });
      await page.goto(`${process.env.WEB_TEST_URL || 'http://localhost:3100'}/landlord`);
      await page.getByRole('heading', { name: rows[0].draft.title, exact: true }).first().waitFor();
      const actions = page.locator('#can-xu-ly');
      if (hasFeedback) {
        await actions.getByText('2 việc', { exact: true }).waitFor();
        for (const row of rows.slice(4)) {
          await actions.getByRole('heading', { name: row.draft.title, exact: true }).waitFor();
          await actions.getByText(row.reason, { exact: true }).waitFor();
          assert.equal(
            await actions.locator(`a[href="/landlord/listings/new?edit=${row.id}&step=5"]`).count(),
            1,
          );
        }
        assert.equal(await actions.getByRole('heading', { level: 3 }).count(), 2);
        assert.equal(await actions.getByText('Đã duyệt nội dung', { exact: true }).count(), 0);
        assert.equal(
          await actions.getByRole('link', { name: 'Đăng công khai', exact: true }).count(),
          0,
        );
      } else assert.equal(await actions.count(), 0, 'no actions panel without admin feedback');
      await page
        .locator('#lich-xem-phong')
        .getByText('Chờ bạn xác nhận', { exact: true })
        .waitFor();
      assert.deepEqual(errors, []);
      console.log(
        `PASS ${width}px: ${hasFeedback ? 'only admin feedback with valid edit links' : 'no actions panel'}; appointments stay in their section`,
      );
      await page.close();
    }
} finally {
  await browser.close();
}
