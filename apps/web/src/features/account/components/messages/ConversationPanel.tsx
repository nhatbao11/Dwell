'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowLeft, ArrowUpRight } from '@/components/ui/icons';
import { ViewingRequestAction } from './ViewingRequestAction';
import { formatMoney } from '@/lib/format';
import { roomDetailsHref } from '@/lib/routes';
import type { ContactThread } from '../../types';
import { MessageBubble } from './MessageBubble';
import { ConversationViewingCard } from './ConversationViewingCard';
import { MessageComposer } from './MessageComposer';

const TENANT_QUICK_REPLIES = [
  'Phòng này còn trống không ạ?',
  'Mình có thể qua xem phòng lúc nào?',
  'Chi phí điện nước, dịch vụ tính sao ạ?',
  'Hợp đồng tối thiểu bao lâu ạ?',
] as const;

const LANDLORD_QUICK_REPLIES = [
  'Chào bạn, phòng hiện vẫn còn trống nhé.',
  'Bạn có thể ghé xem phòng chiều nay không?',
  'Bạn bấm nút Hẹn xem để chọn giờ thuận tiện nhé.',
  'Giá thuê và chi phí mình đã ghi rõ trên tin đăng ạ.',
] as const;

export function ConversationPanel({
  thread,
  mobileOpen,
  draft,
  onDraftChange,
  onSend,
  onBack,
  audience = 'tenant',
  sending = false,
  onConversationsRefresh,
  onAppointmentProposed,
}: {
  thread: ContactThread;
  mobileOpen: boolean;
  draft: string;
  onDraftChange: (value: string) => void;
  onSend: () => void;
  onBack: () => void;
  audience?: 'tenant' | 'landlord';
  sending?: boolean;
  onConversationsRefresh?: () => Promise<void>;
  onAppointmentProposed?: (appointment: import('@dwell/types').ViewingAppointment) => void;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const viewing = thread.viewing;
  const viewings = thread.viewings?.length ? thread.viewings : viewing ? [viewing] : [];
  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [thread.id, thread.messages.length, viewings.length, mobileOpen]);
  const outgoingSender = audience === 'tenant' ? 'tenant' : 'owner';
  const detailsHref = roomDetailsHref(thread.room.id);
  const history = thread.messages.filter((message) => message.delivery !== 'preview');
  const previews = thread.messages.filter((message) => message.delivery === 'preview');

  type TimelineItem =
    | { kind: 'message'; message: (typeof history)[number]; timestamp: number }
    | { kind: 'viewing'; viewing: (typeof viewings)[number]; timestamp: number };

  const timeline: TimelineItem[] = [
    ...history.map((message, idx) => ({
      kind: 'message' as const,
      message,
      timestamp: message.createdAt ? new Date(message.createdAt).getTime() : idx,
    })),
    ...viewings.map((v, idx) => ({
      kind: 'viewing' as const,
      viewing: v,
      timestamp: v.createdAt
        ? new Date(v.createdAt).getTime()
        : Number.MAX_SAFE_INTEGER - viewings.length + idx,
    })),
  ].sort((a, b) => a.timestamp - b.timestamp);
  const timelineWithDateMarkers = timeline.map((entry, index) => ({
    ...entry,
    showDate:
      entry.kind === 'message' &&
      !timeline
        .slice(0, index)
        .some(
          (previous) =>
            previous.kind === 'message' && previous.message.dayLabel === entry.message.dayLabel,
        ),
  }));
  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      <div className="flex shrink-0 items-center gap-2 border-b border-border px-3 py-1.5 sm:gap-4 sm:px-5 sm:py-3">
        <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
          <button
            type="button"
            aria-label="Quay lại danh sách hội thoại"
            onClick={onBack}
            className="icon-button -ml-1 size-9 shrink-0 lg:hidden"
          >
            <ArrowLeft size={19} />
          </button>
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-info-soft text-xs font-semibold text-navy sm:size-10 sm:text-sm">
            {thread.ownerInitials}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <h2 className="truncate text-[14px] font-semibold text-ink sm:text-[15px]">
                {thread.ownerName}
              </h2>
              <span className="hidden rounded-md bg-info-soft px-1.5 py-0.5 text-[10.5px] font-medium text-[#254E8C] sm:inline-flex sm:text-[11px]">
                {thread.ownerRoleLabel || 'Chủ nhà'}
              </span>
            </div>
          </div>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2 border-b border-border bg-white px-3 py-1.5 sm:gap-3 sm:px-5 sm:py-3">
        {thread.room.image && (
          <Image
            src={thread.room.image.src}
            alt={thread.room.image.alt}
            width={88}
            height={64}
            unoptimized
            className="h-9 w-11 shrink-0 rounded-md object-cover sm:h-14 sm:w-20"
          />
        )}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1">
            {thread.room.isActive !== false ? (
              <Link
                href={detailsHref}
                className="flex min-w-0 items-center gap-1 text-[12.5px] font-medium text-ink hover:text-navy hover:underline sm:text-[13.5px]"
              >
                <span className="truncate">{thread.room.title}</span>
                <ArrowUpRight size={12} className="shrink-0 text-navy sm:hidden" />
              </Link>
            ) : (
              <p className="truncate text-[12.5px] font-medium text-ink sm:text-[13.5px]">
                {thread.room.title}
              </p>
            )}
            {thread.room.isActive === false && (
              <span className="shrink-0 rounded bg-surface px-1.5 py-0.5 text-[10.5px] font-medium text-muted">
                Đã ẩn
              </span>
            )}
          </div>
          <p className="mt-0.5 flex items-center gap-1.5 truncate text-[11.5px] text-muted sm:text-[12px]">
            <span className="font-semibold tabular-nums text-navy">
              {formatMoney(thread.room.basePriceMonthly)}/tháng
            </span>
            {thread.room.areaSqm !== undefined && (
              <>
                <span className="text-border">·</span>
                <span>{thread.room.areaSqm} m²</span>
              </>
            )}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {thread.room.isActive !== false && (
            <Link
              href={detailsHref}
              className="hidden min-h-9 items-center gap-1 px-2 text-[12.5px] font-medium text-navy underline underline-offset-4 sm:flex"
            >
              Xem tin <ArrowUpRight size={14} />
            </Link>
          )}
          <ViewingRequestAction
            roomId={thread.room.id}
            conversationId={thread.id}
            roomTitle={thread.room.title}
            ownerName={thread.ownerName}
            audience={audience}
            appointment={thread.viewing}
            onConversationsRefresh={onConversationsRefresh}
            onAppointmentProposed={onAppointmentProposed}
          />
        </div>
      </div>
      <div
        ref={scrollRef}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-[#FBFCFD] px-4 py-4 sm:px-5"
        aria-label="Nội dung hội thoại"
        tabIndex={0}
      >
        {timeline.length === 0 && (
          <div className="rounded-[10px] border border-dashed border-[#C6CDD9] bg-white px-4 py-6 text-center text-[13px] text-muted">
            Chưa có tin nhắn nào. Gửi tin đầu tiên để bắt đầu trao đổi về căn này.
          </div>
        )}
        {timelineWithDateMarkers.map((entry) => {
          if (entry.kind === 'viewing') {
            return (
              <ConversationViewingCard
                key={`viewing-${entry.viewing.id}`}
                viewing={entry.viewing}
                audience={audience}
              />
            );
          }
          return (
            <MessageBubble
              key={entry.message.id}
              message={entry.message}
              showDate={entry.showDate}
              outgoingSender={outgoingSender}
            />
          );
        })}
        {previews.map((message, index) => (
          <MessageBubble
            key={message.id}
            message={message}
            showDate={previews[index - 1]?.dayLabel !== message.dayLabel}
            outgoingSender={outgoingSender}
          />
        ))}
      </div>
      <div
        aria-label="Gợi ý tin nhắn nhanh"
        className="quick-areas flex shrink-0 items-center gap-1.5 overflow-x-auto border-t border-border/70 bg-white px-3 py-1.5 sm:hidden"
      >
        {(audience === 'landlord' ? LANDLORD_QUICK_REPLIES : TENANT_QUICK_REPLIES).map((reply) => (
          <button
            key={reply}
            type="button"
            onClick={() => onDraftChange(reply)}
            className="shrink-0 rounded-full border border-border bg-surface/75 px-2.5 py-1 text-xs font-medium text-navy transition hover:border-navy/40 hover:bg-info-soft active:scale-95"
          >
            {reply}
          </button>
        ))}
      </div>
      <MessageComposer
        value={draft}
        onChange={onDraftChange}
        onSend={onSend}
        recipientLabel={audience === 'landlord' ? 'người thuê' : 'chủ nhà'}
        sending={sending}
      />
    </div>
  );
}
