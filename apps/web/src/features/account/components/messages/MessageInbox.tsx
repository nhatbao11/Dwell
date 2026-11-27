'use client';

import { Alert } from '@/components/ui/Alert';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { MessageSquare } from '@/components/ui/icons';
import { contactMessagesHref } from '@/lib/routes';
import type { ContactThread } from '../../types';
import { useReadConversations } from '../../hooks/useReadConversations';
import { ConversationList, type MessageFilter } from './ConversationList';
import { ConversationPanel } from './ConversationPanel';
import { useSession } from '@/lib/auth-session';
import { useToast } from '@/components/providers/ToastProvider';
import { LoadingState } from '@/components/ui/LoadingState';
import {
  AppointmentStatus,
  PropertyType,
  type ConversationMessage,
  type ConversationSummary,
  type ViewingAppointment,
} from '@dwell/types';
import {
  getConversations,
  markConversationRead,
  sendMessage,
} from '../../data/communications.client';
import { useLiveCommunications } from '../../hooks/useLiveCommunications';
import { useMessageHistory } from '../../hooks/useMessageHistory';
import { useVisualViewport } from '../../hooks/useVisualViewport';
import { appointmentEventPreview } from './appointment-event-preview';

function toContactMessage(message: ConversationMessage, currentUserId?: string) {
  return {
    id: message.id,
    sender: message.senderId === currentUserId ? ('tenant' as const) : ('owner' as const),
    text: message.content,
    createdAt: message.createdAt,
    dayLabel: new Date(message.createdAt).toLocaleDateString('vi-VN'),
    timeLabel: new Date(message.createdAt).toLocaleTimeString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
    }),
  };
}

function toViewing(appointment: ViewingAppointment, conversation: ConversationSummary) {
  return {
    id: appointment.id,
    roomId: appointment.listingId,
    listingId: appointment.listingId,
    physicalRoomId: appointment.roomId,
    proposedById: appointment.proposedById,
    version: appointment.version,
    communicationStatus: appointment.status,
    note: appointment.note,
    createdAt: appointment.createdAt,
    scheduledAt: appointment.scheduledAt,
    status: appointment.status as AppointmentStatus,
    ownerName: conversation.counterpart.fullName,
    ownerRoleLabel: conversation.counterpart.roleLabel,
    timeLabel: new Intl.DateTimeFormat('vi-VN', {
      timeZone: 'Asia/Ho_Chi_Minh',
      dateStyle: 'full',
      timeStyle: 'short',
    }).format(new Date(appointment.scheduledAt)),
    ...(appointment.status === 'RESCHEDULE_PROPOSED'
      ? {
          proposedChange: {
            originalTimeLabel: '',
            proposedTimeLabel: new Intl.DateTimeFormat('vi-VN', {
              timeZone: 'Asia/Ho_Chi_Minh',
              dateStyle: 'short',
              timeStyle: 'short',
            }).format(new Date(appointment.scheduledAt)),
          },
        }
      : {}),
  };
}

export function MessageInbox({ initialThreads }: { initialThreads: ContactThread[] }) {
  const searchParams = useSearchParams();
  const { session } = useSession();
  const { notify } = useToast();
  const [threads, setThreads] = useState(initialThreads);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const { readIds, markRead, markUnread } = useReadConversations();

  // Stable refresh — truyền được xuống các con
  const refresh = useCallback(async () => {
    const conversations = await getConversations({ cache: false });
    conversations.forEach((conversation) => {
      if (conversation.unreadCount > 0) {
        markUnread(conversation.id);
      } else {
        markRead(conversation.id);
      }
    });
    setThreads((current) => {
      const existingById = new Map(current.map((thread) => [thread.id, thread]));
      return conversations.map((conversation) => {
        const existing = existingById.get(conversation.id);
        const last = conversation.lastMessage;
        return {
          id: conversation.id,
          roomId: conversation.listingId,
          room: {
            id: conversation.listing.id,
            title: conversation.listing.title,
            basePriceMonthly: conversation.listing.basePriceMonthly,
            priceLabel: conversation.listing.priceLabel,
            areaSqm: conversation.listing.areaSqm,
            locationLabel: conversation.listing.locationLabel,
            isActive: conversation.listing.isActive,
            image: {
              src: conversation.listing.imageUrl || '/images/listing-placeholder.svg',
              alt: conversation.listing.imageAlt,
              credit: 'Chủ nhà cung cấp',
            },
            property: {
              propertyType: PropertyType.BOARDING_HOUSE,
              province: '',
              district: '',
              ward: '',
            },
          },
          ownerName: conversation.counterpart.fullName,
          ownerRoleLabel: conversation.counterpart.roleLabel,
          ownerInitials: conversation.counterpart.fullName
            .split(/\s+/)
            .slice(-2)
            .map((part) => part[0])
            .join('')
            .toUpperCase(),
          unread: conversation.unreadCount > 0,
          unreadCount: conversation.unreadCount,
          counterpartLastReadAt: conversation.counterpartLastReadAt,
          lastMessageAt: last?.createdAt,
          lastMessageFromSelf: last ? last.senderId === session?.id : undefined,
          needsReply: Boolean(last && last.senderId !== session?.id),
          kind: 'message' as const,
          timeLabel: last ? new Date(last.createdAt).toLocaleString('vi-VN') : 'Hội thoại mới',
          content: appointmentEventPreview(last, session?.id, conversation.counterpart.fullName),
          listTimeLabel: last
            ? new Date(last.createdAt).toLocaleTimeString('vi-VN', {
                hour: '2-digit',
                minute: '2-digit',
              })
            : 'Mới',
          messages:
            last?.type === 'TEXT'
              ? [
                  ...(existing?.messages ?? []).filter((item) => item.id !== last.id),
                  existing?.messages.find((item) => item.id === last.id) ??
                    toContactMessage(last, session?.id),
                ].sort(
                  (a, b) =>
                    (a.createdAt || '').localeCompare(b.createdAt || '') ||
                    a.id.localeCompare(b.id),
                )
              : (existing?.messages ?? []),
          viewing: conversation.latestAppointment
            ? toViewing(conversation.latestAppointment, conversation)
            : undefined,
          viewings: [
            ...(
              conversation.appointments ??
              (conversation.latestAppointment ? [conversation.latestAppointment] : [])
            ).map((apt) => toViewing(apt, conversation)),
            ...(existing?.viewings ?? (existing?.viewing ? [existing.viewing] : [])).filter(
              (local) =>
                !(conversation.appointments ?? []).some((remote) => remote.id === local.id) &&
                conversation.latestAppointment?.id !== local.id,
            ),
          ],
        };
      });
    });
    setLoading(false);
    setLoadError('');
  }, [session?.id, markRead, markUnread]);

  const selectedIds = searchParams.getAll('conversation');
  const selectedThread =
    selectedIds.length === 1 ? threads.find((thread) => thread.id === selectedIds[0]) : undefined;
  const activeId = selectedThread?.id || threads[0]?.id || '';
  const mobileOpen = Boolean(selectedThread);
  const viewport = useVisualViewport(mobileOpen);

  const receiveMessage = (message: ConversationMessage) => {
    if (message.type !== 'TEXT') {
      void refresh().catch(() => undefined);
      return;
    }
    const isIncoming = message.senderId !== session?.id;
    const isDesktop =
      typeof window !== 'undefined' && window.matchMedia('(min-width: 1024px)').matches;
    const urlConversationId =
      typeof window !== 'undefined'
        ? new URLSearchParams(window.location.search).get('conversation')
        : null;
    const isActivelyViewing =
      document.visibilityState === 'visible' &&
      document.hasFocus() &&
      (isDesktop
        ? message.conversationId === (urlConversationId || activeId)
        : message.conversationId === urlConversationId);

    if (isIncoming && !isActivelyViewing) {
      markUnread(message.conversationId);
    } else if (isIncoming && isActivelyViewing) {
      markRead(message.conversationId);
      void markConversationRead(message.conversationId).catch(() => undefined);
    }

    const conversationExists = threads.some((thread) => thread.id === message.conversationId);
    setThreads((current) =>
      current.map((thread) => {
        if (
          thread.id !== message.conversationId ||
          thread.messages.some((item) => item.id === message.id)
        )
          return thread;
        const nextMsg = {
          ...toContactMessage(message, session?.id),
          isNew: isIncoming,
        };
        const isUnreadNow = isIncoming && !isActivelyViewing;
        return {
          ...thread,
          unread: isUnreadNow,
          unreadCount: isUnreadNow ? (thread.unreadCount || 0) + 1 : 0,
          needsReply: isIncoming,
          listTimeLabel: new Date(message.createdAt).toLocaleTimeString('vi-VN', {
            hour: '2-digit',
            minute: '2-digit',
          }),
          content: message.senderId === session?.id ? `Bạn: ${message.content}` : message.content,
          lastMessageAt: message.createdAt,
          lastMessageFromSelf: message.senderId === session?.id,
          messages: thread.messages.some((item) => item.id === message.id)
            ? thread.messages
            : [...thread.messages, nextMsg],
        };
      }),
    );
    if (isIncoming && !isActivelyViewing) {
      notify({
        id: `msg-${message.id}`,
        message: 'Bạn có tin nhắn mới.',
        tone: 'info',
      });
    }
    if (!conversationExists) void refresh().catch(() => undefined);
  };
  const receiveAppointment = (appointment: ViewingAppointment) => {
    // Chỉ toast khi là sự kiện từ bên kia (không phải mình tạo)
    if (appointment.updatedById && appointment.updatedById !== session?.id)
      notify({
        id: `appointment-${appointment.id}-${appointment.version}`,
        message:
          appointment.status === 'CONFIRMED'
            ? 'Chủ nhà đã xác nhận lịch.'
            : appointment.status === 'DECLINED'
              ? 'Chủ nhà đã từ chối lịch.'
              : appointment.status === 'CANCELLED'
                ? 'Chủ nhà đã hủy lịch.'
                : appointment.status === 'RESCHEDULE_PROPOSED'
                  ? 'Chủ nhà đề xuất đổi giờ.'
                  : 'Chủ nhà đã cập nhật lịch.',
        tone: ['DECLINED', 'CANCELLED'].includes(appointment.status) ? 'warning' : 'info',
      });
    void refresh().catch(() => undefined);
  };

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<MessageFilter>('all');
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState('');
  const [sending, setSending] = useState(false);
  const sendingRef = useRef(false);
  const pendingSends = useRef(new Map<string, { text: string; id: string }>());

  useEffect(() => {
    if (!mobileOpen) return;
    const mql = window.matchMedia('(max-width: 1023px)');
    if (!mql.matches) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [mobileOpen]);
  const applyMessagePage = useCallback(
    (messages: ConversationMessage[]) => {
      setThreads((current) =>
        current.map((thread) => {
          if (thread.id !== activeId) return thread;
          const merged = new Map(thread.messages.map((message) => [message.id, message]));
          for (const message of messages.filter((message) => message.type === 'TEXT'))
            if (!merged.has(message.id))
              merged.set(message.id, toContactMessage(message, session?.id));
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
    [activeId, session?.id],
  );
  const history = useMessageHistory(activeId, applyMessagePage);
  const connectionStatus = useLiveCommunications({
    userId: session?.id,
    onMessage: receiveMessage,
    onAppointment: receiveAppointment,
    onSync: async () => {
      try {
        await refresh();
        await history.refresh();
      } catch (error) {
        setLoading(false);
        setLoadError(error instanceof Error ? error.message : 'Không tải được hội thoại.');
      }
    },
  });
  const thread = threads.find((item) => item.id === activeId);
  useEffect(() => {
    const markVisibleRead = () => {
      if (
        !activeId ||
        !thread?.unread ||
        document.visibilityState !== 'visible' ||
        !document.hasFocus()
      )
        return;
      if (!mobileOpen && !window.matchMedia('(min-width: 1024px)').matches) return;
      markRead(activeId);
      setThreads((current) =>
        current.map((item) =>
          item.id === activeId ? { ...item, unread: false, unreadCount: 0 } : item,
        ),
      );
      void markConversationRead(activeId).catch(() => undefined);
    };
    markVisibleRead();
    window.addEventListener('focus', markVisibleRead);
    document.addEventListener('visibilitychange', markVisibleRead);
    return () => {
      window.removeEventListener('focus', markVisibleRead);
      document.removeEventListener('visibilitychange', markVisibleRead);
    };
  }, [activeId, mobileOpen, thread?.unread, markRead]);
  const unreadCount = threads.reduce(
    (total, item) => total + (item.unread && !readIds.has(item.id) ? (item.unreadCount ?? 1) : 0),
    0,
  );
  function select(id: string) {
    setFeedback('');
    markRead(id);
    setThreads((current) =>
      current.map((item) =>
        item.id === id && item.unread ? { ...item, unread: false, unreadCount: 0 } : item,
      ),
    );
    void markConversationRead(id).catch(() => undefined);
    window.history.replaceState(null, '', contactMessagesHref(id));
  }
  function back() {
    window.history.replaceState(null, '', contactMessagesHref());
  }
  async function send() {
    const text = drafts[activeId]?.trim();
    if (!text || !thread) return;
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
      const timeLabel = new Intl.DateTimeFormat('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'Asia/Ho_Chi_Minh',
      }).format(new Date(saved.createdAt));
      setThreads((current) =>
        current.map((item) =>
          item.id === activeId
            ? {
                ...item,
                content: `Bạn: ${saved.content}`,
                lastMessageAt: saved.createdAt,
                lastMessageFromSelf: true,
                messages: item.messages.some((message) => message.id === saved.id)
                  ? item.messages
                  : [
                      ...item.messages,
                      {
                        id: saved.id,
                        sender: 'tenant',
                        text: saved.content,
                        createdAt: saved.createdAt,
                        dayLabel: new Date(saved.createdAt).toLocaleDateString('vi-VN'),
                        timeLabel,
                      },
                    ],
              }
            : item,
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
        <div>
          <h1 className="section-title">Tin nhắn liên hệ</h1>
          <p className="mt-2 hidden text-body text-muted sm:block">
            Trao đổi với người đăng về từng căn nhà bạn quan tâm.
          </p>
        </div>
        {loading ? (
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
            threads={threads}
            activeId={activeId}
            readIds={readIds}
            query={query}
            filter={filter}
            onQueryChange={setQuery}
            onFilterChange={setFilter}
            onSelect={select}
            loading={loading}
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
          {loading ? (
            <LoadingState label="Đang tải nội dung hội thoại…" className="flex-1" />
          ) : thread ? (
            <ConversationPanel
              thread={thread}
              history={history}
              connectionStatus={connectionStatus}
              mobileOpen={mobileOpen}
              isKeyboardOpen={viewport.isKeyboardOpen}
              draft={drafts[activeId] || ''}
              onDraftChange={(value) => setDrafts((current) => ({ ...current, [activeId]: value }))}
              onSend={send}
              onBack={back}
              sending={sending}
              onConversationsRefresh={refresh}
              onAppointmentProposed={(newAppointment) => {
                setThreads((current) =>
                  current.map((t) => {
                    if (t.id !== activeId) return t;
                    const createdViewing = {
                      id: newAppointment.id,
                      roomId: newAppointment.listingId,
                      listingId: newAppointment.listingId,
                      physicalRoomId: newAppointment.roomId,
                      proposedById: newAppointment.proposedById,
                      version: newAppointment.version,
                      communicationStatus: newAppointment.status,
                      note: newAppointment.note,
                      createdAt: newAppointment.createdAt || new Date().toISOString(),
                      scheduledAt: newAppointment.scheduledAt,
                      status: newAppointment.status as AppointmentStatus,
                      ownerName: t.ownerName,
                      ownerRoleLabel: t.ownerRoleLabel,
                      timeLabel: new Intl.DateTimeFormat('vi-VN', {
                        timeZone: 'Asia/Ho_Chi_Minh',
                        dateStyle: 'full',
                        timeStyle: 'short',
                      }).format(new Date(newAppointment.scheduledAt)),
                    };
                    const prevViewings = t.viewings ?? (t.viewing ? [t.viewing] : []);
                    return {
                      ...t,
                      viewing: createdViewing,
                      viewings: [
                        ...prevViewings.filter((v) => v.id !== createdViewing.id),
                        createdViewing,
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
      {loadError && (
        <Alert tone="error" className="mt-3">
          {loadError}
        </Alert>
      )}
      {feedback && <Alert className="mt-3">{feedback}</Alert>}
    </>
  );
}
