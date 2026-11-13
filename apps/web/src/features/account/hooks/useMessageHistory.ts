'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { ConversationMessage } from '@dwell/types';
import { getMessagePage } from '../data/communications.client';

export function useMessageHistory(
  conversationId: string,
  onPage: (messages: ConversationMessage[]) => void,
) {
  const [cursor, setCursor] = useState<string>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const request = useRef<AbortController | null>(null);
  const nextCursor = useRef<string | undefined>(undefined);
  const knownIds = useRef(new Set<string>());
  const failedPage = useRef<'older' | 'latest'>('latest');

  const load = useCallback(
    async (kind: 'initial' | 'older' | 'refresh') => {
      const older = kind === 'older';
      if (!conversationId || (older && !nextCursor.current)) return;
      // Background refresh never cancels a user-initiated history request.
      if (request.current) {
        if (kind !== 'initial') return;
        request.current.abort();
      }
      const controller = new AbortController();
      request.current = controller;
      if (kind !== 'refresh') setLoading(true);
      try {
        const page = await getMessagePage(
          conversationId,
          older ? nextCursor.current : undefined,
          controller.signal,
        );
        if (controller.signal.aborted) return;
        const overlaps = page.items.some((item) => knownIds.current.has(item.id));
        onPage(page.items);
        // Keep the older-history cursor unless reconnect reveals a gap. Then load that gap first.
        if (kind !== 'refresh' || (!overlaps && page.items.length > 0)) {
          nextCursor.current = page.nextCursor;
          setCursor(page.nextCursor);
        }
        for (const item of page.items) knownIds.current.add(item.id);
        if (knownIds.current.size > 5000) {
          const recent = [...knownIds.current].slice(-2500);
          knownIds.current = new Set(recent);
        }
        setError('');
      } catch (cause) {
        if (!controller.signal.aborted) {
          failedPage.current = older ? 'older' : 'latest';
          setError(cause instanceof Error ? cause.message : 'Không tải được tin nhắn.');
        }
      } finally {
        if (request.current === controller) {
          request.current = null;
          setLoading(false);
        }
      }
    },
    [conversationId, onPage],
  );
  const refresh = useCallback(() => load('refresh'), [load]);

  useEffect(() => {
    let active = true;
    knownIds.current.clear();
    nextCursor.current = undefined;
    queueMicrotask(() => {
      if (!active) return;
      setCursor(undefined);
      setError('');
      if (!conversationId) {
        setLoading(false);
        return;
      }
      void load('initial');
    });
    const sync = () => {
      if (active && document.visibilityState === 'visible' && navigator.onLine)
        void load('refresh');
    };
    // Only the newest bounded page is reconciled. Older history remains loaded and deduplicated.
    const timer = conversationId ? setInterval(sync, 5000) : undefined;
    window.addEventListener('focus', sync);
    window.addEventListener('online', sync);
    document.addEventListener('visibilitychange', sync);
    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener('focus', sync);
      window.removeEventListener('online', sync);
      document.removeEventListener('visibilitychange', sync);
      request.current?.abort();
      request.current = null;
    };
  }, [conversationId, load]);

  return {
    hasMore: Boolean(cursor),
    loading,
    error,
    refresh,
    loadOlder: () => void load('older'),
    retry: () => void load(failedPage.current === 'older' ? 'older' : 'initial'),
  };
}
