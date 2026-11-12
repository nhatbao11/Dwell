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

  const load = useCallback(
    async (older: boolean) => {
      if (!conversationId || (older && (request.current || !nextCursor.current))) return;
      request.current?.abort();
      const controller = new AbortController();
      request.current = controller;
      setLoading(true);
      setError('');
      try {
        const page = await getMessagePage(
          conversationId,
          older ? nextCursor.current : undefined,
          controller.signal,
        );
        if (controller.signal.aborted) return;
        onPage(page.items);
        nextCursor.current = page.nextCursor;
        setCursor(page.nextCursor);
      } catch (cause) {
        if (!controller.signal.aborted)
          setError(cause instanceof Error ? cause.message : 'Không tải được tin nhắn.');
      } finally {
        if (request.current === controller) {
          request.current = null;
          setLoading(false);
        }
      }
    },
    [conversationId, onPage],
  );

  useEffect(() => {
    let active = true;
    nextCursor.current = undefined;
    queueMicrotask(() => {
      if (!active) return;
      setCursor(undefined);
      void load(false);
    });
    return () => {
      active = false;
      request.current?.abort();
      request.current = null;
    };
  }, [load]);

  return {
    hasMore: Boolean(cursor),
    loading,
    error,
    loadOlder: () => void load(true),
    retry: () => void load(Boolean(nextCursor.current)),
  };
}
