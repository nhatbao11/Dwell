import { UserRole } from '@dwell/types';
import type { ModerationState, VerificationState } from './types';

export const ADMIN_NAME = 'Nguyễn Thu Trang';
export const MODERATION_LABELS: Record<ModerationState, string> = {
  pending: 'Chờ duyệt',
  changes_requested: 'Cần chỉnh sửa',
  approved: 'Đã duyệt',
  rejected: 'Từ chối',
  expired: 'Hết hạn',
  draft: 'Bản nháp',
};
export const VERIFICATION_LABELS: Record<VerificationState, string> = {
  verified: 'Đã xác minh',
  pending: 'Chờ xác minh',
  unverified: 'Chưa xác minh',
};
export function roleLabel(roles: UserRole[]) {
  const tenant = roles.includes(UserRole.TENANT);
  const landlord = roles.includes(UserRole.LANDLORD);
  return tenant && landlord ? 'Cả hai' : tenant ? 'Đi thuê' : landlord ? 'Cho thuê' : 'Khác';
}
export function normalizeSearch(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}
export function adminDate(value: string | null, time = false) {
  if (!value) return 'Chưa có';
  const date = new Date(value);
  const day = new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
  if (!time) return day;
  const clock = new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(date);
  return `${day} · ${clock}`;
}
export function adminMoney(value: number | null) {
  if (value === null) return 'Thương lượng';
  return `${new Intl.NumberFormat('vi-VN').format(value)} đ`;
}
