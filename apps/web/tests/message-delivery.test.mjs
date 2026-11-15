import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  isMessageSeen,
  conversationDeliveryLabel,
} from '../src/features/account/components/messages/message-delivery.ts';

const sent = '2026-11-15T10:00:00Z';
const before = '2026-11-15T09:59:59Z';
const after = '2026-11-15T10:00:01Z';

test('seen requires a valid acknowledgement at or after the message timestamp', () => {
  for (const value of [undefined, null, '', 'invalid', before])
    assert.equal(isMessageSeen(sent, value), false);
  assert.equal(isMessageSeen(sent, sent), true);
  assert.equal(isMessageSeen(sent, after), true);
  assert.equal(isMessageSeen(undefined, after), false);
  assert.equal(isMessageSeen('invalid', after), false);
});

test('outgoing status changes from sent to seen only when the recipient reads it', () => {
  for (const audience of ['tenant', 'landlord']) {
    const thread = {
      messages: [{ sender: audience === 'tenant' ? 'tenant' : 'owner', createdAt: sent }],
      needsReply: false,
    };
    assert.equal(conversationDeliveryLabel(thread, audience), 'Đã gửi');
    assert.equal(
      conversationDeliveryLabel({ ...thread, counterpartLastReadAt: before }, audience),
      'Đã gửi',
    );
    assert.equal(
      conversationDeliveryLabel({ ...thread, counterpartLastReadAt: after }, audience),
      'Đã xem',
    );
  }
});

test('a new outgoing message is not seen because an older message was read', () => {
  const thread = {
    messages: [{ sender: 'tenant', createdAt: sent }],
    lastMessageFromSelf: true,
    lastMessageAt: after,
    counterpartLastReadAt: sent,
  };
  assert.equal(conversationDeliveryLabel(thread, 'tenant'), 'Đã gửi');
});

test('reading incoming messages is not a receipt from the other participant', () => {
  const thread = {
    messages: [{ sender: 'owner', createdAt: sent }],
    needsReply: true,
    counterpartLastReadAt: after,
  };
  assert.equal(conversationDeliveryLabel(thread, 'tenant'), 'Chờ trả lời');
  assert.equal(conversationDeliveryLabel({ ...thread, needsReply: false }, 'tenant'), 'Đã đọc');
});
