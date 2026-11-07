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

export function ConversationPanel({
  thread,
  mobileOpen,
  draft,
  onDraftChange,
  onSend,
  onBack,
  audience = 'tenant',
  sending = false,
}: {
  thread: ContactThread;
  mobileOpen: boolean;
  draft: string;
  onDraftChange: (value: string) => void;
  onSend: () => void;
  onBack: () => void;
  audience?: 'tenant' | 'landlord';
  sending?: boolean;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [thread.id, thread.messages.length, mobileOpen]);
  const viewing = thread.viewing;
  const outgoingSender = audience === 'tenant' ? 'tenant' : 'owner';
  const detailsHref = roomDetailsHref(thread.room.id);
  const history = thread.messages.filter((message) => message.delivery !== 'preview');
  const previews = thread.messages.filter((message) => message.delivery === 'preview');
  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      <div className="flex shrink-0 items-center gap-4 border-b border-border px-3 py-3.5 sm:px-5">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <button
            type="button"
            aria-label="Quay lại danh sách hội thoại"
            onClick={onBack}
            className="icon-button shrink-0 lg:hidden"
          >
            <ArrowLeft size={20} />
          </button>
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-info-soft text-sm font-semibold text-navy">
            {thread.ownerInitials}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate text-[15px] font-semibold text-ink">{thread.ownerName}</h2>
              <span className="rounded-md bg-info-soft px-1.5 py-0.5 text-[11px] font-medium text-[#254E8C]">
                {thread.ownerRoleLabel || 'Chủ nhà'}
              </span>
            </div>
          </div>
        </div>
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-3 border-b border-border bg-white px-4 py-3 sm:flex-nowrap sm:px-5">
        {thread.room.image && (
          <Image
            src={thread.room.image.src}
            alt={thread.room.image.alt}
            width={88}
            height={64}
            unoptimized
            className="h-14 w-20 shrink-0 object-cover sm:h-16 sm:w-[88px]"
          />
        )}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="truncate text-[13.5px] font-medium text-ink">{thread.room.title}</p>
            {thread.room.isActive === false && (
              <span className="shrink-0 bg-surface px-1.5 py-0.5 text-[11px] font-medium text-muted">
                Tin không còn hiển thị
              </span>
            )}
          </div>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] text-muted">
            <span className="font-semibold tabular-nums text-navy">
              {formatMoney(thread.room.basePriceMonthly)}/tháng
            </span>
            {thread.room.locationLabel && (
              <>
                <span className="text-border">|</span>
                <span>{thread.room.locationLabel}</span>
              </>
            )}
            {thread.room.areaSqm !== undefined && (
              <>
                <span className="text-border">|</span>
                <span>{thread.room.areaSqm} m²</span>
              </>
            )}
          </p>
        </div>
        <div className="ml-auto flex shrink-0 items-center gap-2">
          {thread.room.isActive !== false && (
            <Link
              href={detailsHref}
              className="flex min-h-10 items-center gap-1 px-2 text-[12.5px] font-medium text-navy underline underline-offset-4"
            >
              Xem chi tiết <ArrowUpRight size={14} />
            </Link>
          )}
          <ViewingRequestAction
            roomId={thread.room.id}
            conversationId={thread.id}
            roomTitle={thread.room.title}
            ownerName={thread.ownerName}
            audience={audience}
            appointment={thread.viewing}
          />
        </div>
      </div>
      <div
        ref={scrollRef}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-[#FBFCFD] px-4 py-4 sm:px-5"
        aria-label="Nội dung hội thoại"
        tabIndex={0}
      >
        {history.length === 0 && (
          <div className="rounded-[10px] border border-dashed border-[#C6CDD9] bg-white px-4 py-6 text-center text-[13px] text-muted">
            Chưa có tin nhắn nào. Gửi tin đầu tiên để bắt đầu trao đổi về căn này.
          </div>
        )}
        {history.map((message, index) => (
          <MessageBubble
            key={message.id}
            message={message}
            showDate={history[index - 1]?.dayLabel !== message.dayLabel}
            outgoingSender={outgoingSender}
          />
        ))}
        {viewing && <ConversationViewingCard viewing={viewing} audience={audience} />}
        {previews.map((message, index) => (
          <MessageBubble
            key={message.id}
            message={message}
            showDate={previews[index - 1]?.dayLabel !== message.dayLabel}
            outgoingSender={outgoingSender}
          />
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
