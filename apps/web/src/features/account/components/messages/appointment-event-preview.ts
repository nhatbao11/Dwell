import type { ConversationMessage } from '@dwell/types';

const ACTION_LABELS: Record<string, string> = {
  CREATED: 'đã gửi đề xuất lịch hẹn mới',
  CONFIRM: 'đã xác nhận lịch hẹn',
  DECLINE: 'đã từ chối đề xuất lịch hẹn',
  CANCEL: 'đã hủy lịch hẹn',
  COMPLETE: 'đã đánh dấu lịch hẹn hoàn thành',
  RESCHEDULE: 'đã đề xuất thời gian hẹn mới',
};

export function appointmentEventPreview(
  message: ConversationMessage | undefined,
  currentUserId: string | undefined,
  counterpartName: string,
) {
  if (!message) return 'Chưa có tin nhắn';
  if (message.type !== 'APPOINTMENT_EVENT')
    return message.senderId === currentUserId ? `Bạn: ${message.content}` : message.content;

  let action = '';
  try {
    action = String((JSON.parse(message.content) as { action?: unknown }).action ?? '');
  } catch {
    return 'Lịch hẹn vừa được cập nhật';
  }

  const actor = message.senderId === currentUserId ? 'Bạn' : counterpartName;
  return `${actor} ${ACTION_LABELS[action] ?? 'đã cập nhật lịch hẹn'}`;
}
