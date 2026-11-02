import Link from 'next/link';
import { contactMessagesHref, viewingAppointmentsHref } from '@/lib/routes';
import type { OverviewActivity } from '../types';

export function ActivityDetails({ item, label }: { item: OverviewActivity; label?: string }) {
  const viewing = item.kind === 'viewing';
  return (
    <Link
      href={viewing ? viewingAppointmentsHref(item.id) : contactMessagesHref(item.id)}
      className="text-link shrink-0 text-sm font-medium text-navy"
    >
      {label || (viewing ? 'Xem lịch hẹn' : 'Xem hội thoại')}
    </Link>
  );
}
