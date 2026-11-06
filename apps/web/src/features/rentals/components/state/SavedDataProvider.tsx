'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import type { RentalListing } from '@dwell/types';
import { useToast } from '@/components/providers/ToastProvider';
import { useSession } from '@/lib/auth-session';
import {
  deleteSavedListing,
  deleteSavedSearch,
  loadTenantSaved,
  patchSavedSearch,
  postSavedSearch,
  putSavedListing,
} from '../../data/tenant-saved.client';
import type { SavedListingItem, SavedSearchItem } from '../../types';
import { fixedMonthlyCost } from '../../utils/costs';
import { savedListingSnapshot } from '../../utils/saved-listing-snapshot';
import { savedSearchInput } from '../../utils/saved-search';
import { enqueueSavedMutation } from '../../utils/saved-mutation-queue';

interface SavedRoomRecord {
  listing?: RentalListing;
  id: string;
  savedAt: string;
}
interface SavedData {
  rooms: SavedRoomRecord[];
  searches: SavedSearchItem[];
}
interface SavedContext {
  catalog: SavedListingItem[];
  items: SavedListingItem[];
  searches: SavedSearchItem[];
  saveRoom: (id: string, saved: boolean, listing?: RentalListing) => void;
  saveSearch: (href: string) => void;
  removeSearch: (id: string) => void;
  toggleSearchNotification: (id: string) => void;
}

const Context = createContext<SavedContext | null>(null);
const event = 'dwell:saved:v2';
const memory: Record<string, string> = {};
const empty: SavedData = { rooms: [], searches: [] };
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
    if (!value || !Array.isArray(value.rooms) || !Array.isArray(value.searches)) return fallback;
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
      searches: value.searches.filter(
        (search: SavedSearchItem) =>
          search &&
          typeof search.id === 'string' &&
          typeof search.title === 'string' &&
          typeof search.searchHref === 'string' &&
          search.searchHref.startsWith('/search') &&
          typeof search.savedAt === 'string' &&
          typeof search.notificationsEnabled === 'boolean' &&
          Array.isArray(search.filters) &&
          search.filters.every((filter) => typeof filter === 'string'),
      ),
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
function fromServer(data: Awaited<ReturnType<typeof loadTenantSaved>>): SavedData {
  return {
    rooms: data.listings.map((item) => ({
      id: item.id,
      savedAt: displayDate(item.savedAt),
      listing: item.listing,
    })),
    searches: data.searches.map((item) => ({ ...item, savedAt: displayDate(item.savedAt) })),
  };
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
  const getSnapshot = useCallback(() => read(key), [key]);
  const raw = useSyncExternalStore(subscribe, getSnapshot, () => '');
  const data = useMemo(() => parse(raw), [raw]);
  const isTenant = Boolean(session?.roles.includes('TENANT'));
  const roomVersions = useRef(new Map<string, number>());
  const searchVersions = useRef(new Map<string, number>());
  const notificationVersions = useRef(new Map<string, number>());
  const serverSearchIds = useRef(new Map<string, string>());
  const sessionIdRef = useRef(session?.id);
  sessionIdRef.current = session?.id;

  useEffect(() => {
    serverSearchIds.current.clear();
  }, [session?.id]);

  useEffect(() => {
    for (const search of data.searches)
      if (uuid.test(search.id)) serverSearchIds.current.set(search.searchHref, search.id);
  }, [data.searches]);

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
        ...guest,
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
      // Retry the migration when storage becomes available.
    }
  }, [catalog]);

  useEffect(() => {
    if (!ready || !session?.id || !isTenant) return;
    let cancelled = false;
    const sync = async () => {
      const guestKey = 'dwell:saved:v2:guest';
      const guest = parse(read(guestKey));
      const rooms = guest.rooms.filter((room) => uuid.test(room.id));
      try {
        const roomResults = await Promise.allSettled(rooms.map((room) => putSavedListing(room.id)));
        const searchResults = await Promise.allSettled(
          guest.searches.map((search) =>
            postSavedSearch({
              title: search.title,
              filters: search.filters,
              searchHref: search.searchHref,
            }),
          ),
        );
        const server = await loadTenantSaved();
        if (cancelled) return;
        for (const search of server.searches)
          serverSearchIds.current.set(search.searchHref, search.id);
        write(key, fromServer(server));
        const remaining: SavedData = {
          rooms: guest.rooms.filter(
            (room) =>
              !uuid.test(room.id) || roomResults[rooms.indexOf(room)]?.status === 'rejected',
          ),
          searches: guest.searches.filter(
            (_search, index) => searchResults[index]?.status === 'rejected',
          ),
        };
        write(guestKey, remaining);
        const hasRejectedMigration = [...roomResults, ...searchResults].some(
          (result) => result.status === 'rejected',
        );
        if (hasRejectedMigration)
          notify({
            id: 'saved-sync-partial',
            tone: 'warning',
            message: 'Một số mục lưu tạm không còn khả dụng hoặc chưa thể đồng bộ.',
          });
      } catch {
        if (!cancelled)
          notify({
            id: 'saved-sync',
            tone: 'warning',
            message: 'Chưa đồng bộ được các mục đã lưu. Dữ liệu trên thiết bị vẫn được giữ lại.',
          });
      }
    };
    void sync();
    return () => {
      cancelled = true;
    };
  }, [isTenant, key, notify, ready, session?.id]);

  function saveRoom(id: string, saved: boolean, listing?: RentalListing) {
    const current = parse(read(key));
    const previous = current.rooms.find((room) => room.id === id);
    const rooms = current.rooms.filter((room) => room.id !== id);
    const snapshot = savedListingSnapshot(listing);
    if (saved && !snapshot && !catalog.some((item) => item.id === id)) {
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
    writeSafely({ ...current, rooms });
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
    void enqueueSavedMutation(`listing:${sessionId}:${id}`, async () => {
      if (sessionIdRef.current !== sessionId) return;
      try {
        await (saved ? putSavedListing(id) : deleteSavedListing(id));
      } catch {
        if (sessionIdRef.current === sessionId && roomVersions.current.get(id) === version) {
          const latest = parse(read(key));
          const restored = latest.rooms.filter((room) => room.id !== id);
          if (previous) restored.unshift(previous);
          writeSafely({ ...latest, rooms: restored });
          notify({
            id: 'saved-data',
            tone: 'warning',
            message: 'Không thể đồng bộ thay đổi. Vui lòng thử lại.',
          });
        }
      }
    });
  }

  function saveSearch(href: string) {
    const current = parse(read(key));
    const existing = current.searches.find((search) => search.searchHref === href);
    if (existing) {
      removeSearch(existing.id);
      return;
    }
    const input = savedSearchInput(href, window.location.origin);
    const temporary: SavedSearchItem = {
      ...input,
      id: crypto.randomUUID(),
      savedAt: displayDate(new Date()),
      notificationsEnabled: false,
    };
    writeSafely({ ...current, searches: [temporary, ...current.searches] });
    notify({ id: 'saved-data', message: 'Đã lưu tìm kiếm.' });
    if (!isTenant) return;
    const sessionId = session?.id;
    if (!sessionId) return;
    const version = (searchVersions.current.get(input.searchHref) || 0) + 1;
    searchVersions.current.set(input.searchHref, version);
    void enqueueSavedMutation(`search:${sessionId}:${input.searchHref}`, async () => {
      if (sessionIdRef.current !== sessionId) return;
      try {
        const { data: saved } = await postSavedSearch(input);
        if (sessionIdRef.current !== sessionId) return;
        serverSearchIds.current.set(input.searchHref, saved.id);
        const latest = parse(read(key));
        if (latest.searches.some((search) => search.searchHref === input.searchHref))
          writeSafely({
            ...latest,
            searches: latest.searches.map((search) =>
              search.searchHref === input.searchHref
                ? {
                    ...saved,
                    notificationsEnabled: search.notificationsEnabled,
                    savedAt: displayDate(saved.savedAt),
                  }
                : search,
            ),
          });
      } catch {
        if (
          sessionIdRef.current === sessionId &&
          searchVersions.current.get(input.searchHref) === version
        ) {
          const latest = parse(read(key));
          writeSafely({
            ...latest,
            searches: latest.searches.filter((search) => search.searchHref !== input.searchHref),
          });
          notify({
            id: 'saved-data',
            tone: 'warning',
            message: 'Không thể đồng bộ tìm kiếm đã lưu.',
          });
        }
      }
    });
  }

  function removeSearch(id: string) {
    const current = parse(read(key));
    const existing = current.searches.find((search) => search.id === id);
    if (!existing) return;
    writeSafely({ ...current, searches: current.searches.filter((search) => search.id !== id) });
    notify({ id: 'saved-data', message: 'Đã xóa tìm kiếm đã lưu.' });
    if (!isTenant) return;
    const sessionId = session?.id;
    if (!sessionId) return;
    const version = (searchVersions.current.get(existing.searchHref) || 0) + 1;
    searchVersions.current.set(existing.searchHref, version);
    if (uuid.test(existing.id)) serverSearchIds.current.set(existing.searchHref, existing.id);
    void enqueueSavedMutation(`search:${sessionId}:${existing.searchHref}`, async () => {
      if (sessionIdRef.current !== sessionId) return;
      const serverId = serverSearchIds.current.get(existing.searchHref);
      if (!serverId) return;
      try {
        await deleteSavedSearch(serverId);
        serverSearchIds.current.delete(existing.searchHref);
      } catch {
        if (
          sessionIdRef.current === sessionId &&
          searchVersions.current.get(existing.searchHref) === version
        ) {
          const latest = parse(read(key));
          if (!latest.searches.some((search) => search.searchHref === existing.searchHref))
            writeSafely({ ...latest, searches: [existing, ...latest.searches] });
          notify({
            id: 'saved-data',
            tone: 'warning',
            message: 'Không thể xóa tìm kiếm đã lưu.',
          });
        }
      }
    });
  }

  function toggleSearchNotification(id: string) {
    const current = parse(read(key));
    const target = current.searches.find((search) => search.id === id);
    if (!target) return;
    const enabled = !target.notificationsEnabled;
    writeSafely({
      ...current,
      searches: current.searches.map((search) =>
        search.id === id ? { ...search, notificationsEnabled: enabled } : search,
      ),
    });
    if (!isTenant) return;
    const sessionId = session?.id;
    if (!sessionId) return;
    if (uuid.test(target.id)) serverSearchIds.current.set(target.searchHref, target.id);
    const version = (notificationVersions.current.get(target.searchHref) || 0) + 1;
    notificationVersions.current.set(target.searchHref, version);
    void enqueueSavedMutation(`search:${sessionId}:${target.searchHref}`, async () => {
      if (sessionIdRef.current !== sessionId) return;
      const serverId = serverSearchIds.current.get(target.searchHref);
      if (!serverId) return;
      try {
        await patchSavedSearch(serverId, enabled);
      } catch {
        if (
          sessionIdRef.current === sessionId &&
          notificationVersions.current.get(target.searchHref) === version
        ) {
          const latest = parse(read(key));
          writeSafely({
            ...latest,
            searches: latest.searches.map((search) =>
              search.searchHref === target.searchHref
                ? { ...search, notificationsEnabled: target.notificationsEnabled }
                : search,
            ),
          });
          notify({
            id: 'saved-data',
            tone: 'warning',
            message: 'Không thể cập nhật thông báo tìm kiếm.',
          });
        }
      }
    });
  }

  const items = data.rooms.flatMap((record) => {
    const item = catalog.find((candidate) => candidate.id === record.id);
    if (item) return [{ ...item, savedAt: record.savedAt }];
    return record.listing
      ? [
          {
            id: record.id,
            listing: record.listing,
            imageUrl: record.listing.image.src,
            savedAt: record.savedAt,
            fixedCostMonthly: fixedMonthlyCost(record.listing),
            costNote: record.listing.costNote,
          },
        ]
      : [];
  });

  return (
    <Context.Provider
      value={{
        catalog,
        items,
        searches: data.searches,
        saveRoom,
        saveSearch,
        removeSearch,
        toggleSearchNotification,
      }}
    >
      {children}
    </Context.Provider>
  );
}

const subscribeToContext = () => () => {};
export function useSavedRentals() {
  const value = useContext(Context);
  if (!value) throw new Error('SavedDataProvider is required');
  const serverSnapshot = useMemo<SavedContext>(
    () => ({ ...value, items: [], searches: [] }),
    [value],
  );
  return useSyncExternalStore(
    subscribeToContext,
    () => value,
    () => serverSnapshot,
  );
}
export function SavedRoomCount() {
  return useSavedRentals().items.length;
}
