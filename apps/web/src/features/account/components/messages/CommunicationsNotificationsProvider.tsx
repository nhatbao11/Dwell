'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useSession } from '@/lib/auth-session';
import { useToast } from '@/components/providers/ToastProvider';
import { UnreadMessagesProvider } from '@/components/providers/UnreadMessagesProvider';
import { getConversations } from '../../data/communications.client';
import { useLiveCommunications } from '../../hooks/useLiveCommunications';
import { useReadConversations } from '../../hooks/useReadConversations';

export function CommunicationsNotificationsProvider({ children }: { children: ReactNode }) {
  const { session } = useSession();
  const userId = session?.roles.some((role) => role === 'TENANT' || role === 'LANDLORD')
    ? session.id
    : undefined;
  const { notify } = useToast();
  const { markUnread } = useReadConversations();
  const revision = useRef(0);
  const refreshTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [unread, setUnread] = useState<{ userId?: string; counts: Record<string, number> }>({
    counts: {},
  });

  useEffect(() => {
    revision.current += 1;
    return () => {
      revision.current += 1;
      clearTimeout(refreshTimer.current);
    };
  }, [userId]);

  const refresh = useCallback(async () => {
    if (!userId) return;
    const started = revision.current;
    const conversations = await getConversations({ cache: false });
    if (started !== revision.current) return;
    setUnread({
      userId,
      counts: Object.fromEntries(
        conversations
          .filter((item) => item.unreadCount > 0)
          .map((item) => [item.id, item.unreadCount]),
      ),
    });
  }, [userId]);

  useEffect(() => {
    if (!userId) return;
    const onRead = () => {
      revision.current += 1;
      try {
        const value: unknown = JSON.parse(
          localStorage.getItem(`dwell:messages:read-ids:${userId}`) || '[]',
        );
        const readIds = new Set(Array.isArray(value) ? value : []);
        setUnread((current) =>
          current.userId === userId
            ? {
                userId,
                counts: Object.fromEntries(
                  Object.entries(current.counts).filter(([id]) => !readIds.has(id)),
                ),
              }
            : current,
        );
      } catch {
        /* The server snapshot remains authoritative if storage is unavailable. */
      }
    };
    const onServerRead = () => {
      void refresh().catch(() => undefined);
    };
    window.addEventListener('dwell:messages:read', onRead);
    window.addEventListener('storage', onServerRead);
    window.addEventListener('dwell:communications:read', onServerRead);
    return () => {
      window.removeEventListener('dwell:messages:read', onRead);
      window.removeEventListener('storage', onServerRead);
      window.removeEventListener('dwell:communications:read', onServerRead);
    };
  }, [userId, refresh]);

  useLiveCommunications({
    userId,
    onMessage: (message) => {
      if (!userId || message.senderId === userId) return;
      if (message.type !== 'TEXT') {
        void refresh().catch(() => undefined);
        return;
      }
      // Read the URL when a live message arrives, without a render-time routing dependency.
      const pathname = window.location.pathname;
      // The inbox and landlord workspace already handle their own toasts and read state.
      const handledByPage =
        pathname.startsWith('/account/messages') || pathname.startsWith('/landlord');
      if (handledByPage) {
        void refresh().catch(() => undefined);
        return;
      }
      revision.current += 1;
      markUnread(message.conversationId);
      setUnread((current) => {
        const counts = current.userId === userId ? current.counts : {};
        return {
          userId,
          counts: {
            ...counts,
            [message.conversationId]: (counts[message.conversationId] || 0) + 1,
          },
        };
      });
      // Coalesce bursts and reconcile the optimistic badge with authoritative API totals.
      clearTimeout(refreshTimer.current);
      refreshTimer.current = setTimeout(() => {
        void refresh().catch(() => undefined);
      }, 100);
      notify({ id: `msg-${message.id}`, message: 'Bạn có tin nhắn mới.', tone: 'info' });
    },
    onAppointment: () => {
      void refresh().catch(() => undefined);
    },
    onSync: refresh,
  });

  return (
    <UnreadMessagesProvider
      count={
        unread.userId === userId
          ? Object.values(unread.counts).reduce((sum, count) => sum + count, 0)
          : 0
      }
    >
      {children}
    </UnreadMessagesProvider>
  );
}
