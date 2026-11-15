// Requires the Web dev server. All auth, conversations and realtime messages use local fixtures.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { Server } from 'socket.io';
import { chromium } from 'playwright';

const base = process.env.TEST_WEB_URL || 'http://localhost:3100';
const http = createServer();
const realtime = new Server(http, { cors: { origin: '*' } });
const channel = realtime.of('/communications');
http.listen(0, '127.0.0.1');
await once(http, 'listening');
const socketUrl = `http://127.0.0.1:${http.address().port}`;
const uid = '10000000-0000-4000-8000-000000000001';
const owner = '10000000-0000-4000-8000-000000000002';
const cid = '20000000-0000-4000-8000-000000000001';
const rid = '30000000-0000-4000-8000-000000000001';
const user = {
  id: uid,
  fullName: 'Người thuê thử nghiệm',
  email: 'tenant@example.test',
  phone: '',
  roles: ['TENANT'],
  emailVerifiedAt: null,
  phoneVerifiedAt: null,
};
let session = user;
let tickets = 0;
let messageIndex = 0;
const messages = [];
const conversation = {
  id: cid,
  listingId: rid,
  roomId: rid,
  tenantId: uid,
  landlordId: owner,
  status: 'ACTIVE',
  unreadCount: 0,
  counterpart: { id: owner, fullName: 'Chủ nhà A', roleLabel: 'Chủ nhà' },
  listing: {
    id: rid,
    title: 'Phòng thử nghiệm thông báo',
    basePriceMonthly: 3000000,
    areaSqm: 20,
    locationLabel: 'TP HCM',
    imageUrl: null,
    imageAlt: 'Phòng thử nghiệm',
    isActive: true,
  },
  appointments: [],
  counterpartLastReadAt: null,
};
const secondConversation = {
  ...conversation,
  id: '20000000-0000-4000-8000-000000000002',
  listing: { ...conversation.listing, title: 'Phòng thứ hai' },
};
function message(senderId, content, target = conversation) {
  const item = {
    id: `message-${++messageIndex}`,
    conversationId: target.id,
    senderId,
    type: 'TEXT',
    content,
    createdAt: new Date(Date.now() + messageIndex * 1000).toISOString(),
  };
  messages.push(item);
  target.lastMessage = item;
  if (senderId !== uid) target.unreadCount += 1;
  channel.emit('message.created', item);
  return item;
}
async function until(check, label) {
  for (let n = 0; n < 150; n++) {
    if (await check()) return;
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  assert.fail(label);
}
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome',
  headless: true,
});
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(
    ({ uid, cid }) => localStorage.setItem(`dwell:messages:read-ids:${uid}`, JSON.stringify([cid])),
    { uid, cid },
  );
  await page.route('**/api/auth/**', async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    let data = [];
    if (path.endsWith('/session')) {
      if (!session)
        return route.fulfill({
          status: 401,
          json: { success: false, error: { message: 'Signed out' } },
        });
      data = session;
    } else if (path.endsWith('/websocket-ticket')) {
      tickets++;
      data = { ticket: 'fixture-only-ticket', expiresIn: 60, webSocketUrl: socketUrl };
    } else if (path.endsWith(`/conversations/${cid}/read`)) {
      conversation.unreadCount = 0;
      channel.emit('conversation.read', {
        conversationId: cid,
        userId: uid,
        readAt: new Date().toISOString(),
      });
      data = {};
    } else if (path.endsWith(`/conversations/${cid}/messages`)) {
      data =
        request.method() === 'POST'
          ? message(uid, request.postDataJSON().content)
          : { items: [...messages].reverse() };
    } else if (path.endsWith('/conversations'))
      data = { items: [conversation, secondConversation] };
    else if (path.endsWith('/appointments')) data = { items: [] };
    return route.fulfill({ json: { success: true, data, meta: { total: 0 } } });
  });
  await page.goto(base, { waitUntil: 'networkidle' });
  const consent = page.getByRole('button', { name: 'Đã hiểu', exact: true });
  if (await consent.isVisible()) await consent.click();
  await until(() => channel.sockets.size === 1, 'global socket did not connect');
  const nav = page.getByRole('navigation', { name: 'Điều hướng nhanh dưới cùng' });
  const contact = nav.locator('a[href="/account/messages"]');
  const badge = contact.locator('.bg-error');
  message(owner, 'Tin đầu tiên');
  await until(
    async () => (await badge.textContent().catch(() => '')) === '1',
    'missing badge outside inbox',
  );
  assert.ok(
    (await page.getByRole('region', { name: 'Thông báo' }).count()) ||
      (await page.locator('section[aria-label="Thông báo"]').count()),
  );
  assert.equal(
    await page.evaluate(
      ({ uid, cid }) =>
        JSON.parse(localStorage.getItem(`dwell:messages:read-ids:${uid}`)).includes(cid),
      { uid, cid },
    ),
    false,
  );
  const second = message(owner, 'Tin thứ hai');
  channel.emit('message.created', second);
  await contact.click();
  const list = page.locator('[aria-label="Danh sách hội thoại"]');
  await list.getByText('2 tin nhắn mới', { exact: true }).waitFor();
  await until(() => channel.sockets.size === 1, 'duplicate realtime sockets');
  assert.equal(tickets, 1, 'opening inbox should reuse the global socket');
  await list.getByRole('button').filter({ hasText: 'Phòng thử nghiệm thông báo' }).click();
  const composer = page.getByRole('textbox', { name: 'Nội dung tin nhắn' });
  await composer.fill('Tôi muốn xem phòng');
  await page.getByRole('button', { name: 'Gửi tin nhắn', exact: true }).click();
  const history = page.locator('[aria-label="Nội dung hội thoại"]');
  await history.getByText('· Đã gửi', { exact: true }).waitFor();
  conversation.counterpartLastReadAt = new Date(
    Date.parse(conversation.lastMessage.createdAt) + 1,
  ).toISOString();
  channel.emit('conversation.read', {
    conversationId: cid,
    userId: owner,
    readAt: conversation.counterpartLastReadAt,
  });
  await history.getByText('· Đã xem', { exact: true }).waitFor();
  await composer.fill('Tin mới sau khi đã xem');
  await page.getByRole('button', { name: 'Gửi tin nhắn', exact: true }).click();
  await history.getByText('· Đã gửi', { exact: true }).waitFor();
  await page.getByRole('button', { name: 'Quay lại danh sách hội thoại' }).click();
  await list.getByText('Đã gửi', { exact: true }).waitFor();
  assert.equal(await list.getByText('2 tin nhắn mới', { exact: true }).count(), 0);
  await nav.locator('a[href="/"]').click();
  message(owner, 'Tin mới sau khi đã đọc');
  await until(
    async () => (await badge.textContent().catch(() => '')) === '1',
    'previously read conversation hides a new message',
  );
  for (let index = 0; index < 10; index++) message(owner, `Tin bổ sung ${index}`);
  await until(
    async () => (await badge.textContent().catch(() => '')) === '9+',
    'more than nine unread messages should show 9+',
  );
  message(owner, 'Tin ở phòng khác', secondConversation);
  message(owner, 'Tin thứ hai ở phòng khác', secondConversation);
  conversation.unreadCount = 0;
  channel.emit('conversation.read', {
    conversationId: cid,
    userId: uid,
    readAt: new Date().toISOString(),
  });
  await until(
    async () => (await badge.textContent().catch(() => '')) === '2',
    'reading one conversation should retain other unread messages',
  );
  // Reconciliation also updates desktop navigation without an inbox being open.
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto(`${base}/account`, { waitUntil: 'networkidle' });
  const sidebar = page.locator('#account-navigation a[href="/account/messages"]');
  await until(
    async () => (await sidebar.textContent()).includes('2'),
    'desktop unread badge missing',
  );
  session = null;
  await page.evaluate(() => {
    const channel = new BroadcastChannel('dwell-auth');
    channel.postMessage('changed');
    channel.close();
  });
  // A same-window broadcast needs another channel listener, as in a real second tab.
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await until(() => channel.sockets.size === 0, 'socket remains connected after logout');
  assert.deepEqual(errors, []);
  console.log(
    'Passed: global notifications, repeat messages after read, one shared socket, explicit unread labels, sent/seen receipts, desktop badge and logout cleanup.',
  );
} finally {
  await browser.close();
  await new Promise((resolve) => realtime.close(resolve));
}
