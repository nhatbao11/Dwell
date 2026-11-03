import type { SetStateAction } from 'react';

/** Memory-only store used by the UI preview. Create a fresh instance for isolation. */
export function createPreviewMemoryStore() {
  const values = new Map<string, unknown>();
  const listeners = new Map<string, Set<() => void>>();
  return {
    read<T>(key: string, initial: T): T {
      return values.has(key) ? (values.get(key) as T) : initial;
    },
    subscribe(key: string, notify: () => void) {
      const subscribers = listeners.get(key) ?? new Set<() => void>();
      subscribers.add(notify);
      listeners.set(key, subscribers);
      return () => {
        subscribers.delete(notify);
        if (!subscribers.size) listeners.delete(key);
      };
    },
    update<T>(key: string, initial: T, update: SetStateAction<T>) {
      const previous = values.has(key) ? (values.get(key) as T) : initial;
      const next = typeof update === 'function' ? (update as (current: T) => T)(previous) : update;
      if (Object.is(previous, next)) return;
      values.set(key, next);
      listeners.get(key)?.forEach((notify) => notify());
    },
  };
}
