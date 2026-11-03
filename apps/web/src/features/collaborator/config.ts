import { AppointmentStatus } from '@dwell/types';
import type { Assignment, AvailabilityDay, CollaboratorProfile } from './types';
export const CURRENT_COLLABORATOR_ID = 'CTV-000214';
export const COLLABORATION_ADMIN = 'Nguyễn Thu Trang';
export const DAYS = ['Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy', 'Chủ nhật'];
export const AREAS = [
  'Quận 1',
  'Quận 3',
  'Quận Bình Thạnh',
  'Quận Phú Nhuận',
  'Quận 10',
  'Quận 7',
  'Quận 4',
  'Quận 5',
  'Quận 8',
  'TP. Thủ Đức',
  'Huyện Nhà Bè',
];
export const ASSIGNMENT_STATES = {
  pending_acceptance: 'Chờ nhận việc',
  active: 'Đang thực hiện',
  pending_verification: 'Chờ Admin xác minh',
  completed: 'Hoàn tất',
  declined: 'Đã từ chối',
  cancelled: 'Đã hủy',
};
export const VERIFICATIONS = {
  pending: 'Chờ Admin xác minh',
  verified: 'Đã xác minh',
  changes: 'Cần bổ sung',
  rejected: 'Từ chối xác minh',
};
export const CONTACT_KINDS = {
  not_contacted: 'Chưa liên hệ',
  called_no_answer: 'Đã gọi nhưng chưa kết nối',
  contacted: 'Đã liên hệ thành công',
  callback: 'Hẹn liên hệ lại',
  no_need: 'Khách không còn nhu cầu',
};
export const RESULTS = [
  'Khách quan tâm',
  'Khách muốn xem thêm',
  'Khách đã thuê phòng',
  'Khách không phù hợp',
  'Khách không đến',
  'Chủ nhà không đến',
  'Khách không còn nhu cầu',
];
export const VIEWING_STATES = {
  [AppointmentStatus.PENDING]: 'Chờ xác nhận',
  [AppointmentStatus.CONFIRMED]: 'Đã xác nhận',
  [AppointmentStatus.COMPLETED]: 'Đã hoàn tất',
  [AppointmentStatus.CANCELLED]: 'Đã hủy',
};
export const APPLICATION_STATES = {
  pending: 'Chờ duyệt',
  changes: 'Cần bổ sung',
  approved: 'Đã phê duyệt',
  rejected: 'Đã từ chối',
};
export function activeAssignment(a: Assignment) {
  return ['pending_acceptance', 'active', 'pending_verification'].includes(a.status);
}
export function contactAllowed(a: Assignment, p: CollaboratorProfile | undefined) {
  return Boolean(
    p?.approval === 'approved' &&
    a.collaboratorId === p.id &&
    a.acceptedAt &&
    !a.revoked &&
    ['active', 'pending_verification'].includes(a.status),
  );
}
export function availabilityError(days: AvailabilityDay[], areas: string[]) {
  if (!areas.length) return 'Chọn ít nhất một khu vực có thể hỗ trợ.';
  if (!days.some((d) => d.enabled && d.ranges.length))
    return 'Chọn ít nhất một ngày có khung giờ sẵn sàng.';
  for (const d of days) {
    if (!d.enabled) continue;
    if (!d.ranges.length) return `${DAYS[d.day]} chưa có khung giờ.`;
    const ranges = [...d.ranges].sort((a, b) => a.from.localeCompare(b.from));
    for (let i = 0; i < ranges.length; i++) {
      if (
        !/^\d{2}:\d{2}$/.test(ranges[i].from) ||
        !/^\d{2}:\d{2}$/.test(ranges[i].to) ||
        ranges[i].from >= ranges[i].to
      )
        return `${DAYS[d.day]}: giờ kết thúc phải sau giờ bắt đầu.`;
      if (i && ranges[i].from < ranges[i - 1].to)
        return `${DAYS[d.day]} có các khung giờ bị trùng.`;
    }
  }
  return null;
}
export function formatDate(value: string | null, clock = false) {
  if (!value) return 'Chưa có';
  const date = new Date(value);
  const day = new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
  if (!clock) return day;
  const time = new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(date);
  return `${day} · ${time}`;
}
export function budget(r: { budgetMin: number; budgetMax: number }) {
  return `${(r.budgetMin / 1e6).toLocaleString('vi-VN')}–${(r.budgetMax / 1e6).toLocaleString('vi-VN')} triệu/tháng`;
}
export function normalize(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .trim();
}
export function inRange(value: string, snapshot: string, days: number) {
  return (
    Date.parse(value) <= Date.parse(snapshot) &&
    (!days || Date.parse(value) >= Date.parse(snapshot) - days * 86400000)
  );
}
