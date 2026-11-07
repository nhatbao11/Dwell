'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bath,
  ChevronDown,
  ChevronRight,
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
  SORT_OPTIONS,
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
  const [pickerOpen, setPickerOpen] = useState(true);
  const [pickerPoint, setPickerPoint] = useState(() => ({
    lat: data.locations[0].lat,
    lng: data.locations[0].lng,
  }));
  const [pickerZoom, setPickerZoom] = useState(17);
  const [locating, setLocating] = useState(false);
  const [pickerError, setPickerError] = useState('');
  const [provinceCode, setProvinceCode] = useState('79');
  const [wardCode, setWardCode] = useState('');
  const [wards, setWards] = useState<WardOption[]>([]);
  const [wardsLoading, setWardsLoading] = useState(true);

  const [filters, setFilters] = useState<WorkplaceFilters>(emptyWorkplaceFilters);
  const [sort, setSort] = useState('distance');
  const [selectedId, setSelectedId] = useState<string | null>('LST-000926');
  const [typeMenuOpen, setTypeMenuOpen] = useState(false);

  const [mapError, setMapError] = useState(false);
  const [, setMapReady] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [recenter, setRecenter] = useState(0);
  const [fitAll, setFitAll] = useState(true);

  const { notify } = useToast();
  const typeMenuRef = useRef<HTMLDivElement>(null);

  // Filtered rooms
  const rooms = useMemo(
    () => nearbyRooms(catalog, place, filters, sort, radiusKm),
    [catalog, place, filters, radiusKm, sort],
  );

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

  // Close menus on outside click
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
    notify({ message: `Đã chuyển vị trí tìm quanh: ${p.name}` });
  };

  const openLocationPicker = () => {
    setPickerPoint({ lat: place.lat, lng: place.lng });
    setPickerZoom(17);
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
        setPickerZoom(18);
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
    handleSelectPlace({
      name: 'Vị trí công ty đã chọn',
      address: `${pickerPoint.lat.toFixed(6)}, ${pickerPoint.lng.toFixed(6)}`,
      lat: pickerPoint.lat,
      lng: pickerPoint.lng,
    });
    setPickerOpen(false);
  };

  const clearAllFilters = () => {
    setFilters(emptyWorkplaceFilters());
    notify({ message: 'Đã xóa bộ lọc · vị trí công ty được giữ nguyên' });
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
    if (id) {
      const card = document.querySelector(`[data-card="${id}"]`);
      if (card) {
        card.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
    }
  }, []);

  return (
    <div className="workplace-workspace">
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="flex items-center gap-1.5 text-[12.5px] text-[#667085]"
      >
        <span>Khu vực của tôi</span>
        <ChevronRight size={12} className="text-[#98A2B3]" />
        <span className="font-medium text-[#202938]">Tìm nhà</span>
      </nav>

      {/* Headline & Subtitle */}
      <h1 className="mt-1 text-[26px] font-semibold leading-[34px] tracking-[-0.012em] text-[#193158]">
        Tìm nhà gần nơi làm việc
      </h1>
      <p className="mt-1.5 max-w-[640px] text-[14px] leading-[22px] text-[#667085]">
        Chọn vị trí công ty trên bản đồ để tìm phòng trong bán kính {radiusKm} km.
      </p>

      {/* Search and Filters Panel */}
      <section className="mt-5 rounded-[12px] border border-[#E5E7EB] bg-white p-4">
        <div className="flex flex-col gap-3 rounded-[10px] border border-[#DCE3EC] bg-[#F7F9FC] p-3.5 sm:flex-row sm:items-center">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[9px] bg-[#E8EFF8] text-[#193158]">
            <MapPin size={18} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-semibold text-[#202938]">Chọn đúng vị trí công ty</p>
            <p className="mt-0.5 text-[12px] leading-[18px] text-[#667085]">
              Chạm hoặc kéo ghim trên bản đồ; có thể dùng vị trí hiện tại của thiết bị.
            </p>
          </div>
          <button
            type="button"
            onClick={openLocationPicker}
            className="flex h-11 shrink-0 items-center justify-center gap-2 rounded-[8px] bg-[#193158] px-5 text-[13.5px] font-semibold text-white transition-colors hover:bg-[#24426E]"
          >
            <MapPin size={16} />
            Chọn vị trí trên bản đồ
          </button>
        </div>

        {/* Quick Filters Row */}
        <div className="mt-3 flex flex-nowrap items-center gap-2 border-t border-[#EDF0F4] pt-3.5">
          <div
            className="inline-flex h-9 shrink-0 rounded-[8px] border border-[#D4DAE3] bg-white p-0.5"
            aria-label="Bán kính tìm kiếm"
          >
            {RADIUS_OPTIONS.map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={radiusKm === value}
                onClick={() => setRadiusKm(value)}
                className={`rounded-[6px] px-3 text-[12.5px] font-medium transition-colors ${
                  radiusKm === value
                    ? 'bg-[#193158] text-white'
                    : 'text-[#475467] hover:bg-[#F4F6F8]'
                }`}
              >
                {value} km
              </button>
            ))}
          </div>
          {/* Price Filter Select */}
          <div className="w-[124px] shrink-0">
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

          {/* Room Type Dropdown */}
          <div ref={typeMenuRef} className="relative shrink-0">
            <button
              type="button"
              id="typeBtn"
              data-open={filters.types.length > 0}
              aria-expanded={typeMenuOpen}
              onClick={() => setTypeMenuOpen(!typeMenuOpen)}
              className="chev-btn flex h-9 items-center gap-1.5 rounded-[8px] border border-[#D4DAE3] bg-white px-3 text-[12.5px] text-[#344054] transition-colors hover:border-[#193158]"
            >
              <span>
                {filters.types.length ? `Loại phòng · ${filters.types.length}` : 'Loại phòng'}
              </span>
              <ChevronDown size={13} className="text-[#667085]" />
            </button>
            {typeMenuOpen && (
              <div
                id="typeMenu"
                className="absolute left-0 z-40 mt-1 w-[220px] rounded-[10px] border border-[#E5E7EB] bg-white p-2 shadow-[0_12px_32px_-12px_rgba(16,33,64,0.35)]"
              >
                {ROOM_TYPES.map((t) => (
                  <label
                    key={t}
                    className="flex cursor-pointer items-center gap-2 rounded-[6px] px-2 py-1.5 text-[12.5px] text-[#344054] hover:bg-[#F7F8FA]"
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
            )}
          </div>

          {/* Quick Filter Chips */}
          <button
            type="button"
            aria-pressed={filters.quick.includes('wc')}
            onClick={() => toggleQuickFilter('wc')}
            className="quick-chip flex h-9 shrink-0 items-center gap-1.5 rounded-[8px] border border-[#D4DAE3] bg-white px-3 text-[12.5px] text-[#344054] transition-colors hover:border-[#193158]"
          >
            <Bath size={14} className="text-[#667085]" />
            WC riêng
          </button>
          <button
            type="button"
            aria-pressed={filters.quick.includes('ac')}
            onClick={() => toggleQuickFilter('ac')}
            className="quick-chip flex h-9 shrink-0 items-center gap-1.5 rounded-[8px] border border-[#D4DAE3] bg-white px-3 text-[12.5px] text-[#344054] transition-colors hover:border-[#193158]"
          >
            <Snowflake size={14} className="text-[#667085]" />
            Máy lạnh
          </button>
          <button
            type="button"
            aria-pressed={filters.quick.includes('kitchen')}
            onClick={() => toggleQuickFilter('kitchen')}
            className="quick-chip flex h-9 shrink-0 items-center gap-1.5 rounded-[8px] border border-[#D4DAE3] bg-white px-3 text-[12.5px] text-[#344054] transition-colors hover:border-[#193158]"
          >
            <CookingPot size={14} className="text-[#667085]" />
            Bếp riêng
          </button>

          {/* Clear Filters */}
          <button
            type="button"
            id="clearFilters"
            disabled={!isAnyFilterActive}
            onClick={clearAllFilters}
            className={`flex h-9 shrink-0 items-center gap-1.5 rounded-[8px] px-2.5 text-[12.5px] transition-colors ${
              isAnyFilterActive
                ? 'cursor-pointer text-[#B42318] hover:underline'
                : 'cursor-not-allowed text-[#98A2B3]'
            }`}
          >
            Xóa bộ lọc
          </button>
        </div>
      </section>

      {/* Results Grid (List + Map) */}
      <div className="mt-4 grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,40%)_minmax(0,60%)]">
        {/* Left Column: Listings Section */}
        <section className="min-w-0" aria-label="Danh sách phòng quanh công ty">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-[16px] font-semibold text-[#193158]">
                Phòng phù hợp quanh công ty
              </h2>
              <p id="resultCount" className="num mt-1 text-[12.5px] text-[#667085]">
                {roomsLoading
                  ? 'Đang tìm phòng phù hợp…'
                  : `Tìm thấy ${rooms.length} phòng trong bán kính ${radiusKm} km.`}
              </p>
            </div>
            <div className="w-[158px] shrink-0">
              <SearchableSelect
                name="workplace-sort"
                value={sort}
                options={Object.entries(SORT_OPTIONS).map(([value, label]) => ({ value, label }))}
                onChange={setSort}
                searchable={false}
                placeholder="Sắp xếp"
                variant="compact"
              />
            </div>
          </div>

          {/* Cards Scroll Container */}
          {roomsLoading ? (
            <div className="mt-3 flex min-h-40 items-center justify-center rounded-[12px] border border-[#E5E7EB] bg-white text-[12.5px] text-[#667085]">
              <Loader2 size={17} className="mr-2 animate-spin text-[#193158]" />
              Đang tải dữ liệu phòng thật…
            </div>
          ) : rooms.length ? (
            <div
              id="list"
              className="scrollbar-thin mt-3 max-h-[580px] space-y-3 overflow-y-auto pr-1"
            >
              {rooms.map((room) => (
                <WorkplaceRoomCard
                  key={room.listing.id}
                  room={room}
                  selected={room.listing.id === selectedId}
                  onSelect={() => handleSelectRoom(room.listing.id)}
                />
              ))}
            </div>
          ) : (
            <div
              id="listState"
              className="mt-3 rounded-[12px] border border-[#E5E7EB] bg-white px-6 py-12 text-center"
            >
              {isAnyFilterActive ? (
                <>
                  <FilterX size={26} className="mx-auto text-[#98A2B3]" />
                  <p className="mt-3 text-[15px] font-semibold text-[#202938]">
                    Không có phòng đáp ứng tất cả tiêu chí đã chọn.
                  </p>
                  <p className="mt-1 text-[12.5px] text-[#667085]">
                    Bỏ một vài điều kiện để xem thêm phòng trong bán kính {radiusKm} km.
                  </p>
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className="mt-4 inline-flex items-center gap-1.5 rounded-[8px] border border-[#D4DAE3] bg-white px-4 py-2.5 text-[13px] font-medium text-[#193158] transition-colors hover:border-[#193158]"
                  >
                    Xóa bộ lọc
                  </button>
                </>
              ) : (
                <>
                  <MapPinOff size={26} className="mx-auto text-[#98A2B3]" />
                  <p className="mt-3 text-[15px] font-semibold text-[#202938]">
                    {roomsError || `Chưa tìm thấy phòng phù hợp trong bán kính ${radiusKm} km.`}
                  </p>
                  <ul className="mx-auto mt-2 max-w-[320px] space-y-1 text-[12.5px] text-[#667085]">
                    <li>• Chọn lại vị trí công ty trên bản đồ.</li>
                    <li>• Mở rộng bán kính tìm kiếm.</li>
                  </ul>
                  <button
                    type="button"
                    onClick={openLocationPicker}
                    className="mt-4 inline-flex items-center gap-1.5 rounded-[8px] border border-[#D4DAE3] bg-white px-4 py-2.5 text-[13px] font-medium text-[#193158] transition-colors hover:border-[#193158]"
                  >
                    Chọn lại vị trí
                  </button>
                </>
              )}
            </div>
          )}
        </section>

        {/* Right Column: Map Section */}
        <section className="min-w-0" aria-label="Bản đồ quanh công ty">
          <div className="relative h-[620px] overflow-hidden rounded-[12px] border border-[#E5E7EB] bg-white">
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

            {/* Bottom Left Buttons & Legend */}
            <div className="absolute bottom-3 left-3 z-[500] flex flex-wrap gap-2">
              <button
                type="button"
                id="fitCompany"
                onClick={() => {
                  setFitAll(false);
                  setRecenter((n) => n + 1);
                }}
                className="flex h-8 items-center gap-1.5 rounded-[8px] border border-[#D4DAE3] bg-white px-2.5 text-[11.5px] font-medium text-[#193158] shadow-[0_8px_20px_-12px_rgba(16,33,64,0.5)] transition-colors hover:border-[#193158]"
              >
                <Crosshair size={13} />
                Về vị trí công ty
              </button>
              <button
                type="button"
                id="fitAll"
                onClick={() => {
                  setFitAll(true);
                  setRecenter((n) => n + 1);
                }}
                className="flex h-8 items-center gap-1.5 rounded-[8px] border border-[#D4DAE3] bg-white px-2.5 text-[11.5px] font-medium text-[#193158] shadow-[0_12px_24px_-16px_rgba(16,33,64,0.5)] transition-colors hover:bg-[#F7F8FA]"
              >
                Hiển thị tất cả kết quả
              </button>
            </div>

            {/* Radius legend */}
            <div className="pointer-events-none absolute bottom-14 left-3 z-[500] flex items-center gap-2 rounded-[6px] bg-white/90 px-2 py-1 text-[10.5px] text-[#667085]">
              <span className="h-2 w-2 rounded-full border border-[#193158] bg-[#0F7A4D]/20" />
              Bán kính {radiusKm} km
            </div>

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
                <p className="text-[12px] text-[#667085]">
                  Danh sách phòng bên trái vẫn dùng được.
                </p>
                <button
                  type="button"
                  id="retryMap"
                  onClick={() => {
                    setMapError(false);
                    setMapReady(false);
                    setAttempt((n) => n + 1);
                  }}
                  className="mt-1 flex h-9 items-center gap-1.5 rounded-[8px] border border-[#D4DAE3] bg-white px-3 text-[12.5px] font-medium text-[#193158] transition-colors hover:border-[#193158]"
                >
                  <RefreshCw size={13} />
                  Thử lại
                </button>
              </div>
            )}
          </div>
        </section>
      </div>

      {pickerOpen && (
        <div
          className="fixed inset-0 z-[1400] flex items-center justify-center bg-[#0E2140]/50 p-3 backdrop-blur-[1px] sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="locationPickerTitle"
        >
          <div className="flex h-[min(760px,92vh)] w-full max-w-[920px] flex-col overflow-hidden rounded-[14px] bg-white shadow-[0_24px_80px_-24px_rgba(16,33,64,0.65)]">
            <div className="flex items-start justify-between gap-4 border-b border-[#E5E7EB] px-4 py-3.5 sm:px-5">
              <div>
                <h2 id="locationPickerTitle" className="text-[16px] font-semibold text-[#193158]">
                  Chọn vị trí công ty
                </h2>
                <p className="mt-1 text-[12.5px] text-[#667085]">
                  Chạm bản đồ hoặc kéo ghim đến đúng cổng công ty.
                </p>
              </div>
              <button
                type="button"
                aria-label="Đóng bản đồ chọn vị trí"
                onClick={() => setPickerOpen(false)}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] text-[#667085] hover:bg-[#F4F5F7]"
              >
                <X size={18} />
              </button>
            </div>

            <div className="grid gap-3 border-b border-[#E5E7EB] bg-[#F8FAFC] px-4 py-3 sm:grid-cols-2 sm:px-5">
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
                    setPickerZoom(10);
                  }
                }}
                searchPlaceholder="Tìm tỉnh/thành phố..."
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
                placeholder="Chọn phường/xã để định vị nhanh"
                disabled={!wardsLoading && !wards.length}
                loading={wardsLoading}
                loadingMessage="Đang tải phường/xã…"
                variant="filter"
              />
            </div>

            <div className="relative min-h-0 flex-1">
              <WorkplaceLocationPicker
                latitude={pickerPoint.lat}
                longitude={pickerPoint.lng}
                zoom={pickerZoom}
                onChange={(lat, lng) => {
                  setPickerPoint({ lat, lng });
                  setPickerError('');
                }}
              />
              <button
                type="button"
                onClick={useCurrentLocation}
                disabled={locating}
                className="absolute top-3 left-14 z-[500] flex h-10 items-center gap-2 rounded-[8px] border border-[#D4DAE3] bg-white px-3 text-[12.5px] font-medium text-[#193158] shadow-md transition-colors hover:bg-[#F7F8FA] disabled:cursor-wait disabled:opacity-70"
              >
                {locating ? (
                  <Loader2 size={15} className="animate-spin" />
                ) : (
                  <LocateFixed size={15} />
                )}
                Vị trí hiện tại
              </button>
            </div>

            <div className="border-t border-[#E5E7EB] px-4 py-3.5 sm:px-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1">
                  <p className="text-[12px] text-[#667085]">Tọa độ đang chọn</p>
                  <p className="num mt-0.5 text-[13px] font-medium text-[#202938]">
                    {pickerPoint.lat.toFixed(6)}, {pickerPoint.lng.toFixed(6)}
                  </p>
                  {pickerError && <p className="mt-1 text-[12px] text-[#B42318]">{pickerError}</p>}
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setPickerOpen(false)}
                    className="h-10 rounded-[8px] border border-[#D4DAE3] bg-white px-4 text-[13px] font-medium text-[#344054] hover:bg-[#F7F8FA]"
                  >
                    Hủy
                  </button>
                  <button
                    type="button"
                    onClick={confirmPickerLocation}
                    className="h-10 rounded-[8px] bg-[#193158] px-5 text-[13px] font-semibold text-white hover:bg-[#24426E]"
                  >
                    Xác nhận vị trí
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
