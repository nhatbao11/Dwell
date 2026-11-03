import Link from 'next/link';
import { CalendarDays } from '@/components/ui/icons';
import { AppointmentStatus } from '@dwell/types';
import { viewingAppointmentsHref } from '@/lib/routes';
import { getViewingStatus } from '../../config/viewing-status';
import type { OverviewViewing } from '../../types';

export function ConversationViewingCard({ viewing }: { viewing: OverviewViewing }) {
  const status = getViewingStatus(viewing);
  const note =
    viewing.status === AppointmentStatus.CONFIRMED
      ? `${viewing.ownerName} xác nhận`
      : viewing.status === AppointmentStatus.COMPLETED
        ? 'Buổi xem phòng đã hoàn thành trong dữ liệu mẫu.'
        : viewing.status === AppointmentStatus.CANCELLED
          ? 'Lịch đã hủy trong dữ liệu mẫu.'
          : viewing.proposedChange
            ? 'Chờ hai bên thống nhất giờ mới.'
            : `${viewing.ownerName} chưa xác nhận`;
  return (
    <div className="mt-4 max-w-[420px] rounded-xl border border-border bg-white p-3.5">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <CalendarDays size={17} className="text-navy" />
        <span className="font-medium">Lịch xem phòng</span>
        <span className={`ml-auto rounded-md px-2 py-0.5 text-caption ${status.className}`}>
          {status.label}
        </span>
      </div>
      <p className="mt-3 text-sm font-medium text-navy">{viewing.timeLabel}</p>
      <p className="mt-1 text-caption text-muted">{note}</p>
      <Link
        href={viewingAppointmentsHref(viewing.id)}
        className="text-link mt-1 text-sm font-medium text-navy"
      >
        Xem lịch hẹn
      </Link>
    </div>
  );
}
