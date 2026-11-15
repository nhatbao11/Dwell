import type { ContactThread } from '../../types';

export function isMessageSeen(createdAt?: string, counterpartLastReadAt?: string | null): boolean {
  if (!createdAt || !counterpartLastReadAt) return false;
  const sent = Date.parse(createdAt);
  const read = Date.parse(counterpartLastReadAt);
  return Number.isFinite(sent) && Number.isFinite(read) && read >= sent;
}

export function conversationDeliveryLabel(thread: ContactThread, audience: 'tenant' | 'landlord') {
  const last = thread.messages.at(-1);
  const outgoing =
    thread.lastMessageFromSelf ?? last?.sender === (audience === 'tenant' ? 'tenant' : 'owner');
  if (outgoing)
    return isMessageSeen(thread.lastMessageAt || last?.createdAt, thread.counterpartLastReadAt)
      ? 'Đã xem'
      : 'Đã gửi';
  return thread.needsReply ? 'Chờ trả lời' : last ? 'Đã đọc' : 'Chưa có tin nhắn';
}
