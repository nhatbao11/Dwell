'use client';

import { useCallback, useSyncExternalStore, type SetStateAction } from 'react';
import { createPreviewMemoryStore } from './preview-memory-store';

/** State is written only by browser interactions; a full reload clears it. */
const store = createPreviewMemoryStore();
export function usePreviewMemory<T>(
  key: string,
  initial: T,
): [T, (update: SetStateAction<T>) => void] {
  const subscribe = useCallback((notify: () => void) => store.subscribe(key, notify), [key]);
  const getSnapshot = useCallback(() => store.read(key, initial), [initial, key]);
  const getServerSnapshot = useCallback(() => initial, [initial]);
  const value = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const setValue = useCallback(
    (update: SetStateAction<T>) => store.update(key, initial, update),
    [initial, key],
  );
  return [value, setValue];
}
