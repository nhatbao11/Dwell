'use client';
import { createContext, useContext, useRef, useEffect, useCallback, type ReactNode } from 'react';
import { useLandlordPreviewState } from './useLandlordPreviewState';
import type { LandlordData, ManagedListing, LandlordThread } from '../types';
interface PreviewContext extends LandlordData {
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
  const [listings, setListings] = useLandlordPreviewState('listings', initial.listings);
  const [threads, setThreads] = useLandlordPreviewState('threads', initial.threads);
  const markThreadRead = useCallback(
    (id: string) =>
      setThreads((old) => old.map((t) => (t.id === id && t.unread ? { ...t, unread: false } : t))),
    [setThreads],
  );
  return (
    <Context.Provider
      value={{
        ...initial,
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
