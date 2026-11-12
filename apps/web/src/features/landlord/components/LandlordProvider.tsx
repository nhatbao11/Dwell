'use client';
import {
  createContext,
  useContext,
  useMemo,
  useRef,
  useEffect,
  useCallback,
  useState,
  type ReactNode,
} from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import type { PaginationMeta } from '@dwell/types';
import { useSession } from '@/lib/auth-session';
import { useToast } from '@/components/providers/ToastProvider';
import { ownerRequest } from '../data/listings.client';
import { managedListing } from '../data/listing-mapping';
import type { OwnerListing, ListingAccountSummary } from '@dwell/types';
import type { ConversationMessage, ViewingAppointment } from '@dwell/types';
import type { LandlordData, ManagedListing, LandlordThread } from '../types';
import {
  connectCommunications,
  getAppointments,
  getConversations,
} from '@/features/account/data/communications.client';
import { appointmentEventPreview } from '@/features/account/components/messages/appointment-event-preview';
interface PreviewContext extends LandlordData {
  loading: boolean;
  threadsLoading: boolean;
  appointments: ViewingAppointment[];
  listingMeta: PaginationMeta | null;
  refreshListings: () => void;
  refreshThreads: () => Promise<void>;
  error: string;
  accountSummary: ListingAccountSummary | null;
  trackMediaUrl: (url: string) => void;
  markThreadRead: (id: string) => void;
  setListings: React.Dispatch<React.SetStateAction<ManagedListing[]>>;
  setThreads: React.Dispatch<React.SetStateAction<LandlordThread[]>>;
}
const Context = createContext<PreviewContext | null>(null);
export function LandlordProvider({
  initial,
  children,
}: {
  initial: LandlordData;
  children: ReactNode;
}) {
  const urls = useRef<string[]>([]);
  useEffect(() => () => urls.current.forEach((url) => URL.revokeObjectURL(url)), []);
  const trackMediaUrl = useCallback((url: string) => {
    urls.current.push(url);
  }, []);
  const [listings, setListings] = useState(initial.listings);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [accountSummary, setAccountSummary] = useState<ListingAccountSummary | null>(null);
  const { session } = useSession();
  const { notify } = useToast();
  const sessionId = session?.id;
  const pathname = usePathname();
  const params = useSearchParams();
  const requestedState = pathname === '/landlord/listings' ? params.get('status') : 'all';
  const state = ['draft', 'pending', 'approved', 'published', 'hidden', 'expired'].includes(
    requestedState || '',
  )
    ? requestedState!
    : 'all';
  const requestedPage = pathname === '/landlord/listings' ? Number(params.get('page') || 1) : 1;
  const page =
    Number.isInteger(requestedPage) && requestedPage > 0 && requestedPage <= 100000
      ? requestedPage
      : 1;
  const limit = pathname === '/landlord/listings' ? 6 : 20;
  const [listingMeta, setListingMeta] = useState<PaginationMeta | null>(null);
  const [revision, setRevision] = useState(0);
  const [pollRevision, setPollRevision] = useState(0);
  const refreshListings = useCallback(() => setRevision((value) => value + 1), []);
  useEffect(() => {
    if (
      pathname !== '/landlord/listings' ||
      !listings.some((l) =>
        ['uploading', 'processing', 'pending'].includes(l.server?.moderationStatus || ''),
      )
    )
      return;
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') setPollRevision((v) => v + 1);
    }, 15000);
    return () => clearInterval(timer);
  }, [listings, pathname, refreshListings]);
  const isWizardRoute = pathname.startsWith('/landlord/listings/new');
  const isWizardEditing = isWizardRoute && Boolean(params.get('edit') || params.get('draft'));
  useEffect(() => {
    if (!sessionId) return;
    if (isWizardRoute && !isWizardEditing) {
      queueMicrotask(() => setLoading(false));
      return;
    }
    let active = true;
    const controller = new AbortController();
    // Defer updates so the previous render can finish before loading the next page.
    queueMicrotask(() => {
      if (active) setLoading(true);
    });
    ownerRequest<OwnerListing[]>(
      `?limit=${limit}&page=${page}&state=${state}`,
      'GET',
      undefined,
      controller.signal,
    )
      .then((result) => {
        if (active) {
          setListings((result.data || []).map(managedListing));
          setListingMeta(result.meta || null);
          setError('');
        }
      })
      .catch((cause) => {
        if (active) setError(cause instanceof Error ? cause.message : 'Không tải được tin đăng.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [sessionId, isWizardRoute, isWizardEditing, limit, page, state, revision, pollRevision]);
  useEffect(() => {
    if (!sessionId) return;
    let active = true;
    ownerRequest<ListingAccountSummary>('/summary')
      .then((r) => {
        if (active) setAccountSummary(r.data!);
      })
      .catch(() => {
        if (active) setAccountSummary(null);
      });
    return () => {
      active = false;
    };
  }, [sessionId, revision]);
  const [threads, setThreads] = useState<LandlordThread[]>(initial.threads);
  const [appointments, setAppointments] = useState<ViewingAppointment[]>(
    initial.appointments ?? [],
  );
  const [threadsLoading, setThreadsLoading] = useState(true);
  const refreshThreads = useCallback(async () => {
    if (!sessionId) return;
    try {
      const [conversations, rawAppointments] = await Promise.all([
        getConversations(),
        getAppointments(),
      ]);
      setAppointments(rawAppointments);
      setThreads((current) => {
        const existingById = new Map(current.map((thread) => [thread.id, thread]));
        return conversations.map((conversation) => {
          const existing = existingById.get(conversation.id);
          return {
            id: conversation.id,
            listingId: conversation.listingId,
            roomId: conversation.listingId,
            physicalRoomId: conversation.roomId,
            listing: conversation.listing,
            name: conversation.counterpart.fullName,
            initials: conversation.counterpart.fullName
              .split(/\s+/)
              .slice(-2)
              .map((part) => part[0])
              .join('')
              .toUpperCase(),
            unread: conversation.unreadCount > 0,
            unreadCount: conversation.unreadCount,
            needsReply: Boolean(
              conversation.lastMessage && conversation.lastMessage.senderId !== sessionId,
            ),
            lastMessageAt: conversation.lastMessage?.createdAt ?? conversation.lastMessageAt,
            previewText: appointmentEventPreview(
              conversation.lastMessage,
              sessionId,
              conversation.counterpart.fullName,
            ),
            messages:
              existing && existing.messages.length > 1
                ? existing.messages
                : conversation.lastMessage?.type === 'TEXT'
                  ? [
                      {
                        id: conversation.lastMessage.id,
                        sender:
                          conversation.lastMessage.senderId === sessionId
                            ? ('owner' as const)
                            : ('tenant' as const),
                        text: conversation.lastMessage.content,
                        createdAt: conversation.lastMessage.createdAt,
                        dayLabel: new Date(conversation.lastMessage.createdAt).toLocaleDateString(
                          'vi-VN',
                        ),
                        timeLabel: new Date(conversation.lastMessage.createdAt).toLocaleTimeString(
                          'vi-VN',
                          {
                            hour: '2-digit',
                            minute: '2-digit',
                          },
                        ),
                      },
                    ]
                  : [],
            viewing: conversation.latestAppointment,
            viewings: [
              ...(conversation.appointments ??
                (conversation.latestAppointment ? [conversation.latestAppointment] : [])),
              ...(existing?.viewings ?? (existing?.viewing ? [existing.viewing] : [])).filter(
                (local) =>
                  !(conversation.appointments ?? []).some((remote) => remote.id === local.id) &&
                  conversation.latestAppointment?.id !== local.id,
              ),
            ],
          };
        });
      });
    } finally {
      setThreadsLoading(false);
    }
  }, [sessionId, setThreads]);

  useEffect(() => {
    if (!sessionId || isWizardRoute) return;
    const currentUserId = sessionId;
    let active = true;
    function toLandlordMessage(message: ConversationMessage, uid: string) {
      return {
        id: message.id,
        sender: message.senderId === uid ? ('owner' as const) : ('tenant' as const),
        text: message.content,
        createdAt: message.createdAt,
        dayLabel: new Date(message.createdAt).toLocaleDateString('vi-VN'),
        timeLabel: new Date(message.createdAt).toLocaleTimeString('vi-VN', {
          hour: '2-digit',
          minute: '2-digit',
        }),
      };
    }
    void refreshThreads().catch(() => undefined);
    let socket: Awaited<ReturnType<typeof connectCommunications>> | undefined;
    void connectCommunications()
      .then((connected) => {
        if (!active) return connected.disconnect();
        socket = connected;
        connected.on('message.created', (message: ConversationMessage) => {
          if (message.type !== 'TEXT') {
            void refreshThreads().catch(() => undefined);
            return;
          }
          const isIncoming = message.senderId !== currentUserId;
          const isOnMessagesPage =
            typeof window !== 'undefined' &&
            window.location.pathname.startsWith('/landlord/messages');
          const isDesktop =
            typeof window !== 'undefined' && window.matchMedia('(min-width: 1024px)').matches;
          const urlConversationId =
            typeof window !== 'undefined'
              ? new URLSearchParams(window.location.search).get('conversation')
              : null;
          const isActivelyViewing =
            isOnMessagesPage &&
            message.conversationId === urlConversationId &&
            (isDesktop || Boolean(urlConversationId));

          let conversationExists = false;
          setThreads((current) =>
            current.map((thread) => {
              if (thread.id !== message.conversationId) return thread;
              conversationExists = true;
              const isUnreadNow = isIncoming && !isActivelyViewing;
              return {
                ...thread,
                unread: isUnreadNow,
                unreadCount: isUnreadNow ? (thread.unreadCount || 0) + 1 : 0,
                needsReply: isIncoming,
                lastMessageAt: message.createdAt,
                previewText:
                  message.senderId === currentUserId ? `Bạn: ${message.content}` : message.content,
                messages: thread.messages.some((item) => item.id === message.id)
                  ? thread.messages
                  : [
                      ...thread.messages,
                      {
                        ...toLandlordMessage(message, currentUserId),
                        isNew: isIncoming,
                      },
                    ],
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
          if (!conversationExists) void refreshThreads().catch(() => undefined);
        });
        const updateAppointment = (appointment: ViewingAppointment) => {
          if (appointment.updatedById && appointment.updatedById !== currentUserId)
            notify({
              id: `appointment-${appointment.id}-${appointment.version}`,
              message:
                appointment.status === 'CONFIRMED'
                  ? 'Người thuê đã xác nhận lịch.'
                  : appointment.status === 'DECLINED'
                    ? 'Người thuê đã từ chối lịch.'
                    : appointment.status === 'CANCELLED'
                      ? 'Người thuê đã hủy lịch.'
                      : 'Người thuê đã cập nhật lịch.',
              tone: appointment.status === 'DECLINED' ? 'warning' : 'info',
            });
          setThreads((current) =>
            current.map((thread) => {
              if (thread.id !== appointment.conversationId) return thread;
              const prevList = thread.viewings ?? (thread.viewing ? [thread.viewing] : []);
              const exists = prevList.some((v) => v.id === appointment.id);
              const nextList = exists
                ? prevList.map((v) => (v.id === appointment.id ? appointment : v))
                : [...prevList, appointment];
              return {
                ...thread,
                viewing: nextList.at(-1) ?? appointment,
                viewings: nextList,
              };
            }),
          );
          void refreshThreads().catch(() => undefined);
        };
        connected.on('appointment.created', updateAppointment);
        connected.on('appointment.updated', updateAppointment);
      })
      .catch(() => undefined);
    return () => {
      active = false;
      socket?.disconnect();
    };
  }, [sessionId, isWizardRoute, setThreads, notify, refreshThreads]);
  const markThreadRead = useCallback(
    (id: string) =>
      setThreads((old) =>
        old.map((t) => (t.id === id && t.unread ? { ...t, unread: false, unreadCount: 0 } : t)),
      ),
    [setThreads],
  );
  const contextValue = useMemo<PreviewContext>(
    () => ({
      ...initial,
      loading,
      threadsLoading,
      appointments,
      listingMeta,
      refreshListings,
      refreshThreads,
      error,
      accountSummary,
      listings,
      threads,
      setListings,
      setThreads,
      trackMediaUrl,
      markThreadRead,
    }),
    [
      initial,
      loading,
      threadsLoading,
      appointments,
      listingMeta,
      refreshListings,
      refreshThreads,
      error,
      accountSummary,
      listings,
      threads,
      trackMediaUrl,
      markThreadRead,
    ],
  );
  return <Context.Provider value={contextValue}>{children}</Context.Provider>;
}
export function useLandlord() {
  const value = useContext(Context);
  if (!value) throw new Error('LandlordProvider is required');
  return value;
}
