'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Alert } from '@/components/ui/Alert';
import { MessageSquare } from '@/components/ui/icons';
import {
  ConversationList,
  type MessageFilter,
} from '@/features/account/components/messages/ConversationList';
import { ConversationPanel } from '@/features/account/components/messages/ConversationPanel';
import { markConversationRead, sendMessage } from '@/features/account/data/communications.client';
import type { ContactThread } from '@/features/account/types';
import { useSession } from '@/lib/auth-session';
import { useMessageHistory } from '@/features/account/hooks/useMessageHistory';
import { useVisualViewport } from '@/features/account/hooks/useVisualViewport';
import { AppointmentStatus, type ConversationMessage } from '@dwell/types';
import { useLandlord } from './components/LandlordProvider';
import { PageHeading } from './components/DashboardUI';
import { LoadingState } from '@/components/ui/LoadingState';

export function MessagesView() {
  const {
    threads,
    threadsLoading,
    connectionStatus,
    setThreads,
    listings,
    markThreadRead,
    refreshThreads,
  } = useLandlord();
  const { session } = useSession();
  const sessionId = session?.id;
  const searchParams = useSearchParams();
  const selectedId = searchParams.get('conversation');
  const requestedFilter = searchParams.get('status');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<MessageFilter>(
    requestedFilter === 'unread' ? requestedFilter : 'all',
  );
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState('');
  const [sending, setSending] = useState(false);
  const sendingRef = useRef(false);
  const pendingSends = useRef(new Map<string, { text: string; id: string }>());
  const readIds = new Set(threads.filter((thread) => !thread.unread).map((thread) => thread.id));

  function mapViewingItem(
    v: NonNullable<(typeof threads)[number]['viewing']>,
    thread: (typeof threads)[number],
  ) {
    return {
      id: v.id,
      roomId: thread.listingId || thread.roomId,
      listingId: thread.listingId || thread.roomId,
      physicalRoomId: thread.physicalRoomId,
      proposedById: v.proposedById,
      version: v.version,
      communicationStatus: v.status,
      note: v.note,
      createdAt: v.createdAt,
      scheduledAt: v.scheduledAt,
      status: v.status as AppointmentStatus,
      ownerName: thread.name,
      ownerRoleLabel: 'Người thuê' as const,
      timeLabel: new Intl.DateTimeFormat('vi-VN', {
        timeZone: 'Asia/Ho_Chi_Minh',
        dateStyle: 'full',
        timeStyle: 'short',
      }).format(new Date(v.scheduledAt)),
      ...(v.status === 'RESCHEDULE_PROPOSED'
        ? {
            proposedChange: {
              originalTimeLabel: '',
              proposedTimeLabel: new Intl.DateTimeFormat('vi-VN', {
                timeZone: 'Asia/Ho_Chi_Minh',
                dateStyle: 'short',
                timeStyle: 'short',
              }).format(new Date(v.scheduledAt)),
            },
          }
        : {}),
    };
  }

  const contactThreads: ContactThread[] = threads.flatMap((thread) => {
    const managed = listings.find((item) => item.id === thread.roomId);
    const listing = thread.listing;
    if (!listing && !managed) return [];
    const last = thread.messages.at(-1);
    const rawViewings = thread.viewings?.length
      ? thread.viewings
      : thread.viewing
        ? [thread.viewing]
        : [];
    return [
      {
        id: thread.id,
        roomId: thread.roomId,
        ownerName: thread.name,
        ownerInitials: thread.initials,
        ownerRoleLabel: 'Người thuê',
        unread: thread.unread,
        unreadCount: thread.unreadCount,
        counterpartLastReadAt: thread.counterpartLastReadAt,
        lastMessageAt: thread.lastMessageAt,
        lastMessageFromSelf: thread.lastMessageFromSelf,
        needsReply: thread.needsReply ?? last?.sender === 'tenant',
        kind: 'message',
        timeLabel: last ? `${last.dayLabel} · ${last.timeLabel}` : 'Hội thoại mới',
        listTimeLabel: last?.timeLabel || 'Mới',
        content: thread.previewText || last?.text || 'Chưa có tin nhắn',
        messages: thread.messages,
        viewing: thread.viewing ? mapViewingItem(thread.viewing, thread) : undefined,
        viewings: rawViewings.map((v) => mapViewingItem(v, thread)),
        room: {
          id: thread.listingId || thread.roomId,
          title: listing?.title || managed!.room.title,
          basePriceMonthly: listing ? listing.basePriceMonthly : managed!.room.basePriceMonthly,
          priceLabel: listing ? listing.priceLabel : managed!.room.priceLabel,
          areaSqm: listing?.areaSqm || managed!.room.areaSqm,
          image: listing
            ? {
                src: listing.imageUrl || '/images/listing-placeholder.svg',
                alt: listing.imageAlt,
                credit: 'Chủ nhà cung cấp',
              }
            : managed!.room.image,
          property: managed?.room.property,
          locationLabel: listing?.locationLabel,
          isActive: listing?.isActive ?? managed?.state === 'published',
        },
      },
    ];
  });
  const selectedThread = selectedId
    ? contactThreads.find((thread) => thread.id === selectedId)
    : undefined;
  const activeId = selectedThread?.id || contactThreads[0]?.id || '';
  const activeThread = contactThreads.find((thread) => thread.id === activeId);
  const mobileOpen = Boolean(selectedThread);
  const viewport = useVisualViewport(mobileOpen);
  const unreadCount = threads.reduce(
    (total, thread) => total + (thread.unread ? (thread.unreadCount ?? 1) : 0),
    0,
  );

  useEffect(() => {
    if (!mobileOpen) return;
    const isBelowLg = window.matchMedia('(max-width: 1023px)').matches;
    if (!isBelowLg) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [mobileOpen]);

  useEffect(() => {
    const markVisibleRead = () => {
      if (
        !activeId ||
        !activeThread?.unread ||
        document.visibilityState !== 'visible' ||
        !document.hasFocus()
      )
        return;
      if (!mobileOpen && !window.matchMedia('(min-width: 1024px)').matches) return;
      markThreadRead(activeId);
      void markConversationRead(activeId).catch(() => undefined);
    };
    markVisibleRead();
    window.addEventListener('focus', markVisibleRead);
    document.addEventListener('visibilitychange', markVisibleRead);
    return () => {
      window.removeEventListener('focus', markVisibleRead);
      document.removeEventListener('visibilitychange', markVisibleRead);
    };
  }, [activeId, mobileOpen, activeThread?.unread, markThreadRead]);

  const applyMessagePage = useCallback(
    (messages: ConversationMessage[]) => {
      setThreads((current) =>
        current.map((thread) => {
          if (thread.id !== activeId) return thread;
          const merged = new Map(thread.messages.map((message) => [message.id, message]));
          for (const message of messages.filter((message) => message.type === 'TEXT')) {
            if (merged.has(message.id)) continue;
            merged.set(message.id, {
              id: message.id,
              sender: message.senderId === sessionId ? 'owner' : 'tenant',
              text: message.content,
              createdAt: message.createdAt,
              dayLabel: new Date(message.createdAt).toLocaleDateString('vi-VN'),
              timeLabel: new Date(message.createdAt).toLocaleTimeString('vi-VN', {
                hour: '2-digit',
                minute: '2-digit',
              }),
            });
          }
          return {
            ...thread,
            messages: [...merged.values()].sort(
              (a, b) =>
                (a.createdAt || '').localeCompare(b.createdAt || '') || a.id.localeCompare(b.id),
            ),
          };
        }),
      );
    },
    [activeId, sessionId, setThreads],
  );
  const history = useMessageHistory(threadsLoading ? '' : activeId, applyMessagePage);

  function select(id: string) {
    const url = new URL(window.location.href);
    url.searchParams.set('conversation', id);
    window.history.replaceState(null, '', url.pathname + url.search);
    markThreadRead(id);
    void markConversationRead(id).catch(() => undefined);
    setFeedback('');
  }

  function back() {
    const url = new URL(window.location.href);
    url.searchParams.delete('conversation');
    window.history.replaceState(null, '', url.pathname + url.search);
  }

  function changeFilter(value: MessageFilter) {
    setFilter(value);
    const url = new URL(window.location.href);
    if (value === 'all') url.searchParams.delete('status');
    else url.searchParams.set('status', value);
    window.history.replaceState(null, '', url.pathname + url.search);
  }

  async function send() {
    const text = drafts[activeId]?.trim();
    if (!text || !activeThread) return;
    if (sendingRef.current) return;
    sendingRef.current = true;
    setFeedback('');
    setSending(true);
    const attempt = pendingSends.current.get(activeId);
    const clientMessageId = attempt?.text === text ? attempt.id : crypto.randomUUID();
    pendingSends.current.set(activeId, { text, id: clientMessageId });
    try {
      const saved = await sendMessage(activeId, text, clientMessageId);
      pendingSends.current.delete(activeId);
      setThreads((current) =>
        current.map((thread) =>
          thread.id === activeId
            ? {
                ...thread,
                previewText: `Bạn: ${saved.content}`,
                lastMessageAt: saved.createdAt,
                lastMessageFromSelf: true,
                messages: thread.messages.some((message) => message.id === saved.id)
                  ? thread.messages
                  : [
                      ...thread.messages,
                      {
                        id: saved.id,
                        sender: 'owner',
                        text: saved.content,
                        createdAt: saved.createdAt,
                        dayLabel: new Date(saved.createdAt).toLocaleDateString('vi-VN'),
                        timeLabel: new Date(saved.createdAt).toLocaleTimeString('vi-VN', {
                          hour: '2-digit',
                          minute: '2-digit',
                        }),
                      },
                    ],
              }
            : thread,
        ),
      );
      setDrafts((current) => ({
        ...current,
        [activeId]: current[activeId]?.trim() === text ? '' : current[activeId] || '',
      }));
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : 'Không thể gửi tin nhắn.');
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  }

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <PageHeading
          title="Tin nhắn liên hệ"
          description="Trao đổi với người quan tâm đến từng tin đăng của bạn."
        />
        {threadsLoading ? (
          <p role="status" className="hidden text-sm text-muted sm:block">
            Đang tải hội thoại…
          </p>
        ) : (
          <p role="status" className="hidden text-sm text-muted sm:block">
            <strong className="font-medium text-navy">{threads.length}</strong> hội thoại
            <span className="mx-2 text-border" aria-hidden="true">
              |
            </span>
            <strong className="font-medium text-navy">{unreadCount}</strong> chưa đọc
          </p>
        )}
      </div>
      <div className="message-inbox mt-3 grid overflow-hidden rounded-xl border border-border bg-white sm:mt-5 lg:grid-cols-[minmax(280px,34%)_minmax(0,1fr)]">
        <div
          className={`${mobileOpen ? 'hidden lg:flex' : 'flex'} min-h-0 min-w-0 flex-col lg:border-r lg:border-border`}
        >
          <ConversationList
            threads={contactThreads}
            activeId={activeId}
            readIds={readIds}
            query={query}
            filter={filter}
            onQueryChange={setQuery}
            onFilterChange={changeFilter}
            onSelect={select}
            audience="landlord"
            loading={threadsLoading}
          />
        </div>
        <div
          className={`${mobileOpen ? 'fixed inset-x-0 z-[9990] flex bg-white lg:static lg:z-auto lg:h-auto' : 'hidden lg:flex'} min-h-0 min-w-0 flex-col`}
          style={
            mobileOpen
              ? viewport.height > 0
                ? { top: `${viewport.top}px`, height: `${viewport.height}px` }
                : { top: 0, height: '100dvh' }
              : undefined
          }
        >
          {threadsLoading ? (
            <LoadingState label="Đang tải nội dung hội thoại…" className="flex-1" />
          ) : activeThread ? (
            <ConversationPanel
              thread={activeThread}
              history={history}
              connectionStatus={connectionStatus}
              mobileOpen={mobileOpen}
              isKeyboardOpen={viewport.isKeyboardOpen}
              draft={drafts[activeId] || ''}
              onDraftChange={(value) => setDrafts((current) => ({ ...current, [activeId]: value }))}
              onSend={send}
              onBack={back}
              audience="landlord"
              sending={sending}
              onConversationsRefresh={refreshThreads}
              onAppointmentProposed={(newAppointment) => {
                setThreads((current) =>
                  current.map((t) => {
                    if (t.id !== activeId) return t;
                    const prevList = t.viewings ?? (t.viewing ? [t.viewing] : []);
                    return {
                      ...t,
                      viewing: newAppointment,
                      viewings: [
                        ...prevList.filter((v) => v.id !== newAppointment.id),
                        newAppointment,
                      ],
                    };
                  }),
                );
              }}
            />
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center text-muted">
              <MessageSquare size={32} />
              <p>Chọn một hội thoại để bắt đầu.</p>
            </div>
          )}
        </div>
      </div>
      {feedback && <Alert className="mt-3">{feedback}</Alert>}
    </>
  );
}
