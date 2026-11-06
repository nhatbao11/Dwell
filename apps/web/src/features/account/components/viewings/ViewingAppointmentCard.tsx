import Link from 'next/link';
import { ArrowUpRight, MessageSquare } from '@/components/ui/icons';
import { formatDate, formatMoney } from '@/lib/format';
import { contactMessagesHref, roomDetailsHref } from '@/lib/routes';
import { publicAreaLabel } from '@/lib/location-label';
import { getViewingStatus } from '../../config/viewing-status';
import type { ViewingAppointmentItem } from '../../types';

export function ViewingAppointmentCard({
  item,
  selected,
}: {
  item: ViewingAppointmentItem;
  selected: boolean;
}) {
  const status = getViewingStatus(item);
  const time = new Intl.DateTimeFormat('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Ho_Chi_Minh',
  }).format(new Date(item.scheduledAt));
  return (
    <article
      id={item.id}
      aria-label={`${item.room.title} · ${status.label}`}
      tabIndex={-1}
      className={`grid grid-cols-[88px_minmax(0,1fr)] gap-x-3 gap-y-3 border-b border-border p-4 last:border-b-0 sm:gap-x-4 sm:p-5 xl:grid-cols-[88px_136px_minmax(0,1fr)_auto] ${selected ? 'bg-info-soft/60 ring-2 ring-navy/30 ring-inset' : 'bg-white'}`}
    >
      <div className="sm:row-span-3 xl:row-span-1">
        <p className="text-xl font-semibold tabular-nums text-navy">{time}</p>
        <p className="mt-1 text-caption tabular-nums text-muted">{formatDate(item.scheduledAt)}</p>
      </div>
      <div className="self-start sm:col-start-2 sm:row-start-1 xl:col-start-2">
        <span
          className={`inline-flex rounded-md px-2 py-1 text-caption font-medium ${status.className}`}
        >
          {status.label}
        </span>
      </div>
      <div className="col-span-2 min-w-0 sm:col-span-1 sm:col-start-2 sm:row-start-2 xl:col-start-3 xl:row-start-1">
        <h3 className="text-body font-medium text-navy">
          <Link
            href={roomDetailsHref(item.roomId)}
            className="hover:underline hover:underline-offset-4"
          >
            {item.room.title}
          </Link>
        </h3>
        <p className="mt-1 text-sm text-muted">
          với {item.ownerName} · {item.ownerRoleLabel || 'Chủ nhà'}
        </p>
        <p className="mt-1 text-sm leading-6 text-muted">
          {item.proposedChange
            ? `Bạn đề xuất ${item.proposedChange.originalTimeLabel} · người đăng đề xuất ${item.proposedChange.proposedTimeLabel}`
            : `${formatMoney(item.room.basePriceMonthly)}/tháng · ${publicAreaLabel(item.room.property)}`}
        </p>
      </div>
      {item.note && (
        <p className="col-span-2 break-words text-sm text-muted">Ghi chú: {item.note}</p>
      )}
      <div className="col-span-2 flex flex-wrap gap-x-5 gap-y-1 sm:col-span-1 sm:col-start-2 sm:row-start-3 xl:col-start-4 xl:row-start-1 xl:flex-col xl:gap-0">
        <Link
          href={contactMessagesHref(item.conversationId)}
          className="text-link text-sm font-medium text-navy"
        >
          <MessageSquare size={14} />
          Xem hội thoại
        </Link>
        <Link
          href={roomDetailsHref(item.roomId)}
          className="text-link text-sm font-medium text-navy"
        >
          Xem tin <ArrowUpRight size={14} />
        </Link>
        <Link
          href="/account/feedback?category=appointment"
          className="text-link text-sm font-medium text-navy"
        >
          Phản hồi về lịch hẹn
        </Link>
      </div>
    </article>
  );
}
