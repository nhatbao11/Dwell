'use client';

import { useCallback, useMemo, useSyncExternalStore } from 'react';
import { useSession } from '@/lib/auth-session';
const eventName = 'dwell:messages:read';
const serverSnapshot = () => '';
let memorySnapshot = '';
function subscribe(callback: () => void) {
  window.addEventListener('storage', callback);
  window.addEventListener(eventName, callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener(eventName, callback);
  };
}
function snapshot(key: string) {
  try {
    return localStorage.getItem(key) || '';
  } catch {
    return memorySnapshot;
  }
}
function parse(raw: string): string[] {
  try {
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value) ? value.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}
export function useReadConversations() {
  const { session } = useSession();
  const key = `dwell:messages:read-ids:${session?.id || 'guest'}`;
  const getSnapshot = useCallback(() => snapshot(key), [key]);
  const raw = useSyncExternalStore(subscribe, getSnapshot, serverSnapshot);
  const readIds = useMemo(() => new Set(parse(raw)), [raw]);
  const markRead = useCallback(
    (id: string) => {
      const next = new Set(parse(snapshot(key)));
      next.add(id);
      memorySnapshot = JSON.stringify([...next]);
      try {
        localStorage.setItem(key, memorySnapshot);
      } catch {
        /* Keep preview state for this tab. */
      }
      window.dispatchEvent(new Event(eventName));
    },
    [key],
  );
  const markUnread = useCallback(
    (id: string) => {
      const next = new Set(parse(snapshot(key)));
      if (!next.delete(id)) return;
      memorySnapshot = JSON.stringify([...next]);
      try {
        localStorage.setItem(key, memorySnapshot);
      } catch {
        /* Keep preview state for this tab. */
      }
      window.dispatchEvent(new Event(eventName));
    },
    [key],
  );
  return { readIds, markRead, markUnread };
}
export function UnreadConversationCount({ ids }: { ids: string[] }) {
  const { readIds } = useReadConversations();
  return ids.filter((id) => !readIds.has(id)).length;
}
