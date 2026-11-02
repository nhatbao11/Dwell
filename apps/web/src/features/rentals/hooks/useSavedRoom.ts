'use client';

import { useCallback, useSyncExternalStore } from 'react';

const SAVED_ROOM_EVENT = 'dwell:saved';
const getServerSnapshot = () => false;

function subscribe(callback: () => void) {
  window.addEventListener('storage', callback);
  window.addEventListener(SAVED_ROOM_EVENT, callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener(SAVED_ROOM_EVENT, callback);
  };
}

export function useSavedRoom(id: string) {
  const key = `dwell:saved:${id}`;
  const getSnapshot = useCallback(() => {
    try {
      return localStorage.getItem(key) === 'true';
    } catch {
      return false;
    }
  }, [key]);
  const saved = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const toggleSaved = useCallback(() => {
    try {
      localStorage.setItem(key, String(!saved));
      window.dispatchEvent(new Event(SAVED_ROOM_EVENT));
    } catch {
      /* Storage can be disabled by the browser. */
    }
  }, [key, saved]);
  return { saved, toggleSaved };
}
