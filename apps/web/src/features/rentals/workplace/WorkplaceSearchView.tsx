'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bath,
  ChevronDown,
  CookingPot,
  Crosshair,
  FilterX,
  Loader2,
  LocateFixed,
  MapPin,
  MapPinOff,
  RefreshCw,
  Snowflake,
  X,
} from '@/components/ui/icons';
import { useToast } from '@/components/providers/ToastProvider';
import { WorkplaceRoomCard } from './WorkplaceRoomCard';
import {
  DEFAULT_RADIUS_KM,
  PRICE_OPTIONS,
  RADIUS_OPTIONS,
  ROOM_TYPES,
  emptyWorkplaceFilters,
  nearbyRooms,
  listingFacts,
} from './filter';
import type { WorkplaceFilters, WorkplaceLocation, WorkplacePreview } from './types';
import type { RentalListing } from '@dwell/types';
import { SearchableSelect } from '@/features/rentals/components/search/SearchableSelect';
import { VIETNAM_PROVINCES, type WardOption } from '@/features/rentals/data/administrative-units';

type ApiEnvelope<T> = {
  success: boolean;
  data?: T;
  meta?: { total?: number };
  error?: { message?: string };
};

const WorkplaceMap = dynamic(() => import('./WorkplaceMap'), {
  ssr: false,
  loading: () => (
    <div
      role="status"
      className="flex h-full items-center justify-center bg-[#EAEEF3] text-sm text-[#475467]"
    >
      <Loader2 size={18} className="mr-2 animate-spin text-[#193158]" />
      Đang tải bản đồ…
    </div>
  ),
});

const WorkplaceLocationPicker = dynamic(() => import('./WorkplaceLocationPicker'), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center bg-[#EAEEF3] text-sm text-[#475467]">
      <Loader2 size={18} className="mr-2 animate-spin text-[#193158]" />
      Đang mở bản đồ chọn vị trí…
    </div>
  ),
});

export function WorkplaceSearchView({ data }: { data: WorkplacePreview }) {
  const [place, setPlace] = useState<WorkplaceLocation>(data.locations[0]);
  const [catalog, setCatalog] = useState<WorkplacePreview>({
    locations: data.locations,
    rooms: [],
  });
  const [radiusKm, setRadiusKm] = useState(DEFAULT_RADIUS_KM);
  const [roomsLoading, setRoomsLoading] = useState(true);
  const [roomsError, setRoomsError] = useState('');
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerPoint, setPickerPoint] = useState(() => ({
    lat: data.locations[0].lat,
    lng: data.locations[0].lng,
  }));
  const [pickerZoom, setPickerZoom] = useState(16);
  const [locating, setLocating] = useState(false);
  const [pickerError, setPickerError] = useState('');
  const [provinceCode, setProvinceCode] = useState('79');
  const [wardCode, setWardCode] = useState('');
  const [wards, setWards] = useState<WardOption[]>([]);
  const [wardsLoading, setWardsLoading] = useState(false);

  const [filters, setFilters] = useState<WorkplaceFilters>(emptyWorkplaceFilters);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [typeMenuOpen, setTypeMenuOpen] = useState(false);

  const [mapError, setMapError] = useState(false);
  const [, setMapReady] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [recenter, setRecenter] = useState(0);
  const [fitAll, setFitAll] = useState(true);

  const { notify } = useToast();
  const typeMenuRef = useRef<HTMLDivElement>(null);

  const rooms = useMemo(
    () => nearbyRooms(catalog, place, filters, 'distance', radiusKm),
    [catalog, place, filters, radiusKm],
  );
  const selectedRoom = useMemo(
    () => (selectedId ? (rooms.find((room) => room.listing.id === selectedId) ?? null) : null),
    [rooms, selectedId],
  );

  useEffect(() => {
    if (!pickerOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [pickerOpen]);

  useEffect(() => {
    const controller = new AbortController();
    async function loadRooms() {
      setRoomsLoading(true);
      setRoomsError('');
      const params = new URLSearchParams({
        latitude: String(place.lat),
        longitude: String(place.lng),
        radiusKm: String(radiusKm),
        page: '1',
        limit: '50',
        sort: 'distance',
      });
      try {
        const response = await fetch(`/api/workplace?${params}`, { signal: controller.signal });
        const body = (await response.json()) as ApiEnvelope<RentalListing[]>;
        if (!response.ok || !body.success || !body.data) {
          throw new Error(body.error?.message || 'Không tải được danh sách phòng.');
        }
        const rows = body.data.flatMap((listing) => {
          const facts = listingFacts(listing);
          return facts ? [{ listing, facts }] : [];
        });
        setCatalog((current) => ({ ...current, rooms: rows }));
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return;
        setCatalog((current) => ({ ...current, rooms: [] }));
        setRoomsError(error instanceof Error ? error.message : 'Không tải được danh sách phòng.');
      } finally {
        if (!controller.signal.aborted) setRoomsLoading(false);
      }
    }
    void loadRooms();
    return () => controller.abort();
  }, [place, radiusKm]);

  useEffect(() => {
    if (!pickerOpen || !provinceCode) {
      return;
    }
    const controller = new AbortController();
    fetch(`/api/administrative-units?provinceCode=${encodeURIComponent(provinceCode)}`, {
      signal: controller.signal,
    })
      .then(async (response) => {
        const body = (await response.json()) as ApiEnvelope<WardOption[]>;
        if (!response.ok || !body.success || !body.data) throw new Error();
        setWards(body.data);
      })
      .catch((error: unknown) => {
        if (!(error instanceof DOMException && error.name === 'AbortError')) {
          setWards([]);
          setPickerError('Không tải được danh sách phường/xã. Bạn vẫn có thể chọn trên bản đồ.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setWardsLoading(false);
      });
    return () => controller.abort();
  }, [pickerOpen, provinceCode]);

  const isAnyFilterActive = useMemo(() => {
    return Boolean(
      filters.price ||
      filters.types.length ||
      filters.quick.length ||
      filters.minPrice ||
      filters.maxPrice ||
      filters.minSize ||
      filters.maxSize ||
      filters.amenities.length ||
      filters.rules.length ||
      filters.building.length ||
      filters.fees.length ||
      filters.knownFixed ||
      filters.people,
    );
  }, [filters]);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (typeMenuRef.current && !typeMenuRef.current.contains(e.target as Node)) {
        setTypeMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const handleSelectPlace = (p: WorkplaceLocation) => {
    setPlace(p);
    setSelectedId(null);
    setMapError(false);
    setMapReady(false);
    setFitAll(true);
    setRecenter((n) => n + 1);
    setAttempt((n) => n + 1);
    notify({ message: 'Đang tìm quanh vị trí đã chọn.' });
  };

  const openLocationPicker = () => {
    setPickerPoint({ lat: place.lat, lng: place.lng });
    setPickerZoom(16);
    setPickerError('');
    setWardsLoading(true);
    setPickerOpen(true);
  };

  const useCurrentLocation = () => {
    if (!navigator.geolocation) {
      setPickerError('Trình duyệt này không hỗ trợ lấy vị trí hiện tại.');
      return;
    }
    setLocating(true);
    setPickerError('');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setPickerPoint({ lat: coords.latitude, lng: coords.longitude });
        setPickerZoom(17);
        setLocating(false);
      },
      () => {
        setPickerError('Không lấy được vị trí. Hãy cấp quyền vị trí hoặc chọn ghim thủ công.');
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 30_000 },
    );
  };

  const confirmPickerLocation = () => {
    const selectedWardObj = wards.find((w) => w.code === wardCode);
    const selectedProvObj = VIETNAM_PROVINCES.find((p) => p.code === provinceCode);
    const labelName = selectedWardObj
      ? `${selectedWardObj.name}${selectedProvObj ? `, ${selectedProvObj.name.replace(/^Thành phố /, 'TP. ')}` : ''}`
      : 'Vị trí đã chọn trên bản đồ';
    handleSelectPlace({
      name: labelName,
      address: '',
      lat: pickerPoint.lat,
      lng: pickerPoint.lng,
    });
    setPickerOpen(false);
  };

  const clearAllFilters = () => {
    setFilters(emptyWorkplaceFilters());
    notify({ message: 'Đã đặt lại bộ lọc.' });
  };

  const toggleQuickFilter = (key: string) => {
    setFilters((prev) => ({
      ...prev,
      quick: prev.quick.includes(key) ? prev.quick.filter((k) => k !== key) : [...prev.quick, key],
    }));
  };

  const toggleRoomType = (type: string) => {
    setFilters((prev) => ({
      ...prev,
      types: prev.types.includes(type)
        ? prev.types.filter((t) => t !== type)
        : [...prev.types, type],
    }));
  };

  const handleSelectRoom = useCallback((id: string | null) => {
    setSelectedId(id);
  }, []);

  return (
    <div
      className="workplace-workspace flex flex-col"
      data-dwell-workplace-place={place.name}
      data-dwell-workplace-radius={String(radiusKm)}
      data-dwell-workplace-total={roomsLoading ? '' : String(rooms.length)}
    >
      {/* Compact Header & Map Filter Toolbar */}
      <section className="rounded-xl border border-[#E5E7EB] bg-white p-2.5 shadow-2xs sm:p-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#E8EFF8] text-[#193158]">
              <MapPin size={17} />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <h1 className="truncate text-[14px] font-semibold text-[#193158] sm:text-[16px]">
                  {place.name}
                </h1>
              </div>
              <p id="resultCount" className="num truncate text-[12px] text-[#667085]">
                {roomsLoading
                  ? 'Đang tải căn trọ trên bản đồ…'
                  : `Có ${rooms.length} căn trọ trong bán kính ${radiusKm} km`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={openLocationPicker}
            className="flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#193158] px-3 text-[12.5px] font-semibold text-white transition-colors hover:bg-[#24426E] active:scale-[0.98] sm:px-3.5 sm:text-[13px]"
          >
            <MapPin size={14} />
            <span>Đổi vị trí</span>
          </button>
        </div>

        {/* Single-Row Scrollable Quick Filters */}
        <div className="quick-areas mt-2.5 flex items-center gap-1.5 overflow-x-auto border-t border-[#EDF0F4] pt-2.5 sm:flex-wrap sm:gap-2 sm:overflow-visible">
          <div
            className="inline-flex h-8.5 shrink-0 rounded-lg border border-[#D4DAE3] bg-white p-0.5 sm:h-9"
            aria-label="Bán kính tìm kiếm"
          >
            {RADIUS_OPTIONS.map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={radiusKm === value}
                onClick={() => setRadiusKm(value)}
                className={`rounded-md px-2.5 text-[12px] font-semibold transition-colors sm:px-3 sm:text-[12.5px] ${
                  radiusKm === value
                    ? 'bg-[#193158] text-white'
                    : 'text-[#475467] hover:bg-[#F4F6F8]'
                }`}
              >
                {value} km
              </button>
            ))}
          </div>

          <div className="w-[120px] shrink-0">
            <SearchableSelect
              name="workplace-price"
              value={filters.price}
              options={Object.entries(PRICE_OPTIONS).map(([value, label]) => ({ value, label }))}
              onChange={(price) => setFilters((prev) => ({ ...prev, price }))}
              searchable={false}
              placeholder="Giá thuê"
              variant="compact"
            />
          </div>

          <div ref={typeMenuRef} className="relative shrink-0">
            <button
              type="button"
              id="typeBtn"
              data-open={filters.types.length > 0}
              aria-expanded={typeMenuOpen}
              onClick={() => setTypeMenuOpen(!typeMenuOpen)}
              className="chev-btn flex h-8.5 items-center gap-1.5 rounded-lg border border-[#D4DAE3] bg-white px-2.5 text-[12px] text-[#344054] transition-colors hover:border-[#193158] sm:h-9 sm:px-3 sm:text-[12.5px]"
            >
              <span>
                {filters.types.length ? `Loại phòng · ${filters.types.length}` : 'Loại phòng'}
              </span>
              <ChevronDown size={13} className="text-[#667085]" />
            </button>
            <div
              aria-hidden="true"
              onClick={() => setTypeMenuOpen(false)}
              className={`fixed inset-0 z-[9980] touch-none bg-navy/50 transition-[opacity,visibility] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] sm:hidden ${
                typeMenuOpen
                  ? 'visible pointer-events-auto opacity-100 [transition-delay:0ms,0ms]'
                  : 'invisible pointer-events-none opacity-0 [transition-delay:0ms,250ms]'
              }`}
            />
            <div
              id="typeMenu"
              aria-hidden={!typeMenuOpen}
              className={`fixed inset-x-0 bottom-0 z-[9985] w-full transform-gpu rounded-t-2xl border-t border-[#E5E7EB] bg-white px-4 pt-2.5 pb-[max(1.1rem,env(safe-area-inset-bottom))] shadow-[0_-12px_36px_rgba(14,33,64,0.22)] transition-[transform,opacity,visibility] duration-270 ease-[cubic-bezier(0.22,1,0.36,1)] sm:absolute sm:inset-x-auto sm:bottom-auto sm:left-0 sm:z-40 sm:mt-1 sm:w-[210px] sm:rounded-xl sm:border sm:p-2 sm:shadow-[0_12px_32px_-12px_rgba(16,33,64,0.35)] ${
                typeMenuOpen
                  ? 'visible pointer-events-auto translate-y-0 opacity-100 [transition-delay:0ms,0ms,0ms] will-change-transform'
                  : 'invisible pointer-events-none translate-y-full opacity-100 [transition-delay:0ms,0ms,270ms] sm:translate-y-1 sm:opacity-0'
              }`}
            >
              <div
                aria-hidden="true"
                className="mx-auto mb-2 h-1 w-9 rounded-full bg-[#D4DAE3] sm:hidden"
              />
              <div className="mb-1.5 flex items-center justify-between border-b border-border pb-2 sm:hidden">
                <span className="text-sm font-semibold text-navy">Chọn loại phòng</span>
                <button
                  type="button"
                  aria-label="Đóng chọn loại phòng"
                  onClick={() => setTypeMenuOpen(false)}
                  className="flex size-7 items-center justify-center rounded-md text-muted"
                >
                  <X size={16} />
                </button>
              </div>
              {ROOM_TYPES.map((t) => (
                <label
                  key={t}
                  className="flex min-h-10 cursor-pointer items-center gap-2.5 rounded-md px-2 py-1.5 text-[13.5px] text-[#344054] hover:bg-[#F7F8FA] sm:min-h-0 sm:gap-2 sm:text-[12.5px]"
                >
                  <input
                    type="checkbox"
                    checked={filters.types.includes(t)}
                    onChange={() => toggleRoomType(t)}
                    className="h-4 w-4 rounded-[4px] border-[#C6CDD9] text-[#193158] focus:ring-[#193158]"
                  />
                  {t}
                </label>
              ))}
            </div>
          </div>

          <button
            type="button"
            aria-pressed={filters.quick.includes('wc')}
            onClick={() => toggleQuickFilter('wc')}
            className="quick-chip flex h-8.5 shrink-0 items-center gap-1 rounded-lg border border-[#D4DAE3] bg-white px-2.5 text-[12px] text-[#344054] transition-colors hover:border-[#193158] sm:h-9 sm:px-3 sm:text-[12.5px]"
          >
            <Bath size={13} className="text-[#667085]" />
            WC riêng
          </button>
          <button
            type="button"
            aria-pressed={filters.quick.includes('ac')}
            onClick={() => toggleQuickFilter('ac')}
            className="quick-chip flex h-8.5 shrink-0 items-center gap-1 rounded-lg border border-[#D4DAE3] bg-white px-2.5 text-[12px] text-[#344054] transition-colors hover:border-[#193158] sm:h-9 sm:px-3 sm:text-[12.5px]"
          >
            <Snowflake size={13} className="text-[#667085]" />
            Máy lạnh
          </button>
          <button
            type="button"
            aria-pressed={filters.quick.includes('kitchen')}
            onClick={() => toggleQuickFilter('kitchen')}
            className="quick-chip flex h-8.5 shrink-0 items-center gap-1 rounded-lg border border-[#D4DAE3] bg-white px-2.5 text-[12px] text-[#344054] transition-colors hover:border-[#193158] sm:h-9 sm:px-3 sm:text-[12.5px]"
          >
            <CookingPot size={13} className="text-[#667085]" />
            Bếp riêng
          </button>

          {isAnyFilterActive && (
            <button
              type="button"
              id="clearFilters"
              onClick={clearAllFilters}
              className="flex h-8.5 shrink-0 items-center gap-1 rounded-lg px-2 text-[12px] font-medium text-[#B42318] hover:underline sm:h-9 sm:text-[12.5px]"
            >
              Xóa lọc
            </button>
          )}
        </div>
      </section>

      {/* Full-Width Interactive Map Section */}
      <section className="mt-2.5 min-w-0 flex-1 sm:mt-3" aria-label="Bản đồ phòng trọ">
        <div className="relative h-[calc(100dvh-296px)] min-h-[380px] overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-xs sm:h-[600px] lg:h-[640px]">
          <WorkplaceMap
            key={`${place.name}-${attempt}`}
            place={place}
            rooms={rooms}
            selectedId={selectedId}
            onSelect={handleSelectRoom}
            onFailure={() => setMapError(true)}
            onReady={() => setMapReady(true)}
            recenter={recenter}
            fitAll={fitAll}
            radiusKm={radiusKm}
          />

          {/* Top-Right Floating Map Controls */}
          <div className="absolute top-2.5 right-2.5 z-[500] flex flex-wrap justify-end gap-1.5 sm:top-3 sm:right-3 sm:gap-2">
            <button
              type="button"
              id="fitCompany"
              onClick={() => {
                setFitAll(false);
                setRecenter((n) => n + 1);
              }}
              className="flex h-8 items-center gap-1.5 rounded-lg border border-[#D4DAE3] bg-white/95 px-2.5 text-[11.5px] font-medium text-[#193158] shadow-sm backdrop-blur-xs transition-colors hover:border-[#193158]"
            >
              <Crosshair size={13} />
              Về vị trí chọn
            </button>
            <button
              type="button"
              id="fitAll"
              onClick={() => {
                setFitAll(true);
                setRecenter((n) => n + 1);
              }}
              className="flex h-8 items-center gap-1.5 rounded-lg border border-[#D4DAE3] bg-white/95 px-2.5 text-[11.5px] font-medium text-[#193158] shadow-sm backdrop-blur-xs transition-colors hover:bg-[#F7F8FA]"
            >
              Xem tất cả ({roomsLoading ? '…' : rooms.length})
            </button>
          </div>

          {/* Subtle Guide Badge when no room pin is tapped */}
          {!roomsLoading && rooms.length > 0 && !selectedRoom && (
            <div className="pointer-events-none absolute bottom-3 left-1/2 z-[450] -translate-x-1/2 whitespace-nowrap rounded-full border border-[#D4DAE3]/80 bg-white/95 px-3.5 py-1.5 text-[11.5px] font-medium text-[#193158] shadow-md backdrop-blur-xs">
              Chạm vào mức giá trên bản đồ để xem chi tiết căn trọ
            </div>
          )}

          {/* Empty State Overlay on Map */}
          {!roomsLoading && rooms.length === 0 && !mapError && (
            <div
              id="listState"
              className="absolute inset-x-3 bottom-3 z-[550] mx-auto max-w-md rounded-2xl border border-[#E5E7EB] bg-white/98 p-4 text-center shadow-lg backdrop-blur-xs"
            >
              {isAnyFilterActive ? (
                <>
                  <FilterX size={22} className="mx-auto text-[#98A2B3]" />
                  <p className="mt-1.5 text-[13.5px] font-semibold text-[#202938]">
                    Không có căn trọ khớp bộ lọc trong bán kính {radiusKm} km
                  </p>
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className="mt-2.5 inline-flex h-8.5 items-center gap-1.5 rounded-lg bg-[#193158] px-3.5 text-[12px] font-semibold text-white"
                  >
                    Xóa bộ lọc
                  </button>
                </>
              ) : (
                <>
                  <MapPinOff size={22} className="mx-auto text-[#98A2B3]" />
                  <p className="mt-1.5 text-[13.5px] font-semibold text-[#202938]">
                    {roomsError || `Chưa có căn trọ trong bán kính ${radiusKm} km quanh vị trí này`}
                  </p>
                  <div className="mt-2.5 flex justify-center gap-2">
                    {radiusKm < 10 && (
                      <button
                        type="button"
                        onClick={() => setRadiusKm(10)}
                        className="inline-flex h-8.5 items-center rounded-lg border border-[#D4DAE3] bg-white px-3 text-[12px] font-medium text-[#193158]"
                      >
                        Mở rộng 10 km
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={openLocationPicker}
                      className="inline-flex h-8.5 items-center rounded-lg bg-[#193158] px-3.5 text-[12px] font-semibold text-white"
                    >
                      Chọn vị trí khác
                    </button>
                  </div>
                </>
              )}
            </div>
          )}

          {/* Selected Room Floating Card on Map */}
          {!roomsLoading && selectedRoom && (
            <div className=" absolute inset-x-2.5 bottom-2.5 z-[600] sm:inset-x-auto sm:bottom-4 sm:left-1/2 sm:w-[460px] sm:-translate-x-1/2">
              <WorkplaceRoomCard room={selectedRoom} selected onClose={() => setSelectedId(null)} />
            </div>
          )}

          {/* Map Error Overlay */}
          {mapError && (
            <div
              id="mapError"
              className="absolute inset-0 z-[700] flex flex-col items-center justify-center gap-2 bg-[#F7F8FA] px-8 text-center"
            >
              <MapPinOff size={28} className="text-[#98A2B3]" />
              <p className="text-[13px] font-medium text-[#202938]">
                Bản đồ tạm thời chưa tải được. Vui lòng thử lại.
              </p>
              <button
                type="button"
                id="retryMap"
                aria-label="Tải lại bản đồ"
                title="Tải lại bản đồ"
                onClick={() => {
                  setMapError(false);
                  setMapReady(false);
                  setAttempt((n) => n + 1);
                }}
                className="mt-1 inline-flex size-9 items-center justify-center rounded-lg border border-[#D4DAE3] bg-white text-[#193158] transition-colors hover:border-[#193158] hover:bg-slate-50"
              >
                <RefreshCw size={15} />
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Location Picker Modal / Bottom Sheet */}
      <div
        aria-hidden={!pickerOpen}
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            setPickerOpen(false);
          }
        }}
        className={`fixed inset-0 z-[9990] flex items-end justify-center bg-[#0E2140]/50 p-0 transition-[opacity,visibility] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] sm:items-center sm:p-6 ${
          pickerOpen
            ? 'visible pointer-events-auto opacity-100 [transition-delay:0ms,0ms]'
            : 'invisible pointer-events-none opacity-0 [transition-delay:0ms,250ms]'
        }`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="locationPickerTitle"
      >
        <div
          className={`flex h-[86dvh] w-full max-w-[860px] transform-gpu flex-col overflow-hidden rounded-t-2xl bg-white shadow-[0_-12px_36px_rgba(14,33,64,0.24)] transition-transform duration-270 ease-[cubic-bezier(0.22,1,0.36,1)] sm:h-[min(700px,88dvh)] sm:rounded-2xl sm:shadow-[0_24px_80px_-24px_rgba(16,33,64,0.65)] ${
            pickerOpen
              ? 'translate-y-0 will-change-transform sm:scale-100'
              : 'translate-y-full sm:translate-y-4 sm:scale-98'
          }`}
        >
          <div
            aria-hidden="true"
            className="mx-auto mt-2 h-1 w-9 shrink-0 rounded-full bg-[#D4DAE3] sm:hidden"
          />
          <div className="flex items-center justify-between gap-3 border-b border-[#E5E7EB] px-4 py-2.5 sm:px-5 sm:py-3">
            <div>
              <h2 id="locationPickerTitle" className="text-[15px] font-semibold text-[#193158]">
                Chọn vị trí cần tìm quanh
              </h2>
              <p className="text-[12px] text-[#667085]">
                Chạm trên bản đồ hoặc chọn khu vực để đặt ghim
              </p>
            </div>
            <button
              type="button"
              aria-label="Đóng bản đồ chọn vị trí"
              onClick={() => setPickerOpen(false)}
              className="flex size-8 shrink-0 items-center justify-center rounded-lg text-[#667085] hover:bg-[#F4F5F7]"
            >
              <X size={18} />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2 border-b border-[#E5E7EB] bg-[#F8FAFC] px-3 py-2.5 sm:gap-3 sm:px-5 sm:py-3">
            <SearchableSelect
              name="workplace-province"
              label="Tỉnh / Thành phố"
              value={provinceCode}
              options={VIETNAM_PROVINCES.map((province) => ({
                value: province.code,
                label: province.name,
              }))}
              onChange={(code) => {
                setProvinceCode(code);
                setWardCode('');
                setWards([]);
                setWardsLoading(true);
                setPickerError('');
                const province = VIETNAM_PROVINCES.find((item) => item.code === code);
                if (province?.latitude != null && province.longitude != null) {
                  setPickerPoint({ lat: province.latitude, lng: province.longitude });
                  setPickerZoom(11);
                }
              }}
              searchPlaceholder="Tìm tỉnh/thành..."
              variant="filter"
            />

            <SearchableSelect
              name="workplace-ward"
              label="Phường / Xã"
              value={wardCode}
              options={wards.map((ward) => ({ value: ward.code, label: ward.name }))}
              onChange={(code) => {
                setWardCode(code);
                setPickerError('');
                const ward = wards.find((item) => item.code === code);
                if (ward?.latitude != null && ward.longitude != null) {
                  setPickerPoint({ lat: ward.latitude, lng: ward.longitude });
                  setPickerZoom(15);
                }
              }}
              searchable
              searchPlaceholder="Tìm phường/xã..."
              placeholder="Chọn phường/xã"
              disabled={!wardsLoading && !wards.length}
              loading={wardsLoading}
              loadingMessage="Đang tải…"
              variant="filter"
            />
          </div>

          <div className="relative min-h-0 flex-1 bg-[#EAEEF3]">
            {pickerOpen && (
              <WorkplaceLocationPicker
                latitude={pickerPoint.lat}
                longitude={pickerPoint.lng}
                zoom={pickerZoom}
                onChange={(lat, lng) => {
                  setPickerPoint({ lat, lng });
                  setPickerError('');
                }}
              />
            )}
            <button
              type="button"
              onClick={useCurrentLocation}
              disabled={locating}
              className="absolute top-3 left-14 z-[500] flex h-9 items-center gap-1.5 rounded-lg border border-[#D4DAE3] bg-white px-3 text-[12px] font-medium text-[#193158] shadow-md transition-colors hover:bg-[#F7F8FA] disabled:cursor-wait disabled:opacity-70"
            >
              {locating ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <LocateFixed size={14} />
              )}
              Vị trí hiện tại
            </button>
          </div>

          <div className="border-t border-[#E5E7EB] px-4 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-5 sm:py-3">
            {pickerError && <p className="mb-2 text-[12px] text-[#B42318]">{pickerError}</p>}
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                className="h-10 flex-1 rounded-lg border border-[#D4DAE3] bg-white px-4 text-[13px] font-medium text-[#344054] hover:bg-[#F7F8FA] sm:flex-initial"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={confirmPickerLocation}
                className="h-10 flex-1 rounded-lg bg-[#193158] px-5 text-[13px] font-semibold text-white hover:bg-[#24426E] sm:flex-initial"
              >
                Xác nhận vị trí
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
