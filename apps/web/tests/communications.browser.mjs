import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { setTimeout as delay } from 'node:timers/promises';
import { Server } from 'socket.io';

const http = createServer();
const realtime = new Server(http, { transports: ['websocket'], cors: { origin: true } });
const namespace = realtime.of('/communications');
const blocked = new Set();
namespace.use((socket, next) =>
  blocked.has(socket.handshake.auth.token) ? next(new Error('temporary outage')) : next(),
);
namespace.on('connection', async (socket) => {
  await socket.join(socket.handshake.auth.token);
  socket.emit('communications.ready');
});
http.listen(0, '127.0.0.1');
await once(http, 'listening');
const websocketOrigin = `http://127.0.0.1:${http.address().port}`;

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
    let failSend = true;
    const sentIds = [];
    const savedByClientId = new Map();
    const liveMessages = [];
    const room = `${role}-${width}`;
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
      route.fulfill({
        json: {
          success: true,
          data: { ticket: room, expiresIn: 30, webSocketUrl: websocketOrigin },
        },
      }),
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
      if (url.pathname.endsWith('/messages') && route.request().method() === 'POST') {
        const input = route.request().postDataJSON();
        sentIds.push(input.clientMessageId);
        let saved = savedByClientId.get(input.clientMessageId);
        if (!saved) {
          saved = {
            ...message(110 + savedByClientId.size),
            content: input.content,
            clientMessageId: input.clientMessageId,
          };
          savedByClientId.set(input.clientMessageId, saved);
          liveMessages.push(saved);
          namespace.to(room).emit('message.created', saved);
        }
        if (failSend) {
          failSend = false;
          await route.fulfill({
            status: 503,
            json: {
              success: false,
              error: { code: 'UNAVAILABLE', message: 'Mất xác nhận gửi tin' },
            },
          });
        } else {
          await delay(500);
          await route.fulfill({ json: { success: true, data: saved } });
        }
        return;
      }
      if (url.pathname.endsWith('/conversations')) {
        data = cursor
          ? { items: [conversation(secondId, false)] }
          : {
              items: [
                {
                  ...conversation(conversationId),
                  ...(liveMessages.length ? { lastMessage: liveMessages.at(-1) } : {}),
                },
              ],
              nextCursor: 'next-conversation',
            };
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
              items: [...liveMessages]
                .reverse()
                .concat(Array.from({ length: 50 }, (_, i) => message(104 - i)))
                .slice(0, 50),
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
    await page.evaluate(() => {
      window.__chatNoReload = 'preserved';
    });
    await timeline.evaluate((el) => {
      el.scrollTop = 0;
      el.dispatchEvent(new Event('scroll', { bubbles: true }));
    });
    const before = await timeline.evaluate((el) => el.scrollTop);
    for (let i = 0; i < 60 && !(await namespace.in(room).fetchSockets()).length; i++)
      await delay(100);
    assert.ok(
      (await namespace.in(room).fetchSockets()).length,
      'live socket connected to advertised API origin',
    );
    const incoming = {
      ...message(105),
      senderId: 'other',
      content: 'Tin đến trực tiếp không tải lại',
    };
    liveMessages.push(incoming);
    namespace.to(room).emit('message.created', incoming);
    namespace.to(room).emit('message.created', incoming);
    await timeline.getByText(incoming.content, { exact: true }).waitFor();
    assert.equal(
      await timeline.getByText(incoming.content, { exact: true }).count(),
      1,
      'duplicate events do not duplicate a bubble',
    );
    assert.ok(
      Math.abs((await timeline.evaluate((el) => el.scrollTop)) - before) < 2,
      'incoming message preserves reading position',
    );
    await page.getByRole('button', { name: /Xuống tin nhắn mới nhất/ }).click();
    await page.waitForFunction(() => {
      const el = document.querySelector('[aria-label="Nội dung hội thoại"]');
      return el.scrollHeight - el.scrollTop - el.clientHeight < 96;
    });

    blocked.add(room);
    namespace.in(room).disconnectSockets(true);
    for (const i of [106, 107])
      liveMessages.push({ ...message(i), senderId: 'other', content: `Tin bị lỡ ${i}` });
    await timeline.getByText('Tin bị lỡ 106', { exact: true }).waitFor({ timeout: 12000 });
    await timeline.getByText('Tin bị lỡ 107', { exact: true }).waitFor();
    assert.equal(await page.evaluate(() => window.__chatNoReload), 'preserved');
    blocked.delete(room);
    for (let i = 0; i < 100 && !(await namespace.in(room).fetchSockets()).length; i++)
      await delay(100);
    assert.ok(
      (await namespace.in(room).fetchSockets()).length,
      'forced server disconnect reconnects without a reload',
    );

    const draft = page.getByRole('textbox', { name: 'Nội dung tin nhắn' });
    await draft.fill('Gửi lại an toàn');
    await page.getByRole('button', { name: 'Gửi tin nhắn', exact: true }).click();
    await page.getByText('Mất xác nhận gửi tin', { exact: true }).waitFor();
    await page.getByRole('button', { name: 'Gửi tin nhắn', exact: true }).click();
    await page.getByRole('button', { name: 'Đang gửi tin nhắn', exact: true }).waitFor();
    await draft.fill('Nội dung tiếp theo đang soạn');
    await page.getByRole('button', { name: 'Gửi tin nhắn', exact: true }).waitFor();
    assert.equal(
      sentIds[0],
      sentIds[1],
      'retry reuses clientMessageId after a lost acknowledgement',
    );
    assert.equal(await timeline.getByText('Gửi lại an toàn', { exact: true }).count(), 1);
    assert.equal(
      await draft.inputValue(),
      'Nội dung tiếp theo đang soạn',
      'a completed send does not erase newly typed content',
    );
    assert.equal(await page.evaluate(() => window.__chatNoReload), 'preserved');
    await page.goto(`${web}${base}?conversation=${secondId}`, { waitUntil: 'networkidle' });
    await page.getByText('Đã ẩn', { exact: true }).waitFor();
    assert.equal(
      await page.getByRole('button', { name: /^Hẹn xem(?: phòng)?$/ }).count(),
      0,
      'unavailable listing cannot propose new viewing from chat',
    );
    assert.deepEqual(errors, []);
    console.log(
      `${role} ${width}px: live delivery, deduplication, missed-message recovery, reconnect, idempotent retry, draft/scroll preservation and pagination passed`,
    );
    await context.close();
  }
} finally {
  await browser.close();
  await new Promise((resolve) => realtime.close(resolve));
}
