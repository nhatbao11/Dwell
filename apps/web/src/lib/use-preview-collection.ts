'use client';
import { useMemo, useCallback, useSyncExternalStore, type SetStateAction } from 'react';
import { useDemoSession } from '@/lib/demo-session';
const event = 'dwell:landlord:state';
const memory: Record<string, string> = {};
function subscribe(cb: () => void) {
  window.addEventListener(event, cb);
  return () => window.removeEventListener(event, cb);
}
function read(key: string) {
  if (memory[key] !== undefined) return memory[key];
  try {
    return sessionStorage.getItem(key) || '';
  } catch {
    return memory[key] || '';
  }
}
function clean(_key: string, value: unknown) {
  if (typeof value === 'string' && value.startsWith('blob:'))
    return '/images/listing-placeholder.svg';
  return value;
}
export function usePreviewCollection<T extends unknown[]>(
  name: string,
  initial: T,
  scope = 'landlord',
): [T, (value: SetStateAction<T>) => void] {
  const { session } = useDemoSession();
  const key = `dwell:${scope}:state:${session?.id || 'guest'}:${name}`;
  const snapshot = useCallback(() => read(key), [key]);
  const raw = useSyncExternalStore(subscribe, snapshot, () => '');
  const value = useMemo(() => {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as T) : initial;
    } catch {
      return initial;
    }
  }, [raw, initial]);
  const set = useCallback(
    (action: SetStateAction<T>) => {
      let current = initial;
      try {
        const stored = JSON.parse(read(key));
        if (Array.isArray(stored)) current = stored as T;
      } catch {}
      const next = typeof action === 'function' ? action(current) : action;
      const encoded = JSON.stringify(next);
      memory[key] = encoded;
      try {
        sessionStorage.setItem(key, JSON.stringify(next, clean));
      } catch {}
      window.dispatchEvent(new Event(event));
    },
    [key, initial],
  );
  return [value, set];
}
