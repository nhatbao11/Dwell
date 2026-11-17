'use client';

import { useEffect, useLayoutEffect, useRef, useState, useCallback } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowLeft, ArrowUpRight } from '@/components/ui/icons';
import { ViewingRequestAction } from './ViewingRequestAction';
import { formatMoney } from '@/lib/format';
import { roomDetailsHref } from '@/lib/routes';
import type { ContactThread } from '../../types';
import { MessageBubble } from './MessageBubble';
import { isMessageSeen } from './message-delivery';
import { ConversationViewingCard } from './ConversationViewingCard';
import type { CommunicationsStatus } from '../../hooks/useLiveCommunications';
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
  connectionStatus = 'connected',
  onConversationsRefresh,
  onAppointmentProposed,
  history: messageHistory,
  isKeyboardOpen = false,
}: {
  thread: ContactThread;
  mobileOpen: boolean;
  draft: string;
  onDraftChange: (value: string) => void;
  onSend: () => void;
  onBack: () => void;
  audience?: 'tenant' | 'landlord';
  sending?: boolean;
  connectionStatus?: CommunicationsStatus;
  onConversationsRefresh?: () => Promise<void>;
  onAppointmentProposed?: (appointment: import('@dwell/types').ViewingAppointment) => void;
  isKeyboardOpen?: boolean;
  history?: {
    hasMore: boolean;
    loading: boolean;
    error: string;
    loadOlder: () => void;
    retry: () => void;
  };
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const nearBottom = useRef(true);
  const [atBottom, setAtBottom] = useState(true);
  const previousScroll = useRef<{
    id: string;
    first?: string;
    last?: string;
    height: number;
  } | null>(null);
  const viewing = thread.viewing;
  const viewings = thread.viewings?.length ? thread.viewings : viewing ? [viewing] : [];
  useLayoutEffect(() => {
    const element = scrollRef.current;
    if (!element) return;
    const previous = previousScroll.current;
    const first = thread.messages[0]?.id;
    const last = thread.messages.at(-1)?.id;
    if (previous?.id === thread.id && previous.first !== first && previous.last === last)
      element.scrollTop += element.scrollHeight - previous.height;
    else if (
      previous?.id !== thread.id ||
      nearBottom.current ||
      (previous.last !== last &&
        thread.messages.at(-1)?.sender === (audience === 'tenant' ? 'tenant' : 'owner'))
    )
      element.scrollTop = element.scrollHeight;
    previousScroll.current = { id: thread.id, first, last, height: element.scrollHeight };
  }, [thread.id, thread.messages, viewings.length, mobileOpen, audience]);

  // When mobile virtual keyboard opens, smoothly keep timeline scrolled to bottom
  useEffect(() => {
    if (!isKeyboardOpen) return;
    const scrollDown = () => {
      if (scrollRef.current) {
        scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
      }
    };
    scrollDown();
    const t1 = setTimeout(scrollDown, 80);
    const t2 = setTimeout(scrollDown, 260);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [isKeyboardOpen]);

  const handleComposerFocus = useCallback(() => {
    window.scrollTo(0, 0);
    document.body.scrollTop = 0;
    setTimeout(() => {
      window.scrollTo(0, 0);
      if (scrollRef.current) {
        scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
      }
    }, 100);
    setTimeout(() => {
      window.scrollTo(0, 0);
      if (scrollRef.current) {
        scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
      }
    }, 280);
  }, []);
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

  const latestViewingId = viewing?.id ?? viewings.at(-1)?.id;
  const firstNewMessageId = history.find(
    (msg) => msg.sender !== outgoingSender && Boolean(msg.isNew),
  )?.id;

  const seenDays = new Set<string>();
  const timelineWithDateMarkers = timeline.map((entry) => {
    const showDate = entry.kind === 'message' && !seenDays.has(entry.message.dayLabel);
    if (entry.kind === 'message') seenDays.add(entry.message.dayLabel);
    return { ...entry, showDate };
  });
  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      {/* Header Row 1: Counterpart & Primary Action */}
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border bg-white px-3 py-2 sm:gap-3 sm:px-5 sm:py-2.5">
        <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
          <button
            type="button"
            aria-label="Quay lại danh sách hội thoại"
            onClick={onBack}
            className="icon-button -ml-1 size-9 shrink-0 lg:hidden"
          >
            <ArrowLeft size={19} />
          </button>
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-navy text-xs font-semibold text-white sm:size-9 sm:text-[13px]">
            {thread.ownerInitials}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <h2 className="truncate text-[14px] font-semibold text-ink sm:text-[15px]">
                {thread.ownerName}
              </h2>
              <span className="shrink-0 rounded bg-info-soft px-1.5 py-0.5 text-[10px] font-medium text-[#254E8C] sm:text-[11px]">
                {thread.ownerRoleLabel || 'Chủ nhà'}
              </span>
            </div>
            <p className="truncate text-[11px] text-muted">
              {thread.needsReply
                ? 'Đang chờ bạn phản hồi'
                : history.length > 0
                  ? 'Đã phản hồi'
                  : 'Bắt đầu trao đổi'}
            </p>
          </div>
        </div>
        {thread.room.isActive !== false && (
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
        )}
      </div>

      {connectionStatus !== 'connected' && (
        <p
          role="status"
          className="shrink-0 border-b border-border bg-surface px-3 py-1.5 text-xs text-muted sm:px-5"
        >
          {connectionStatus === 'offline'
            ? 'Bạn đang ngoại tuyến. Tin nhắn sẽ cập nhật khi có mạng.'
            : connectionStatus === 'connecting'
              ? 'Đang kết nối tin nhắn…'
              : 'Đang kết nối lại. Tin nhắn vẫn được đồng bộ tự động khi có mạng.'}
        </p>
      )}
      {/* Header Row 2: Compact Room Strip */}
      <div className="flex shrink-0 items-center gap-2.5 border-b border-border bg-surface/40 px-3 py-1.5 sm:gap-3 sm:px-5 sm:py-2">
        {thread.room.image && (
          <Image
            src={thread.room.image.src}
            alt={thread.room.image.alt}
            width={72}
            height={52}
            unoptimized
            className="h-9 w-12 shrink-0 rounded-md object-cover sm:h-11 sm:w-15"
          />
        )}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            {thread.room.isActive !== false ? (
              <Link
                href={detailsHref}
                className="flex min-w-0 items-center gap-1 text-[12.5px] font-medium text-ink hover:text-navy hover:underline sm:text-[13px]"
              >
                <span className="truncate">{thread.room.title}</span>
                <ArrowUpRight size={12} className="shrink-0 text-navy sm:hidden" />
              </Link>
            ) : (
              <p className="truncate text-[12.5px] font-medium text-ink sm:text-[13px]">
                {thread.room.title}
              </p>
            )}
            {thread.room.isActive === false && (
              <span className="shrink-0 rounded bg-surface px-1.5 py-0.5 text-[10px] font-medium text-muted">
                Đã ẩn
              </span>
            )}
          </div>
          <p className="mt-0.5 flex items-center gap-1.5 truncate text-[11.5px] text-muted sm:text-xs">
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
        {thread.room.isActive !== false && (
          <Link
            href={detailsHref}
            className="hidden shrink-0 items-center gap-1 rounded-lg border border-border bg-white px-2.5 py-1.5 text-xs font-medium text-navy transition-colors hover:bg-surface sm:inline-flex"
          >
            Xem tin <ArrowUpRight size={13} />
          </Link>
        )}
      </div>

      {/* Chat Timeline */}
      <div
        ref={scrollRef}
        onScroll={(event) => {
          const element = event.currentTarget;
          const bottom = element.scrollHeight - element.scrollTop - element.clientHeight < 96;
          nearBottom.current = bottom;
          setAtBottom(bottom);
        }}
        role="log"
        aria-live="polite"
        aria-relevant="additions"
        aria-atomic={false}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-[#F8FAFC] px-3.5 py-3.5 sm:px-5 sm:py-4"
        aria-label="Nội dung hội thoại"
        tabIndex={0}
      >
        {messageHistory &&
          (messageHistory.hasMore || messageHistory.loading || messageHistory.error) && (
            <div className="mb-3 text-center">
              {messageHistory.error && (
                <p role="alert" className="mb-2 text-xs text-error">
                  {messageHistory.error}
                </p>
              )}
              <button
                type="button"
                className="button-outline text-xs"
                disabled={messageHistory.loading}
                onClick={messageHistory.error ? messageHistory.retry : messageHistory.loadOlder}
              >
                {messageHistory.loading
                  ? 'Đang tải tin nhắn…'
                  : messageHistory.error
                    ? 'Thử lại'
                    : 'Tải tin nhắn cũ hơn'}
              </button>
            </div>
          )}
        {timeline.length === 0 && (
          <div className="rounded-xl border border-dashed border-[#C6CDD9] bg-white px-4 py-6 text-center text-[13px] text-muted">
            Chưa có tin nhắn nào. Chọn gợi ý bên dưới hoặc gửi tin đầu tiên để trao đổi.
          </div>
        )}
        {timelineWithDateMarkers.map((entry) => {
          if (entry.kind === 'viewing') {
            return (
              <ConversationViewingCard
                key={`viewing-${entry.viewing.id}`}
                viewing={entry.viewing}
                audience={audience}
                isSuperseded={entry.viewing.id !== latestViewingId}
                onConversationsRefresh={onConversationsRefresh}
              />
            );
          }
          return (
            <MessageBubble
              key={entry.message.id}
              message={entry.message}
              showDate={entry.showDate}
              showNewDivider={entry.message.id === firstNewMessageId}
              outgoingSender={outgoingSender}
              seen={isMessageSeen(entry.message.createdAt, thread.counterpartLastReadAt)}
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
      {!atBottom && thread.messages.length > 0 && (
        <button
          type="button"
          className="shrink-0 border-t border-border bg-info-soft py-2 text-xs font-medium text-navy"
          onClick={() => {
            const element = scrollRef.current;
            if (element)
              element.scrollTo({
                top: element.scrollHeight,
                behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
                  ? 'auto'
                  : 'smooth',
              });
          }}
        >
          Xuống tin nhắn mới nhất ↓
        </button>
      )}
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
        onFocus={handleComposerFocus}
        isKeyboardOpen={isKeyboardOpen}
      />
    </div>
  );
}
