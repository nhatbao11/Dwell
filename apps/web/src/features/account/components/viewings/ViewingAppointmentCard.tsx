'use client';
import { formatListingPrice } from '@/lib/format';

import Link from 'next/link';
import { ArrowUpRight, MessageSquare } from '@/components/ui/icons';
import { useSession } from '@/lib/auth-session';
import { formatDate } from '@/lib/format';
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
  const { session } = useSession();
  const status = getViewingStatus(item, session?.id);
  const time = new Intl.DateTimeFormat('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Ho_Chi_Minh',
  }).format(new Date(item.scheduledAt));
  const areaLabel = publicAreaLabel(item.room.property);

  return (
    <article
      id={item.id}
      aria-label={`${item.room.title} · ${status.label}`}
      tabIndex={-1}
      className={`grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-2 border-b border-border p-3.5 last:border-b-0 sm:grid-cols-[88px_minmax(0,1fr)] sm:gap-x-4 sm:gap-y-2.5 sm:p-4 xl:grid-cols-[88px_156px_minmax(0,1fr)_auto] ${
        selected
          ? 'bg-info-soft/60 ring-2 ring-navy/30 ring-inset'
          : status.needsAction
            ? 'bg-[#FFFBEB]/60'
            : 'bg-white'
      }`}
    >
      <div className="flex items-baseline gap-2 sm:row-span-3 sm:block xl:row-span-1">
        <p className="text-[16px] font-bold tabular-nums text-navy sm:text-xl">{time}</p>
        <p className="text-caption tabular-nums text-muted sm:mt-1">
          {formatDate(item.scheduledAt)}
        </p>
      </div>
      <div className="justify-self-end self-center sm:col-start-2 sm:row-start-1 sm:justify-self-start sm:self-start xl:col-start-2">
        <span
          className={`inline-flex rounded-md px-2 py-0.5 text-caption font-semibold sm:py-1 ${status.className}`}
        >
          {status.label}
        </span>
      </div>
      <div className="col-span-2 min-w-0 sm:col-span-1 sm:col-start-2 sm:row-start-2 xl:col-start-3 xl:row-start-1">
        <h3 className="text-[14.5px] font-semibold text-navy sm:text-body sm:font-medium">
          <Link
            href={roomDetailsHref(item.roomId)}
            className="hover:underline hover:underline-offset-4"
          >
            {item.room.title}
          </Link>
        </h3>
        <p className="mt-0.5 text-[12.5px] text-muted sm:mt-1 sm:text-sm">
          Liên hệ: <span className="font-medium text-ink">{item.ownerName}</span> ·{' '}
          <span className="font-semibold text-navy">{formatListingPrice(item.room)}/tháng</span>
          {areaLabel ? ` · ${areaLabel}` : ''}
        </p>
        {item.note && (
          <p className="mt-1.5 break-words rounded-md bg-surface/65 px-2.5 py-1.5 text-[12.5px] text-ink/85 sm:text-sm">
            Ghi chú: “{item.note}”
          </p>
        )}
      </div>
      <div className="col-span-2 flex flex-wrap items-center gap-2 border-t border-border/60 pt-2.5 sm:col-span-1 sm:col-start-2 sm:row-start-3 sm:gap-x-4 sm:gap-y-1.5 sm:border-0 sm:pt-0 xl:col-start-4 xl:row-start-1 xl:items-center">
        <Link
          href={contactMessagesHref(item.conversationId)}
          className={`inline-flex min-h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors sm:min-h-9 sm:text-xs ${
            status.needsAction
              ? 'bg-navy text-white hover:bg-primary-hover'
              : 'border border-border bg-white text-navy hover:bg-surface'
          }`}
        >
          <MessageSquare size={13} />
          {status.needsAction ? 'Phản hồi lịch' : 'Mở hội thoại'}
        </Link>
        <Link
          href={roomDetailsHref(item.roomId)}
          className="inline-flex min-h-8 items-center gap-1 rounded-lg bg-surface px-2.5 text-xs font-medium text-navy transition-colors hover:bg-info-soft sm:min-h-9"
        >
          Xem tin <ArrowUpRight size={13} />
        </Link>
      </div>
    </article>
  );
}
