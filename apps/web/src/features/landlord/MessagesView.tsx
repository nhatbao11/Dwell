'use client';

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Alert } from '@/components/ui/Alert';
import { MessageSquare } from '@/components/ui/icons';
import {
  ConversationList,
  type MessageFilter,
} from '@/features/account/components/messages/ConversationList';
import { ConversationPanel } from '@/features/account/components/messages/ConversationPanel';
import {
  getMessages,
  markConversationRead,
  sendMessage,
} from '@/features/account/data/communications.client';
import type { ContactThread } from '@/features/account/types';
import { useSession } from '@/lib/auth-session';
import { AppointmentStatus } from '@dwell/types';
import { useLandlord } from './components/LandlordProvider';
import { PageHeading } from './components/DashboardUI';
import { LoadingState } from '@/components/ui/LoadingState';

export function MessagesView() {
  const { threads, threadsLoading, setThreads, listings, markThreadRead } = useLandlord();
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
  const readIds = new Set(threads.filter((thread) => !thread.unread).map((thread) => thread.id));
  const contactThreads: ContactThread[] = threads.flatMap((thread) => {
    const managed = listings.find((item) => item.id === thread.roomId);
    const listing = thread.listing;
    if (!listing && !managed) return [];
    const last = thread.messages.at(-1);
    return [
      {
        id: thread.id,
        roomId: thread.roomId,
        ownerName: thread.name,
        ownerInitials: thread.initials,
        ownerRoleLabel: 'Người thuê',
        unread: thread.unread,
        needsReply: last?.sender === 'tenant',
        kind: 'message',
        timeLabel: last ? `${last.dayLabel} · ${last.timeLabel}` : 'Hội thoại mới',
        listTimeLabel: last?.timeLabel || 'Mới',
        content: last?.text || 'Chưa có tin nhắn',
        messages: thread.messages,
        viewing: thread.viewing
          ? {
              id: thread.viewing.id,
              roomId: thread.listingId || thread.roomId,
              listingId: thread.listingId || thread.roomId,
              physicalRoomId: thread.physicalRoomId,
              proposedById: thread.viewing.proposedById,
              version: thread.viewing.version,
              communicationStatus: thread.viewing.status,
              note: thread.viewing.note,
              scheduledAt: thread.viewing.scheduledAt,
              status:
                thread.viewing.status === 'RESCHEDULE_PROPOSED'
                  ? AppointmentStatus.PENDING
                  : thread.viewing.status === 'DECLINED'
                    ? AppointmentStatus.CANCELLED
                    : (thread.viewing.status as AppointmentStatus),
              ownerName: thread.name,
              ownerRoleLabel: 'Người thuê',
              timeLabel: new Intl.DateTimeFormat('vi-VN', {
                timeZone: 'Asia/Ho_Chi_Minh',
                dateStyle: 'full',
                timeStyle: 'short',
              }).format(new Date(thread.viewing.scheduledAt)),
              ...(thread.viewing.status === 'RESCHEDULE_PROPOSED'
                ? {
                    proposedChange: {
                      originalTimeLabel: '',
                      proposedTimeLabel: new Intl.DateTimeFormat('vi-VN', {
                        timeZone: 'Asia/Ho_Chi_Minh',
                        dateStyle: 'short',
                        timeStyle: 'short',
                      }).format(new Date(thread.viewing.scheduledAt)),
                    },
                  }
                : {}),
            }
          : undefined,
        room: {
          id: thread.listingId || thread.roomId,
          title: listing?.title || managed!.room.title,
          basePriceMonthly: listing?.basePriceMonthly || managed!.room.basePriceMonthly,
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
  const unreadCount = threads.filter((thread) => thread.unread).length;

  useEffect(() => {
    if (!activeId || !activeThread?.unread) return;
    markThreadRead(activeId);
    void markConversationRead(activeId).catch(() => undefined);
  }, [activeId, activeThread?.unread, markThreadRead]);

  useEffect(() => {
    if (!activeId || !sessionId) return;
    let active = true;
    void getMessages(activeId)
      .then((messages) => {
        if (!active) return;
        setThreads((current) =>
          current.map((thread) =>
            thread.id === activeId
              ? {
                  ...thread,
                  messages: messages
                    .filter((message) => message.type === 'TEXT')
                    .map((message) => ({
                      id: message.id,
                      sender: message.senderId === sessionId ? 'owner' : 'tenant',
                      text: message.content,
                      dayLabel: new Date(message.createdAt).toLocaleDateString('vi-VN'),
                      timeLabel: new Date(message.createdAt).toLocaleTimeString('vi-VN', {
                        hour: '2-digit',
                        minute: '2-digit',
                      }),
                    })),
                }
              : thread,
          ),
        );
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [activeId, sessionId, setThreads]);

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
    setFeedback('');
    setSending(true);
    try {
      const saved = await sendMessage(activeId, text);
      setThreads((current) =>
        current.map((thread) =>
          thread.id === activeId
            ? {
                ...thread,
                messages: thread.messages.some((message) => message.id === saved.id)
                  ? thread.messages
                  : [
                      ...thread.messages,
                      {
                        id: saved.id,
                        sender: 'owner',
                        text: saved.content,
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
      setDrafts((current) => ({ ...current, [activeId]: '' }));
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : 'Không thể gửi tin nhắn.');
    } finally {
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
          <p role="status" className="text-sm text-muted">
            Đang tải hội thoại…
          </p>
        ) : (
          <p role="status" className="text-sm text-muted">
            <strong className="font-medium text-navy">{threads.length}</strong> hội thoại
            <span className="mx-2 text-border" aria-hidden="true">
              |
            </span>
            <strong className="font-medium text-navy">{unreadCount}</strong> chưa đọc
          </p>
        )}
      </div>
      <div className="message-inbox mt-5 grid overflow-hidden rounded-xl border border-border bg-white lg:grid-cols-[minmax(280px,34%)_minmax(0,1fr)]">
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
          className={`${mobileOpen ? 'fixed inset-0 z-40 flex bg-white lg:static lg:z-auto' : 'hidden lg:flex'} min-h-0 min-w-0 flex-col`}
        >
          {threadsLoading ? (
            <LoadingState label="Đang tải nội dung hội thoại…" className="flex-1" />
          ) : activeThread ? (
            <ConversationPanel
              thread={activeThread}
              mobileOpen={mobileOpen}
              draft={drafts[activeId] || ''}
              onDraftChange={(value) => setDrafts((current) => ({ ...current, [activeId]: value }))}
              onSend={send}
              onBack={back}
              audience="landlord"
              sending={sending}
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
