'use client';
import {
  createContext,
  useContext,
  useMemo,
  useCallback,
  useEffect,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { useToast } from '@/components/providers/ToastProvider';
import { useSession } from '@/lib/auth-session';
import type { RentalListing } from '@dwell/types';
import { savedListingSnapshot } from '../../utils/saved-listing-snapshot';
import { fixedMonthlyCost } from '../../utils/costs';
import type { SavedListingItem, SavedSearchItem } from '../../types';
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
function subscribe(cb: () => void) {
  window.addEventListener('storage', cb);
  window.addEventListener(event, cb);
  return () => {
    window.removeEventListener('storage', cb);
    window.removeEventListener(event, cb);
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
function parse(raw: string, fallback: SavedData): SavedData {
  try {
    const d = JSON.parse(raw);
    if (!d || !Array.isArray(d.rooms) || !Array.isArray(d.searches)) return fallback;
    return {
      rooms: d.rooms
        .filter(
          (r: SavedRoomRecord) => r && typeof r.id === 'string' && typeof r.savedAt === 'string',
        )
        .map((r: SavedRoomRecord) => ({
          id: r.id,
          savedAt: r.savedAt,
          listing: savedListingSnapshot(r.listing),
        })),
      searches: d.searches.filter(
        (s: SavedSearchItem) =>
          s &&
          typeof s.id === 'string' &&
          typeof s.title === 'string' &&
          typeof s.searchHref === 'string' &&
          s.searchHref.startsWith('/search') &&
          typeof s.savedAt === 'string' &&
          typeof s.notificationsEnabled === 'boolean' &&
          Array.isArray(s.filters) &&
          s.filters.every((f) => typeof f === 'string'),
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
export function SavedDataProvider({
  catalog,
  defaultIds,
  defaultSearches,
  children,
}: {
  catalog: SavedListingItem[];
  defaultIds: string[];
  defaultSearches: SavedSearchItem[];
  children: ReactNode;
}) {
  const { session } = useSession();
  const key = `dwell:saved:v2:${session?.id || 'guest'}`;
  const fallback = useMemo<SavedData>(
    () => ({
      rooms: session?.sample
        ? defaultIds.map((id) => ({
            id,
            savedAt: catalog.find((c) => c.id === id)?.savedAt || '24/10/2026',
          }))
        : [],
      searches: session?.sample ? defaultSearches : [],
    }),
    [session?.sample, defaultIds, defaultSearches, catalog],
  );
  const getSnapshot = useCallback(() => read(key), [key]);
  const raw = useSyncExternalStore(subscribe, getSnapshot, () => '');
  const data = useMemo(() => parse(raw, fallback), [raw, fallback]);
  const { notify } = useToast();
  useEffect(() => {
    try {
      const ids = catalog
        .filter((item) => localStorage.getItem(`dwell:saved:${item.id}`) === 'true')
        .map((item) => item.id);
      if (!ids.length) return;
      const existing = parse(read(key), fallback);
      write(key, {
        ...existing,
        rooms: [
          ...existing.rooms,
          ...ids
            .filter((id) => !existing.rooms.some((r) => r.id === id))
            .map((id) => ({
              id,
              savedAt: new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' }).format(
                new Date(),
              ),
            })),
        ],
      });
      ids.forEach((id) => localStorage.removeItem(`dwell:saved:${id}`));
    } catch {
      /* Migration can be retried when storage becomes available. */
    }
  }, [catalog, key, fallback]);
  useEffect(() => {
    if (!session?.id) return;
    const guestKey = 'dwell:saved:v2:guest';
    const guest = parse(read(guestKey), { rooms: [], searches: [] });
    if (!guest.rooms.length && !guest.searches.length) return;
    const current = parse(read(key), fallback);
    try {
      write(key, {
        rooms: [
          ...current.rooms,
          ...guest.rooms.filter((g) => !current.rooms.some((r) => r.id === g.id)),
        ],
        searches: [
          ...current.searches,
          ...guest.searches.filter(
            (g) => !current.searches.some((s) => s.searchHref === g.searchHref),
          ),
        ],
      });
      write(guestKey, { rooms: [], searches: [] });
    } catch {
      window.dispatchEvent(new Event(event));
    }
  }, [session?.id, key, fallback]);
  function update(next: SavedData, message = 'Đã cập nhật danh sách lưu trên trình duyệt này.') {
    try {
      write(key, next);
      notify({ id: 'saved-data', message });
    } catch {
      window.dispatchEvent(new Event(event));
      notify({
        id: 'saved-data',
        tone: 'warning',
        message: 'Trình duyệt không cho lưu lâu dài. Thay đổi được giữ trong phiên trang đang mở.',
      });
    }
  }
  function saveRoom(id: string, saved: boolean, listing?: RentalListing) {
    const current = parse(read(key), fallback);
    const rooms = current.rooms.filter((r) => r.id !== id);
    const snapshot = savedListingSnapshot(listing);
    if (saved && !snapshot && !catalog.some((c) => c.id === id)) {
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
        savedAt: new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' }).format(
          new Date(),
        ),
      });
    update({ ...current, rooms }, saved ? 'Đã lưu tin trên trình duyệt này.' : 'Đã bỏ lưu tin.');
  }
  function saveSearch(href: string) {
    const current = parse(read(key), fallback);
    const existing = current.searches.find((s) => s.searchHref === href);
    if (existing) {
      update({ ...current, searches: current.searches.filter((s) => s.id !== existing.id) });
      return;
    }
    const params = new URL(href, window.location.origin).searchParams;
    const district = params.get('district');
    const filters = [
      district,
      ...params.getAll('types'),
      params.get('typeLabel'),
      params.get('minPrice')
        ? `Từ ${Number(params.get('minPrice')).toLocaleString('vi-VN')} đ`
        : null,
      params.get('maxPrice')
        ? `Đến ${Number(params.get('maxPrice')).toLocaleString('vi-VN')} đ`
        : null,
      ...params.getAll('amenities'),
    ].filter((v): v is string => Boolean(v));
    update({
      ...current,
      searches: [
        {
          id: crypto.randomUUID(),
          title: district ? `Tìm nhà tại ${district}` : 'Tìm nhà theo bộ lọc đã chọn',
          savedAt: new Intl.DateTimeFormat('vi-VN').format(new Date()),
          filters,
          searchHref: href,
          notificationsEnabled: false,
        },
        ...current.searches,
      ],
    });
  }
  const items = data.rooms.flatMap((record) => {
    const item = catalog.find((c) => c.id === record.id);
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
        removeSearch: (id) =>
          update({ ...data, searches: data.searches.filter((s) => s.id !== id) }),
        toggleSearchNotification: (id) =>
          update({
            ...data,
            searches: data.searches.map((s) =>
              s.id === id ? { ...s, notificationsEnabled: !s.notificationsEnabled } : s,
            ),
          }),
      }}
    >
      {children}
    </Context.Provider>
  );
}
// Context may update before a streamed Suspense boundary has hydrated. During that
// boundary's first render, expose the same guest state used to generate its HTML;
// React then switches to the live context without discarding browser-saved data.
// Context already re-renders consumers when the live value changes.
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
