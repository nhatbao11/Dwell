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
        <p className="text-[17px] font-semibold tabular-nums text-navy sm:text-xl">{time}</p>
        <p className="mt-0.5 text-caption tabular-nums text-muted sm:mt-1">
          {formatDate(item.scheduledAt)}
        </p>
      </div>
      <div className="self-start sm:col-start-2 sm:row-start-1 xl:col-start-2">
        <span
          className={`inline-flex rounded-md px-2 py-0.5 text-caption font-medium sm:py-1 ${status.className}`}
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
        <p className="mt-0.5 text-[12.5px] text-muted sm:mt-1 sm:text-sm">
          với {item.ownerName} · {item.ownerRoleLabel || 'Chủ nhà'}
        </p>
        <p className="mt-0.5 text-[12.5px] leading-5 text-muted sm:mt-1 sm:text-sm sm:leading-6">
          {item.proposedChange
            ? `Bạn đề xuất ${item.proposedChange.originalTimeLabel} · người đăng đề xuất ${item.proposedChange.proposedTimeLabel}`
            : `${formatMoney(item.room.basePriceMonthly)}/tháng · ${publicAreaLabel(item.room.property)}`}
        </p>
        {item.note && (
          <p className="mt-1.5 break-words rounded-md bg-surface/60 px-2.5 py-1.5 text-[12.5px] text-muted sm:text-sm">
            Ghi chú: {item.note}
          </p>
        )}
      </div>
      <div className="col-span-2 flex flex-wrap gap-x-5 gap-y-1.5 border-t border-border/60 pt-2 sm:col-span-1 sm:col-start-2 sm:row-start-3 sm:border-0 sm:pt-0 xl:col-start-4 xl:row-start-1 xl:flex-col xl:gap-0">
        <Link
          href={contactMessagesHref(item.conversationId)}
          className="text-link text-[13px] font-medium text-navy sm:text-sm"
        >
          <MessageSquare size={14} />
          Xem hội thoại
        </Link>
        <Link
          href={roomDetailsHref(item.roomId)}
          className="text-link text-[13px] font-medium text-navy sm:text-sm"
        >
          Xem tin <ArrowUpRight size={14} />
        </Link>
        <Link
          href="/account/feedback?category=appointment"
          className="text-link hidden text-sm font-medium text-navy sm:inline-flex"
        >
          Phản hồi về lịch hẹn
        </Link>
      </div>
    </article>
  );
}
