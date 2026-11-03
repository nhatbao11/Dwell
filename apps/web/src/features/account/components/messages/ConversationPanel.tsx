'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowUpRight } from '@/components/ui/icons';
import { useViewingRequests } from '../../hooks/useViewingRequests';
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
}: {
  thread: ContactThread;
  mobileOpen: boolean;
  draft: string;
  onDraftChange: (value: string) => void;
  onSend: () => void;
  onBack: () => void;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [thread.id, thread.messages.length, mobileOpen]);
  const { requests } = useViewingRequests();
  const viewing = requests.find((r) => r.conversationId === thread.id) ?? thread.viewing;
  const history = thread.messages.filter((message) => message.delivery !== 'preview');
  const previews = thread.messages.filter((message) => message.delivery === 'preview');
  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      <div className="flex shrink-0 items-center gap-3 border-b border-border px-3 py-3 sm:px-5">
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
        <div className="min-w-0">
          <h2 className="truncate text-body font-semibold text-navy">{thread.ownerName}</h2>
          <p className="text-sm text-muted">{thread.viewing?.ownerRoleLabel || 'Chủ nhà'}</p>
        </div>
      </div>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-border bg-surface/50 px-4 py-3 sm:px-5">
        <div className="min-w-0">
          <p className="text-caption text-muted">Đang trao đổi về</p>
          <p className="mt-1 text-sm font-medium text-navy">{thread.room.title}</p>
          <p className="mt-0.5 text-sm tabular-nums text-muted">
            {formatMoney(thread.room.basePriceMonthly)}/tháng
          </p>
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-1">
          <Link
            href={roomDetailsHref(thread.room.id)}
            className="text-link text-sm font-medium text-navy"
          >
            Xem tin <ArrowUpRight size={14} />
          </Link>
          <Link
            href="/account/feedback?category=contact"
            className="text-link text-sm font-medium text-navy"
          >
            Gửi phản hồi
          </Link>
          <ViewingRequestAction
            roomId={thread.room.id}
            conversationId={thread.id}
            roomTitle={thread.room.title}
            ownerName={thread.ownerName}
          />
        </div>
      </div>
      <div
        ref={scrollRef}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-5"
        aria-label="Nội dung hội thoại"
        tabIndex={0}
      >
        {history.map((message, index) => (
          <MessageBubble
            key={message.id}
            message={message}
            showDate={history[index - 1]?.dayLabel !== message.dayLabel}
          />
        ))}
        {viewing && <ConversationViewingCard viewing={viewing} />}
        {previews.map((message, index) => (
          <MessageBubble
            key={message.id}
            message={message}
            showDate={previews[index - 1]?.dayLabel !== message.dayLabel}
          />
        ))}
      </div>
      <MessageComposer value={draft} onChange={onDraftChange} onSend={onSend} />
    </div>
  );
}
