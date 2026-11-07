'use client';

import { Alert } from '@/components/ui/Alert';

import { useEffect, useState } from 'react';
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
  connectCommunications,
  getConversations,
  getMessages,
  markConversationRead,
  sendMessage,
} from '../../data/communications.client';

function toContactMessage(message: ConversationMessage, currentUserId?: string) {
  return {
    id: message.id,
    sender: message.senderId === currentUserId ? ('tenant' as const) : ('owner' as const),
    text: message.content,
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
    scheduledAt: appointment.scheduledAt,
    status:
      appointment.status === 'RESCHEDULE_PROPOSED'
        ? AppointmentStatus.PENDING
        : appointment.status === 'DECLINED'
          ? AppointmentStatus.CANCELLED
          : (appointment.status as AppointmentStatus),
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
  useEffect(() => {
    let active = true;
    async function refresh() {
      const conversations = await getConversations();
      if (active) {
        setThreads((current) =>
          conversations.map((conversation) => {
            const existing = current.find((thread) => thread.id === conversation.id);
            const last = conversation.lastMessage;
            return {
              id: conversation.id,
              roomId: conversation.listingId,
              room: {
                id: conversation.listing.id,
                title: conversation.listing.title,
                basePriceMonthly: conversation.listing.basePriceMonthly,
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
              needsReply: Boolean(last && last.senderId !== session?.id),
              kind: 'message' as const,
              timeLabel: last ? new Date(last.createdAt).toLocaleString('vi-VN') : 'Hội thoại mới',
              content: last?.content || 'Chưa có tin nhắn',
              listTimeLabel: last
                ? new Date(last.createdAt).toLocaleTimeString('vi-VN', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })
                : 'Mới',
              messages: existing?.messages.length
                ? existing.messages
                : last
                  ? [toContactMessage(last, session?.id)]
                  : [],
              viewing: conversation.latestAppointment
                ? toViewing(conversation.latestAppointment, conversation)
                : undefined,
            };
          }),
        );
        setLoading(false);
        setLoadError('');
      }
    }
    void refresh().catch((error: unknown) => {
      if (active) {
        setLoading(false);
        setLoadError(error instanceof Error ? error.message : 'Không tải được hội thoại.');
      }
    });
    let socket: Awaited<ReturnType<typeof connectCommunications>> | undefined;
    void connectCommunications()
      .then((connected) => {
        if (!active) return connected.disconnect();
        socket = connected;
        connected.on('message.created', (message: ConversationMessage) => {
          if (message.type !== 'TEXT') return;
          if (message.senderId !== session?.id) markUnread(message.conversationId);
          let conversationExists = false;
          setThreads((current) =>
            current.map((thread) => {
              if (thread.id !== message.conversationId) return thread;
              conversationExists = true;
              return {
                ...thread,
                unread: message.senderId !== session?.id,
                messages: thread.messages.some((item) => item.id === message.id)
                  ? thread.messages
                  : [...thread.messages, toContactMessage(message, session?.id)],
              };
            }),
          );
          if (!conversationExists) void refresh().catch(() => undefined);
        });
        const updateAppointment = (appointment: ViewingAppointment) => {
          if (appointment.updatedById && appointment.updatedById !== session?.id)
            notify({
              id: `appointment-${appointment.id}-${appointment.version}`,
              message:
                appointment.status === 'CONFIRMED'
                  ? 'Chủ nhà đã xác nhận lịch xem phòng.'
                  : appointment.status === 'DECLINED'
                    ? 'Chủ nhà đã từ chối đề xuất lịch.'
                    : appointment.status === 'CANCELLED'
                      ? 'Chủ nhà đã hủy lịch xem phòng.'
                      : 'Chủ nhà vừa cập nhật lịch xem phòng.',
              tone: appointment.status === 'DECLINED' ? 'warning' : 'info',
            });
          void refresh().catch(() => undefined);
        };
        connected.on('appointment.created', updateAppointment);
        connected.on('appointment.updated', updateAppointment);
      })
      .catch(() => undefined);
    return () => {
      active = false;
      socket?.disconnect();
    };
  }, [session?.id, notify, markUnread]);
  const selectedIds = searchParams.getAll('conversation');
  const selectedThread =
    selectedIds.length === 1 ? threads.find((thread) => thread.id === selectedIds[0]) : undefined;
  const activeId = selectedThread?.id || threads[0]?.id || '';
  const mobileOpen = Boolean(selectedThread);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<MessageFilter>('all');
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState('');
  const [sending, setSending] = useState(false);
  useEffect(() => {
    if (!activeId) return;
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
                    .map((message) => toContactMessage(message, session?.id)),
                }
              : thread,
          ),
        );
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [activeId, session?.id]);
  const thread = threads.find((item) => item.id === activeId);
  useEffect(() => {
    if (!activeId || !thread?.unread) return;
    markRead(activeId);
    void markConversationRead(activeId).catch(() => undefined);
  }, [activeId, thread?.unread, markRead]);
  const unreadCount = threads.filter((item) => item.unread && !readIds.has(item.id)).length;
  function select(id: string) {
    setFeedback('');
    markRead(id);
    void markConversationRead(id).catch(() => undefined);
    window.history.replaceState(null, '', contactMessagesHref(id));
  }
  function back() {
    window.history.replaceState(null, '', contactMessagesHref());
  }
  async function send() {
    const text = drafts[activeId]?.trim();
    if (!text || !thread) return;
    setFeedback('');
    setSending(true);
    try {
      const saved = await sendMessage(activeId, text);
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
                messages: item.messages.some((message) => message.id === saved.id)
                  ? item.messages
                  : [
                      ...item.messages,
                      {
                        id: saved.id,
                        sender: 'tenant',
                        text: saved.content,
                        dayLabel: new Date(saved.createdAt).toLocaleDateString('vi-VN'),
                        timeLabel,
                      },
                    ],
              }
            : item,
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
        <div>
          <h1 className="section-title">Tin nhắn liên hệ</h1>
          <p className="mt-2 text-body text-muted">
            Trao đổi với người đăng về từng căn nhà bạn quan tâm.
          </p>
        </div>
        {loading ? (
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
          className={`${mobileOpen ? 'fixed inset-0 z-40 flex bg-white lg:static lg:z-auto' : 'hidden lg:flex'} min-h-0 min-w-0 flex-col`}
        >
          {loading ? (
            <LoadingState label="Đang tải nội dung hội thoại…" className="flex-1" />
          ) : thread ? (
            <ConversationPanel
              thread={thread}
              mobileOpen={mobileOpen}
              draft={drafts[activeId] || ''}
              onDraftChange={(value) => setDrafts((current) => ({ ...current, [activeId]: value }))}
              onSend={send}
              onBack={back}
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
      {loadError && (
        <Alert tone="error" className="mt-3">
          {loadError}
        </Alert>
      )}
      {feedback && <Alert className="mt-3">{feedback}</Alert>}
    </>
  );
}
