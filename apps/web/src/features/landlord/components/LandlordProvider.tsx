'use client';
import {
  createContext,
  useContext,
  useRef,
  useEffect,
  useCallback,
  useState,
  type ReactNode,
} from 'react';
import { useLandlordPreviewState } from './useLandlordPreviewState';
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
  getConversations,
} from '@/features/account/data/communications.client';
interface PreviewContext extends LandlordData {
  loading: boolean;
  threadsLoading: boolean;
  listingMeta: PaginationMeta | null;
  refreshListings: () => void;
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
  const [listingMeta, setListingMeta] = useState<PaginationMeta | null>(null);
  const [revision, setRevision] = useState(0);
  const [pollRevision, setPollRevision] = useState(0);
  const refreshListings = useCallback(() => setRevision((value) => value + 1), []);
  useEffect(() => {
    if (
      pathname !== '/landlord/listings' ||
      !listings.some((l) => l.server?.moderationStatus === 'processing')
    )
      return;
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') setPollRevision((v) => v + 1);
    }, 15000);
    return () => clearInterval(timer);
  }, [listings, pathname, refreshListings]);
  useEffect(() => {
    if (!sessionId) return;
    let active = true;
    const controller = new AbortController();
    // Defer updates so the previous render can finish before loading the next page.
    queueMicrotask(() => {
      if (active) setLoading(true);
    });
    ownerRequest<OwnerListing[]>(
      `?limit=20&page=${page}&state=${state}`,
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
  }, [sessionId, page, state, revision, pollRevision]);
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
  const [threads, setThreads] = useLandlordPreviewState('threads', initial.threads);
  const [threadsLoading, setThreadsLoading] = useState(true);
  useEffect(() => {
    if (!sessionId) return;
    const currentUserId = sessionId;
    let active = true;
    async function refreshThreads() {
      try {
        const conversations = await getConversations();
        const remote = conversations.map((conversation) => ({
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
          messages: conversation.lastMessage
            ? [toLandlordMessage(conversation.lastMessage, currentUserId)]
            : [],
          viewing: conversation.latestAppointment,
        })) satisfies LandlordThread[];
        if (active) setThreads(remote);
      } finally {
        if (active) setThreadsLoading(false);
      }
    }
    function toLandlordMessage(message: ConversationMessage, currentUserId: string) {
      return {
        id: message.id,
        sender: message.senderId === currentUserId ? ('owner' as const) : ('tenant' as const),
        text: message.content,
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
          if (message.type !== 'TEXT') return;
          let conversationExists = false;
          setThreads((current) =>
            current.map((thread) => {
              if (thread.id !== message.conversationId) return thread;
              conversationExists = true;
              return {
                ...thread,
                unread: message.senderId !== currentUserId,
                messages: thread.messages.some((item) => item.id === message.id)
                  ? thread.messages
                  : [...thread.messages, toLandlordMessage(message, currentUserId)],
              };
            }),
          );
          if (!conversationExists) void refreshThreads().catch(() => undefined);
        });
        const updateAppointment = (appointment: ViewingAppointment) => {
          if (appointment.updatedById && appointment.updatedById !== currentUserId)
            notify({
              id: `appointment-${appointment.id}-${appointment.version}`,
              message:
                appointment.status === 'CONFIRMED'
                  ? 'Người thuê đã xác nhận lịch xem phòng.'
                  : appointment.status === 'DECLINED'
                    ? 'Người thuê đã từ chối đề xuất lịch.'
                    : appointment.status === 'CANCELLED'
                      ? 'Người thuê đã hủy lịch xem phòng.'
                      : 'Người thuê vừa cập nhật lịch xem phòng.',
              tone: appointment.status === 'DECLINED' ? 'warning' : 'info',
            });
          setThreads((current) =>
            current.map((thread) =>
              thread.id === appointment.conversationId
                ? { ...thread, viewing: appointment }
                : thread,
            ),
          );
        };
        connected.on('appointment.created', updateAppointment);
        connected.on('appointment.updated', updateAppointment);
      })
      .catch(() => undefined);
    return () => {
      active = false;
      socket?.disconnect();
    };
  }, [sessionId, setThreads, notify]);
  const markThreadRead = useCallback(
    (id: string) =>
      setThreads((old) => old.map((t) => (t.id === id && t.unread ? { ...t, unread: false } : t))),
    [setThreads],
  );
  return (
    <Context.Provider
      value={{
        ...initial,
        loading,
        threadsLoading,
        listingMeta,
        refreshListings,
        error,
        accountSummary,
        listings,
        threads,
        setListings,
        setThreads,
        trackMediaUrl,
        markThreadRead,
      }}
    >
      {children}
    </Context.Provider>
  );
}
export function useLandlord() {
  const value = useContext(Context);
  if (!value) throw new Error('LandlordProvider is required');
  return value;
}
