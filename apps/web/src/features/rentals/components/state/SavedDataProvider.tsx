'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import type { RentalListing } from '@dwell/types';
import { useToast } from '@/components/providers/ToastProvider';
import { useSession } from '@/lib/auth-session';
import {
  deleteSavedListing,
  loadTenantSaved,
  putSavedListing,
  type TenantSavedPage,
} from '../../data/tenant-saved.client';
import type { SavedListingItem } from '../../types';
import { fixedMonthlyCost } from '../../utils/costs';
import { savedListingSnapshot } from '../../utils/saved-listing-snapshot';
import { enqueueSavedMutation } from '../../utils/saved-mutation-queue';

const PAGE_SIZE = 12;
interface SavedRoomRecord {
  listing?: RentalListing;
  id: string;
  savedAt: string;
}
interface SavedData {
  rooms: SavedRoomRecord[];
}
interface SavedContext {
  catalog: SavedListingItem[];
  items: SavedListingItem[];
  pageItems: SavedListingItem[];
  savedTotal: number;
  savedPage: number;
  savedPageCount: number;
  savedLoading: boolean;
  loadSavedPage: (page: number) => void;
  saveRoom: (id: string, saved: boolean, listing?: RentalListing) => void;
}

const Context = createContext<SavedContext | null>(null);
const event = 'dwell:saved:v2';
const memory: Record<string, string> = {};
const empty: SavedData = { rooms: [] };
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function subscribe(callback: () => void) {
  window.addEventListener('storage', callback);
  window.addEventListener(event, callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener(event, callback);
  };
}
function read(key: string) {
  if (memory[key] !== undefined) return memory[key];
  try {
    return localStorage.getItem(key) || '';
  } catch {
    return memory[key] || '';
  }
}
function parse(raw: string, fallback: SavedData = empty): SavedData {
  try {
    const value = JSON.parse(raw);
    if (!value || !Array.isArray(value.rooms)) return fallback;
    return {
      rooms: value.rooms
        .filter(
          (room: SavedRoomRecord) =>
            room && typeof room.id === 'string' && typeof room.savedAt === 'string',
        )
        .map((room: SavedRoomRecord) => ({
          id: room.id,
          savedAt: room.savedAt,
          listing: savedListingSnapshot(room.listing),
        })),
    };
  } catch {
    return fallback;
  }
}
function write(key: string, data: SavedData) {
  memory[key] = JSON.stringify(data);
  localStorage.setItem(key, memory[key]);
  delete memory[key];
  window.dispatchEvent(new Event(event));
}
function displayDate(value: string | Date) {
  return new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date(value));
}
function toItem(record: SavedRoomRecord, catalogById: Map<string, SavedListingItem>) {
  const catalogItem = catalogById.get(record.id);
  if (catalogItem) return { ...catalogItem, savedAt: record.savedAt };
  if (!record.listing) return undefined;
  return {
    id: record.id,
    listing: record.listing,
    imageUrl: record.listing.image.src,
    savedAt: record.savedAt,
    fixedCostMonthly: fixedMonthlyCost(record.listing),
    costNote: record.listing.costNote,
  } satisfies SavedListingItem;
}

export function SavedDataProvider({
  catalog,
  children,
}: {
  catalog: SavedListingItem[];
  children: ReactNode;
}) {
  const { session, ready } = useSession();
  const { notify } = useToast();
  const key = `dwell:saved:v2:${session?.id || 'guest'}`;
  const raw = useSyncExternalStore(
    subscribe,
    useCallback(() => read(key), [key]),
    () => '',
  );
  const data = useMemo(() => parse(raw), [raw]);
  const isTenant = Boolean(session?.roles.includes('TENANT'));
  const roomVersions = useRef(new Map<string, number>());
  const pendingRoomIds = useRef(new Set<string>());
  const cachedPageIds = useRef(new Map<number, string[]>());
  const requestSequence = useRef(0);
  const sessionIdRef = useRef(session?.id);
  const [pageIds, setPageIds] = useState<string[]>([]);
  const [pageState, setPageState] = useState({ page: 1, total: 0, totalPages: 0 });
  const [savedLoading, setSavedLoading] = useState(false);
  useEffect(() => {
    sessionIdRef.current = session?.id;
  }, [session?.id]);

  const writeSafely = useCallback(
    (next: SavedData) => {
      try {
        write(key, next);
      } catch {
        window.dispatchEvent(new Event(event));
        notify({
          id: 'saved-data',
          tone: 'warning',
          message: 'Không thể lưu thay đổi trên thiết bị này.',
        });
      }
    },
    [key, notify],
  );

  const applyServerPage = useCallback(
    (server: TenantSavedPage, startVersions: Map<string, number>, reset: boolean) => {
      const current = parse(read(key));
      const initial = reset
        ? current.rooms.filter(
            (room) =>
              pendingRoomIds.current.has(room.id) ||
              (roomVersions.current.get(room.id) || 0) !== (startVersions.get(room.id) || 0),
          )
        : current.rooms;
      const byId = new Map(initial.map((room) => [room.id, room]));
      if (!reset) {
        for (const oldId of cachedPageIds.current.get(server.page) || []) {
          if (
            !pendingRoomIds.current.has(oldId) &&
            (roomVersions.current.get(oldId) || 0) === (startVersions.get(oldId) || 0)
          )
            byId.delete(oldId);
        }
      }
      for (const item of server.listings) {
        if (
          pendingRoomIds.current.has(item.id) ||
          (roomVersions.current.get(item.id) || 0) !== (startVersions.get(item.id) || 0)
        )
          continue;
        byId.set(item.id, {
          id: item.id,
          savedAt: displayDate(item.savedAt),
          listing: item.listing,
        });
      }
      const rooms = [...byId.values()];
      writeSafely({ rooms });
      const ids = server.listings.map((item) => item.id).filter((id) => byId.has(id));
      if (server.page === 1) {
        for (const room of rooms) {
          const changedDuringRequest =
            pendingRoomIds.current.has(room.id) ||
            (roomVersions.current.get(room.id) || 0) !== (startVersions.get(room.id) || 0);
          if (changedDuringRequest && !ids.includes(room.id)) ids.unshift(room.id);
        }
      }
      cachedPageIds.current.set(server.page, ids);
      return ids;
    },
    [key, writeSafely],
  );

  const loadPage = useCallback(
    async (page: number, reset = false) => {
      const requestedPage = Math.max(1, Math.floor(page));
      const requestId = ++requestSequence.current;
      const requestedSession = session?.id;
      const startVersions = new Map(roomVersions.current);
      setSavedLoading(true);
      try {
        if (!isTenant || !requestedSession) {
          const rooms = parse(read(key)).rooms;
          const totalPages = Math.ceil(rooms.length / PAGE_SIZE);
          const safePage = Math.min(requestedPage, Math.max(1, totalPages));
          if (requestSequence.current === requestId) {
            setPageIds(
              rooms.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE).map((room) => room.id),
            );
            setPageState({ page: safePage, total: rooms.length, totalPages });
          }
          return;
        }
        let server = await loadTenantSaved(requestedPage, PAGE_SIZE);
        if (sessionIdRef.current !== requestedSession) return;
        if (server.totalPages > 0 && server.page > server.totalPages)
          server = await loadTenantSaved(server.totalPages, PAGE_SIZE);
        if (sessionIdRef.current !== requestedSession) return;
        const ids = applyServerPage(server, startVersions, reset);
        if (requestSequence.current === requestId) {
          setPageIds(ids);
          setPageState({ page: server.page, total: server.total, totalPages: server.totalPages });
        }
      } catch {
        if (requestSequence.current === requestId)
          notify({
            id: 'saved-sync',
            tone: 'warning',
            message: 'Chưa tải được danh sách tin đã lưu.',
          });
      } finally {
        if (requestSequence.current === requestId) setSavedLoading(false);
      }
    },
    [applyServerPage, isTenant, key, notify, session?.id],
  );

  useEffect(() => {
    try {
      const ids: string[] = [];
      for (let index = 0; index < localStorage.length; index++) {
        const storageKey = localStorage.key(index);
        if (
          storageKey?.startsWith('dwell:saved:') &&
          !storageKey.startsWith('dwell:saved:v2:') &&
          localStorage.getItem(storageKey) === 'true'
        )
          ids.push(storageKey.slice('dwell:saved:'.length));
      }
      if (!ids.length) return;
      const guestKey = 'dwell:saved:v2:guest';
      const guest = parse(read(guestKey));
      write(guestKey, {
        rooms: [
          ...guest.rooms,
          ...ids
            .filter((id) => !guest.rooms.some((room) => room.id === id))
            .map((id) => ({
              id,
              savedAt: displayDate(new Date()),
              listing: catalog.find((item) => item.id === id)?.listing,
            })),
        ],
      });
      ids.forEach((id) => localStorage.removeItem(`dwell:saved:${id}`));
    } catch {
      // Retry on the next mount when storage becomes available.
    }
  }, [catalog]);

  useEffect(() => {
    if (!ready) return;
    cachedPageIds.current.clear();
    roomVersions.current.clear();
    pendingRoomIds.current.clear();
    queueMicrotask(() => {
      setPageIds([]);
      setPageState({ page: 1, total: 0, totalPages: 0 });
    });
    if (!session?.id || !isTenant) {
      queueMicrotask(() => void loadPage(1));
      return;
    }
    let cancelled = false;
    const sync = async () => {
      const guestKey = 'dwell:saved:v2:guest';
      const guest = parse(read(guestKey));
      const rooms = guest.rooms.filter((room) => uuid.test(room.id));
      if (rooms.length > 0) {
        const results = await Promise.allSettled(rooms.map((room) => putSavedListing(room.id)));
        if (cancelled) return;
        write(guestKey, {
          rooms: guest.rooms.filter(
            (room) => !uuid.test(room.id) || results[rooms.indexOf(room)]?.status === 'rejected',
          ),
        });
        if (results.some((result) => result.status === 'rejected'))
          notify({
            id: 'saved-sync-partial',
            tone: 'warning',
            message: 'Một số tin lưu tạm chưa thể đồng bộ.',
          });
      }
      await loadPage(1, true);
    };
    void sync();
    return () => {
      cancelled = true;
    };
  }, [isTenant, loadPage, notify, ready, session?.id]);

  function updateCount(delta: number) {
    setPageState((state) => {
      const total = Math.max(0, state.total + delta);
      return { ...state, total, totalPages: Math.ceil(total / PAGE_SIZE) };
    });
  }

  const catalogById = useMemo(() => new Map(catalog.map((item) => [item.id, item])), [catalog]);

  const saveRoom = useCallback(
    (id: string, saved: boolean, listing?: RentalListing) => {
      const current = parse(read(key));
      const previous = current.rooms.find((room) => room.id === id);
      const rooms = current.rooms.filter((room) => room.id !== id);
      const snapshot = savedListingSnapshot(listing);
      if (saved && !snapshot && !catalogById.has(id)) {
        notify({
          id: 'saved-data',
          tone: 'warning',
          message: 'Chưa tải đủ thông tin để lưu tin này.',
        });
        return;
      }
      if (saved)
        rooms.unshift({
          id,
          ...(snapshot ? { listing: snapshot } : {}),
          savedAt: displayDate(new Date()),
        });
      writeSafely({ rooms });
      const changed = saved ? !previous : Boolean(previous);
      if (changed) {
        updateCount(saved ? 1 : -1);
        setPageIds((ids) =>
          saved && pageState.page === 1
            ? [id, ...ids.filter((item) => item !== id)].slice(0, PAGE_SIZE)
            : ids.filter((item) => item !== id),
        );
      }
      notify({
        id: 'saved-data',
        message:
          saved && isTenant && !uuid.test(id)
            ? 'Đã lưu bản xem trước trên thiết bị này.'
            : saved
              ? 'Đã lưu tin.'
              : 'Đã bỏ lưu tin.',
      });
      if (!isTenant || !uuid.test(id)) return;
      const sessionId = session?.id;
      if (!sessionId) return;
      const version = (roomVersions.current.get(id) || 0) + 1;
      roomVersions.current.set(id, version);
      pendingRoomIds.current.add(id);
      void enqueueSavedMutation(`listing:${sessionId}:${id}`, async () => {
        if (sessionIdRef.current !== sessionId) return;
        try {
          await (saved ? putSavedListing(id) : deleteSavedListing(id));
          if (roomVersions.current.get(id) === version) {
            pendingRoomIds.current.delete(id);
            await loadPage(saved ? 1 : pageState.page);
          }
        } catch {
          if (sessionIdRef.current === sessionId && roomVersions.current.get(id) === version) {
            const latest = parse(read(key));
            const restored = latest.rooms.filter((room) => room.id !== id);
            if (previous) restored.unshift(previous);
            writeSafely({ rooms: restored });
            if (changed) updateCount(saved ? -1 : 1);
            setPageIds((ids) =>
              previous
                ? [id, ...ids.filter((item) => item !== id)]
                : ids.filter((item) => item !== id),
            );
            notify({
              id: 'saved-data',
              tone: 'warning',
              message: 'Chưa đồng bộ được thay đổi, vui lòng thử lại.',
            });
          }
        } finally {
          if (roomVersions.current.get(id) === version) pendingRoomIds.current.delete(id);
        }
      });
    },
    [catalogById, isTenant, key, loadPage, notify, pageState.page, session?.id, writeSafely],
  );

  const items = useMemo(
    () =>
      data.rooms.flatMap((record) => {
        const item = toItem(record, catalogById);
        return item ? [item] : [];
      }),
    [data.rooms, catalogById],
  );
  const pageItems = useMemo(() => {
    const byId = new Map(items.map((item) => [item.id, item]));
    return pageIds.flatMap((id) => {
      const item = byId.get(id);
      return item ? [item] : [];
    });
  }, [items, pageIds]);

  const loadSavedPage = useCallback((page: number) => void loadPage(page), [loadPage]);

  const contextValue = useMemo<SavedContext>(
    () => ({
      catalog,
      items,
      pageItems,
      savedTotal: pageState.total,
      savedPage: pageState.page,
      savedPageCount: pageState.totalPages,
      savedLoading,
      loadSavedPage,
      saveRoom,
    }),
    [
      catalog,
      items,
      pageItems,
      pageState.total,
      pageState.page,
      pageState.totalPages,
      savedLoading,
      loadSavedPage,
      saveRoom,
    ],
  );

  return <Context.Provider value={contextValue}>{children}</Context.Provider>;
}

const subscribeToContext = () => () => {};
export function useSavedRentals() {
  const value = useContext(Context);
  if (!value) throw new Error('SavedDataProvider is required');
  const serverSnapshot = useMemo<SavedContext>(
    () => ({
      ...value,
      items: [],
      pageItems: [],
      savedTotal: 0,
      savedPage: 1,
      savedPageCount: 0,
      savedLoading: false,
    }),
    [value],
  );
  return useSyncExternalStore(
    subscribeToContext,
    () => value,
    () => serverSnapshot,
  );
}

export function SavedRoomCount() {
  return useSavedRentals().savedTotal;
}
