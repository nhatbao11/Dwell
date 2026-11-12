import { AppointmentStatus } from '@dwell/types';
import type { OverviewViewing } from '../types';

export function getViewingStatus(
  viewing: Pick<
    OverviewViewing,
    'status' | 'communicationStatus' | 'proposedChange' | 'proposedById'
  >,
  currentUserId?: string,
) {
  const status = (viewing.communicationStatus ?? viewing.status) as string;
  if (status === AppointmentStatus.CONFIRMED || status === 'CONFIRMED')
    return {
      label: 'Đã xác nhận',
      shortLabel: 'Đã hẹn xem',
      className: 'bg-success-soft text-[#15803D] border border-success/20',
      needsAction: false,
    };

  const isWaitingForMe = Boolean(
    currentUserId && viewing.proposedById && viewing.proposedById !== currentUserId,
  );
  const isProposedByMe = Boolean(
    currentUserId && viewing.proposedById && viewing.proposedById === currentUserId,
  );

  if (status === AppointmentStatus.RESCHEDULE_PROPOSED || status === 'RESCHEDULE_PROPOSED') {
    if (isWaitingForMe) {
      return {
        label: 'Đổi giờ · Chờ bạn duyệt',
        shortLabel: 'Chờ bạn duyệt',
        className: 'bg-[#FEF3C7] text-[#92400E] border border-[#F59E0B]/35',
        needsAction: true,
      };
    }
    if (isProposedByMe) {
      return {
        label: 'Đã đề xuất đổi giờ',
        shortLabel: 'Chờ xác nhận',
        className: 'bg-info-soft text-[#1E40AF] border border-[#3B82F6]/20',
        needsAction: false,
      };
    }
    return {
      label: 'Đề xuất đổi lịch',
      shortLabel: 'Đổi lịch',
      className: 'bg-warning-soft text-[#795b10]',
      needsAction: false,
    };
  }

  if (status === AppointmentStatus.PENDING || status === 'PENDING') {
    if (isWaitingForMe) {
      return {
        label: 'Chờ bạn xác nhận',
        shortLabel: 'Chờ bạn duyệt',
        className: 'bg-[#FEF3C7] text-[#92400E] border border-[#F59E0B]/35',
        needsAction: true,
      };
    }
    if (isProposedByMe) {
      return {
        label: 'Chờ phản hồi lịch',
        shortLabel: 'Chờ xác nhận',
        className: 'bg-info-soft text-[#1E40AF] border border-[#3B82F6]/20',
        needsAction: false,
      };
    }
    return {
      label: 'Chờ xác nhận',
      shortLabel: 'Chờ xác nhận',
      className: 'bg-warning-soft text-[#795b10]',
      needsAction: false,
    };
  }

  if (status === AppointmentStatus.COMPLETED || status === 'COMPLETED')
    return {
      label: 'Đã hoàn thành',
      shortLabel: 'Hoàn thành',
      className: 'bg-surface text-muted',
      needsAction: false,
    };
  if (status === AppointmentStatus.DECLINED || status === 'DECLINED')
    return {
      label: 'Đã từ chối',
      shortLabel: 'Từ chối',
      className: 'bg-[#fef0ef] text-[#a12821]',
      needsAction: false,
    };
  return {
    label: 'Đã hủy',
    shortLabel: 'Đã hủy',
    className: 'bg-[#fef0ef] text-[#a12821]',
    needsAction: false,
  };
}

export function formatViewingDateTime(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const time = new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
  const weekday = new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    weekday: 'short',
  }).format(date);
  const dayMonthYear = new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
  return `${time} · ${weekday}, ${dayMonthYear}`;
}
