import { AppointmentStatus } from '@dwell/types';
import type { OverviewViewing } from '../types';

export function getViewingStatus(viewing: Pick<OverviewViewing, 'status' | 'proposedChange'>) {
  if (viewing.status === AppointmentStatus.CONFIRMED)
    return { label: 'Đã xác nhận', className: 'bg-info-soft text-navy' };
  if (viewing.status === AppointmentStatus.RESCHEDULE_PROPOSED)
    return { label: 'Đề xuất đổi lịch', className: 'bg-warning-soft text-[#795b10]' };
  if (viewing.status === AppointmentStatus.PENDING)
    return { label: 'Chờ xác nhận', className: 'bg-warning-soft text-[#795b10]' };
  if (viewing.status === AppointmentStatus.COMPLETED)
    return { label: 'Đã hoàn thành', className: 'bg-surface text-muted' };
  if (viewing.status === AppointmentStatus.DECLINED)
    return { label: 'Đã từ chối', className: 'bg-[#fef0ef] text-[#a12821]' };
  return { label: 'Đã hủy', className: 'bg-[#fef0ef] text-[#a12821]' };
}
