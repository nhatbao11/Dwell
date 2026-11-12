import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const web = process.env.WEB_TEST_URL || 'http://localhost:3001';
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--no-sandbox'],
});
const uid = 'b0000000-0000-4000-8000-000000000001';
const conversationId = 'c0000000-0000-4000-8000-000000000001';
const secondId = 'c0000000-0000-4000-8000-000000000002';
const date = (i) => new Date(Date.UTC(2026, 0, 1, 0, i)).toISOString();
const message = (i, id = conversationId) => ({
  id: `message-${i}`,
  conversationId: id,
  senderId: uid,
  type: 'TEXT',
  content: `History message ${i}`,
  createdAt: date(i),
});
function conversation(id, active = true) {
  return {
    id,
    listingId: id,
    roomId: id,
    tenantId: uid,
    landlordId: uid,
    status: 'ACTIVE',
    counterpart: { id: 'other', fullName: 'Test Counterpart', roleLabel: 'Bên liên hệ' },
    listing: {
      id,
      title: 'Flow test listing',
      basePriceMonthly: 3000000,
      areaSqm: 25,
      locationLabel: 'Hồ Chí Minh',
      imageUrl: null,
      imageAlt: '',
      isActive: active,
    },
    lastMessage: message(104, id),
    lastMessageAt: date(104),
    unreadCount: 0,
    appointments: [],
  };
}

try {
  for (const { role, width } of ['TENANT', 'LANDLORD'].flatMap((role) =>
    [1440, 375].map((width) => ({ role, width })),
  )) {
    const context = await browser.newContext({ viewport: { width, height: 1000 } });
    const page = await context.newPage();
    const errors = [];
    const cursors = [];
    let failOlder = true;
    page.on('pageerror', (error) => errors.push(error.message));
    await page.route('**/api/auth/session', (route) =>
      route.fulfill({
        json: {
          success: true,
          data: {
            id: uid,
            fullName: 'Flow Tester',
            email: 'flow@example.test',
            phone: '0912345678',
            roles: [role],
          },
        },
      }),
    );
    await page.route('**/api/auth/websocket-ticket', (route) =>
      route.fulfill({ status: 401, json: { success: false } }),
    );
    await page.route('**/api/auth/access/tenant/saved/**', (route) =>
      route.fulfill({
        json: { success: true, data: [], meta: { page: 1, total: 0, totalPages: 0 } },
      }),
    );
    await page.route('**/api/auth/access/landlord/listings**', (route) =>
      route.fulfill({
        json: {
          success: true,
          data: route.request().url().endsWith('/summary')
            ? { totalCredits: 3, usedCredits: 0, remainingCredits: 3 }
            : [],
          meta: { page: 1, limit: 20, total: 0, totalPages: 0 },
        },
      }),
    );
    await page.route('**/api/auth/access/communications/**', async (route) => {
      const url = new URL(route.request().url());
      const cursor = url.searchParams.get('cursor');
      let data = {};
      if (url.pathname.endsWith('/conversations')) {
        data = cursor
          ? { items: [conversation(secondId, false)] }
          : { items: [conversation(conversationId)], nextCursor: 'next-conversation' };
      } else if (url.pathname.endsWith('/messages')) {
        cursors.push(cursor);
        if (cursor && failOlder) {
          failOlder = false;
          await route.fulfill({
            status: 503,
            json: {
              success: false,
              error: { code: 'UNAVAILABLE', message: 'Mất kết nối tạm thời' },
            },
          });
          return;
        }
        data = cursor
          ? { items: Array.from({ length: 5 }, (_, i) => message(4 - i)) }
          : {
              items: Array.from({ length: 50 }, (_, i) => message(104 - i)),
              nextCursor: 'message-55',
            };
      } else if (url.pathname.endsWith('/appointments')) data = { items: [] };
      await route.fulfill({ json: { success: true, data } });
    });
    const base = role === 'TENANT' ? '/account/messages' : '/landlord/messages';
    await page.goto(`${web}${base}?conversation=${conversationId}`, { waitUntil: 'networkidle' });
    await page.getByText('History message 55', { exact: true }).waitFor();
    assert.equal(cursors.includes('message-55'), false, 'older messages load only on demand');
    const timeline = page.getByLabel('Nội dung hội thoại', { exact: true });
    await timeline.evaluate((el) => {
      el.scrollTop = 0;
    });
    await page.getByRole('button', { name: 'Tải tin nhắn cũ hơn' }).click();
    await page.getByRole('button', { name: 'Thử lại', exact: true }).click();
    await page.getByText('History message 0', { exact: true }).waitFor();
    assert.ok(cursors.includes('message-55'));
    assert.equal(await page.getByRole('button', { name: 'Tải tin nhắn cũ hơn' }).count(), 0);
    assert.ok(
      await timeline.evaluate((el) => el.scrollTop > 0),
      'prepending history preserves the visible messages',
    );
    assert.equal(
      await page.getByText('History message 104', { exact: true }).count(),
      1,
      'last-message preview is deduplicated',
    );
    await page.goto(`${web}${base}?conversation=${secondId}`, { waitUntil: 'networkidle' });
    await page.getByText('Đã ẩn', { exact: true }).waitFor();
    assert.equal(
      await page.getByRole('button', { name: /^Hẹn xem(?: phòng)?$/ }).count(),
      0,
      'unavailable listing cannot propose new viewing from chat',
    );
    assert.deepEqual(errors, []);
    console.log(
      `${role} ${width}px: cursor pagination, lazy history, retry, scroll preservation and unavailable listing passed`,
    );
    await context.close();
  }
} finally {
  await browser.close();
}
