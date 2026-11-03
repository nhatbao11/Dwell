'use client';
import dynamic from 'next/dynamic';
import { useCallback, useMemo, useRef, useState } from 'react';
import {
  Building2,
  ChevronRight,
  List,
  LocateFixed,
  Map as MapIcon,
  Search,
  SlidersHorizontal,
} from '@/components/ui/icons';
import { Alert } from '@/components/ui/Alert';
import { EmptyState } from '@/components/ui/EmptyState';
import { useToast } from '@/components/providers/ToastProvider';
import { WorkplaceRoomCard } from './WorkplaceRoomCard';
import { WorkplaceAdvancedFilters } from './WorkplaceAdvancedFilters';
import {
  PRICE_OPTIONS,
  ROOM_TYPES,
  SORT_OPTIONS,
  emptyWorkplaceFilters,
  nearbyRooms,
  normalizePlace,
} from './filter';
import type { WorkplacePreview } from './types';
const WorkplaceMap = dynamic(() => import('./WorkplaceMap'), {
  ssr: false,
  loading: () => (
    <div
      role="status"
      className="flex h-full items-center justify-center bg-slate-100 text-sm text-muted"
    >
      Đang tải bản đồ…
    </div>
  ),
});
export function WorkplaceSearchView({ data }: { data: WorkplacePreview }) {
  const [place, setPlace] = useState(data.locations[0]),
    [editing, setEditing] = useState(false),
    [query, setQuery] = useState(''),
    [addressError, setAddressError] = useState(''),
    [filters, setFilters] = useState(emptyWorkplaceFilters),
    [sort, setSort] = useState('distance'),
    [mobileView, setMobileView] = useState<'map' | 'list'>('map'),
    [selected, setSelected] = useState<string | null>('studio-metro'),
    [advanced, setAdvanced] = useState(false),
    [mapError, setMapError] = useState(false),
    [mapReady, setMapReady] = useState(false),
    [attempt, setAttempt] = useState(0),
    [recenter, setRecenter] = useState(0),
    [fitAll, setFitAll] = useState(true);
  const { notify } = useToast();
  const input = useRef<HTMLInputElement>(null);
  const rooms = useMemo(
    () => nearbyRooms(data, place, filters, sort),
    [data, place, filters, sort],
  );
  const matches = data.locations.filter(
    (p) =>
      !query.trim() || normalizePlace(`${p.name} ${p.address}`).includes(normalizePlace(query)),
  );
  const selectedRoom = rooms.find((r) => r.listing.id === selected);
  const activeFilters = JSON.stringify(filters) !== JSON.stringify(emptyWorkplaceFilters());
  const select = useCallback((id: string | null) => {
    setSelected(id);
  }, []);
  const failed = useCallback(() => setMapError(true), []),
    ready = useCallback(() => setMapReady(true), []);
  function choose(next: typeof place) {
    setPlace(next);
    setAttempt((n) => n + 1);
    setEditing(false);
    setQuery('');
    setAddressError('');
    setSelected(null);
    setMapError(false);
    setMapReady(false);
    setFitAll(true);
    setRecenter((n) => n + 1);
  }
  function changePlace() {
    setEditing(true);
    setAddressError('');
    requestAnimationFrame(() => input.current?.focus());
  }
  function reset() {
    setFilters(emptyWorkplaceFilters());
  }
  return (
    <div className="workplace-workspace feedback-workspace text-navy">
      <p className="mb-2 text-xs text-muted">
        Khu vực của tôi <ChevronRight size={12} className="mx-1 inline" />
        <span className="text-navy">Tìm nhà</span>
      </p>
      <h1 className="text-[22px] leading-8 font-semibold sm:text-[28px]">
        Tìm nhà gần nơi làm việc
      </h1>
      <p className="mt-1 text-sm leading-6 text-muted">
        Nhập địa chỉ công ty để khám phá phòng trọ phù hợp trong bán kính 5 km.
      </p>
      <div className="mt-5 space-y-3">
        {editing && (
          <section className="rounded-xl border border-border bg-white p-4">
            <form
              className="flex flex-wrap gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (matches.length === 1) {
                  choose(matches[0]);
                  return;
                }
                if (!query.trim()) {
                  setAddressError('Nhập tên công ty hoặc chọn một địa chỉ mẫu bên dưới.');
                  input.current?.focus();
                  return;
                }
                setAddressError(
                  matches.length
                    ? 'Chọn một địa chỉ cụ thể trong danh sách gợi ý.'
                    : 'Chưa có địa chỉ này trong bộ dữ liệu mẫu. Thử Bitexco, Landmark, Bách Khoa hoặc Cần Thơ.',
                );
              }}
            >
              <label className="w-full text-xs font-medium" htmlFor="workplace-address">
                Địa chỉ công ty hoặc nơi làm việc
              </label>
              <div className="relative min-w-0 flex-1">
                <Search size={16} className="absolute top-3.5 left-3 text-muted" />
                <input
                  ref={input}
                  id="workplace-address"
                  type="search"
                  className="ws-input !pl-9"
                  placeholder="Ví dụ: Bitexco, Landmark 81..."
                  value={query}
                  maxLength={200}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setAddressError('');
                  }}
                  aria-describedby="workplace-address-hint"
                />
              </div>
              <button className="ws-button ws-button-primary">Tìm phòng</button>
              <button
                type="button"
                className="ws-button"
                onClick={() => {
                  setEditing(false);
                  setAddressError('');
                }}
              >
                Hủy
              </button>
            </form>
            <p id="workplace-address-hint" className="mt-2 text-xs leading-5 text-muted">
              Gợi ý từ bộ địa chỉ mẫu. Địa chỉ chưa được gửi tới dịch vụ tra cứu bên ngoài.
            </p>
            {addressError && (
              <div className="mt-3">
                <Alert tone="warning">{addressError}</Alert>
              </div>
            )}
            <ul className="mt-3 divide-y divide-border rounded-lg border border-border">
              {matches.length ? (
                matches.map((p) => (
                  <li key={p.name}>
                    <button
                      type="button"
                      className="w-full p-3 text-left hover:bg-slate-50"
                      onClick={() => choose(p)}
                    >
                      <span className="text-sm font-medium">{p.name}</span>
                      <span className="mt-1 block text-xs leading-5 text-muted">{p.address}</span>
                    </button>
                  </li>
                ))
              ) : (
                <li className="p-3 text-sm text-muted">Không có địa chỉ mẫu phù hợp.</li>
              )}
            </ul>
          </section>
        )}
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-white p-4">
          <div className="flex items-start gap-3">
            <span className="rounded-lg bg-info-soft p-2.5">
              <Building2 size={18} />
            </span>
            <div>
              <p className="text-xs text-muted">Đang tìm quanh:</p>
              <p className="mt-1 text-sm font-semibold">{place.name}</p>
              <p className="mt-1 text-xs text-muted">Bán kính 5 km · Khoảng cách đường chim bay</p>
            </div>
          </div>
          <button className="ws-link text-sm" onClick={changePlace}>
            Thay đổi vị trí <ChevronRight size={14} />
          </button>
        </section>
      </div>
      <div className="my-4 flex items-center gap-2 overflow-x-auto pb-1">
        <select
          aria-label="Giá thuê quanh công ty"
          className="ws-input !w-auto shrink-0"
          value={filters.price}
          onChange={(e) => setFilters((f) => ({ ...f, price: e.target.value }))}
        >
          {Object.entries(PRICE_OPTIONS).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
        <select
          aria-label="Loại phòng quanh công ty"
          className="ws-input !w-auto shrink-0"
          value={filters.types.length === 1 ? filters.types[0] : ''}
          onChange={(e) =>
            setFilters((f) => ({ ...f, types: e.target.value ? [e.target.value] : [] }))
          }
        >
          <option value="">
            {filters.types.length > 1 ? `${filters.types.length} loại phòng` : 'Loại phòng'}
          </option>
          {ROOM_TYPES.map((type) => (
            <option key={type}>{type}</option>
          ))}
        </select>
        {[
          ['wc', 'WC riêng'],
          ['balcony', 'Ban công'],
          ['ac', 'Máy lạnh'],
          ['freeHours', 'Giờ giấc tự do'],
        ].map(([key, label]) => (
          <button
            key={key}
            className={`ws-button shrink-0 ${filters.quick.includes(key) ? 'ws-button-primary' : ''}`}
            aria-pressed={filters.quick.includes(key)}
            onClick={() =>
              setFilters((f) => ({
                ...f,
                quick: f.quick.includes(key) ? f.quick.filter((v) => v !== key) : [...f.quick, key],
              }))
            }
          >
            {label}
          </button>
        ))}
        <button className="ws-button shrink-0" onClick={() => setAdvanced(true)}>
          <SlidersHorizontal size={15} />
          Bộ lọc nâng cao
        </button>
        {activeFilters && (
          <button className="ws-link shrink-0 whitespace-nowrap text-xs" onClick={reset}>
            Xóa bộ lọc
          </button>
        )}
      </div>
      <div
        role="group"
        aria-label="Chế độ xem phòng"
        className="mb-4 flex rounded-lg border border-border bg-white p-1 lg:hidden"
      >
        {(['map', 'list'] as const).map((view) => (
          <button
            key={view}
            className={`ws-button flex-1 !border-0 ${mobileView === view ? 'ws-button-primary' : ''}`}
            aria-pressed={mobileView === view}
            onClick={() => setMobileView(view)}
          >
            {view === 'map' ? <MapIcon size={16} /> : <List size={16} />}{' '}
            {view === 'map' ? 'Bản đồ' : 'Danh sách'}
          </button>
        ))}
      </div>
      <div className="mb-3 flex items-start justify-between gap-3">
        <div aria-live="polite">
          <h2 className="text-sm font-semibold">Phòng phù hợp quanh công ty</h2>
          <p className="mt-1 text-xs text-muted">
            Tìm thấy {rooms.length} phòng trong bán kính 5 km.
          </p>
          <p className="mt-1 text-[11px] leading-4 text-muted">
            Khoảng cách đường chim bay, không phải quãng đường di chuyển thực tế.
          </p>
        </div>
        <select
          aria-label="Sắp xếp phòng quanh công ty"
          className="ws-input !w-auto !max-w-[112px] sm:!max-w-[150px] shrink-0"
          value={sort}
          onChange={(e) => setSort(e.target.value)}
        >
          {Object.entries(SORT_OPTIONS).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </div>
      <div className="grid min-w-0 items-start gap-4 lg:grid-cols-[minmax(300px,.85fr)_minmax(0,1.15fr)]">
        <section
          aria-label="Danh sách phòng quanh công ty"
          className={`min-w-0 space-y-3 lg:max-h-[720px] lg:overflow-y-auto lg:pr-1 ${mobileView === 'map' ? 'hidden lg:block' : ''}`}
        >
          {rooms.length ? (
            rooms.map((room) => (
              <WorkplaceRoomCard
                key={room.listing.id}
                room={room}
                selected={room.listing.id === selected}
                onSelect={() => {
                  select(room.listing.id);
                  setRecenter((n) => n + 1);
                }}
              />
            ))
          ) : (
            <EmptyState
              title={
                activeFilters
                  ? 'Không có phòng đáp ứng các tiêu chí'
                  : 'Chưa tìm thấy phòng trong bán kính 5 km'
              }
              description="Thử địa chỉ công ty khác hoặc bỏ bớt điều kiện lọc."
              actions={
                <>
                  <button className="ws-button" onClick={changePlace}>
                    Thay đổi vị trí
                  </button>
                  {activeFilters && (
                    <button className="ws-button" onClick={reset}>
                      Xóa bộ lọc
                    </button>
                  )}
                </>
              }
            />
          )}
        </section>
        <section
          aria-label="Bản đồ tìm trọ"
          className={`relative min-w-0 overflow-hidden rounded-xl border border-border bg-slate-100 lg:sticky lg:top-5 ${mobileView === 'list' ? 'hidden lg:block' : ''}`}
        >
          <div className="relative h-[300px] sm:h-[540px] lg:h-[720px]">
            <WorkplaceMap
              key={`${place.name}-${attempt}`}
              place={place}
              rooms={rooms}
              selectedId={selectedRoom?.listing.id ?? null}
              onSelect={select}
              onFailure={failed}
              onReady={ready}
              recenter={recenter}
              fitAll={fitAll}
            />
            <span className="pointer-events-none absolute top-2 left-2 z-[500] max-w-[calc(100%-65px)] rounded bg-white/95 px-2 py-1 text-[10px] text-muted shadow-sm">
              Vị trí mẫu ở mức phường/quận
            </span>
            {!mapReady && !mapError && (
              <span
                role="status"
                className="absolute bottom-8 left-3 z-[500] rounded bg-white/95 px-3 py-2 text-xs text-muted"
              >
                Đang tải nền bản đồ…
              </span>
            )}
            <div className="absolute top-[94px] right-2 z-[500] flex flex-col gap-2">
              <button
                className="flex size-9 items-center justify-center rounded-lg border border-border bg-white shadow-sm"
                aria-label="Về vị trí công ty"
                onClick={() => {
                  setFitAll(false);
                  setRecenter((n) => n + 1);
                }}
              >
                <LocateFixed size={18} />
              </button>
              <button
                className="flex size-9 items-center justify-center rounded-lg border border-border bg-white shadow-sm"
                aria-label="Hiển thị toàn bộ bán kính 5 km"
                onClick={() => {
                  setFitAll(true);
                  setRecenter((n) => n + 1);
                }}
              >
                <MapIcon size={18} />
              </button>
            </div>
            {mapError && (
              <div
                role="alert"
                className="absolute inset-0 z-[600] flex flex-col items-center justify-center bg-slate-50/95 p-6 text-center"
              >
                <MapIcon size={28} className="text-muted" />
                <p className="mt-3 text-sm font-semibold">Bản đồ tạm thời chưa tải được.</p>
                <p className="mt-2 text-xs leading-5 text-muted">
                  Danh sách phòng vẫn dùng được. Kiểm tra kết nối rồi thử lại.
                </p>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  <button
                    className="ws-button"
                    onClick={() => {
                      setMapError(false);
                      setMapReady(false);
                      setAttempt((n) => n + 1);
                    }}
                  >
                    Thử lại bản đồ
                  </button>
                  <button
                    className="ws-button ws-button-primary lg:hidden"
                    onClick={() => setMobileView('list')}
                  >
                    Xem danh sách
                  </button>
                </div>
              </div>
            )}
            {!rooms.length && !mapError && (
              <p className="absolute right-3 bottom-8 left-3 z-[500] rounded-lg bg-white/95 p-3 text-xs leading-5 text-muted">
                Chưa có phòng phù hợp quanh {place.name}.
                {activeFilters && (
                  <button className="ml-2 underline" onClick={reset}>
                    Xóa bộ lọc
                  </button>
                )}
              </p>
            )}
          </div>
          {selectedRoom && !mapError && (
            <div className="relative z-[700] bg-white p-3 pt-2 lg:absolute lg:right-3 lg:bottom-6 lg:left-3 lg:mx-auto lg:max-w-[390px] lg:rounded-xl lg:bg-transparent lg:p-0">
              <span className="mx-auto mb-2 block h-1 w-10 rounded-full bg-slate-300 lg:hidden" />
              <WorkplaceRoomCard
                room={selectedRoom}
                compact
                onSelect={() => notify({ message: 'Vị trí ghim là tọa độ mẫu ở mức phường/quận.' })}
                onClose={() => setSelected(null)}
              />
            </div>
          )}
        </section>
      </div>
      {advanced && (
        <WorkplaceAdvancedFilters
          filters={filters}
          data={data}
          place={place}
          onApply={setFilters}
          onClose={() => setAdvanced(false)}
        />
      )}
      <p className="mt-5 text-xs leading-5 text-muted">
        Bản dựng giao diện · Tin đăng, giá và vị trí trong trang là dữ liệu mẫu, chưa được xác minh.
      </p>
    </div>
  );
}
