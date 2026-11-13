'use client';

import { useEffect, useState } from 'react';
import { X } from '@/components/ui/icons';
import {
  BUILDING_AMENITIES,
  FEE_FILTERS,
  ROOM_TYPES,
  emptyWorkplaceFilters,
  nearbyRooms,
  validateWorkplaceFilters,
} from './filter';
import type { WorkplaceFilters, WorkplacePreview, WorkplaceLocation } from './types';

const IN_ROOM_OPTIONS: [string, string][] = [
  ['wc', 'Nhà vệ sinh riêng'],
  ['balcony', 'Có ban công'],
  ['ac', 'Có máy lạnh'],
  ['mezzanine', 'Có gác lửng'],
  ['kitchen', 'Có bếp riêng'],
  ['furniture', 'Có nội thất'],
  ['washer', 'Có máy giặt'],
  ['windows', 'Có cửa sổ'],
];

const LIVING_OPTIONS: [string, string][] = [
  ['freeHours', 'Giờ giấc tự do'],
  ['noLandlord', 'Không chung chủ'],
  ['pets', 'Cho phép nuôi thú cưng'],
];

export function WorkplaceAdvancedFilters({
  filters,
  data,
  place,
  radiusKm,
  onApply,
  onClose,
}: {
  filters: WorkplaceFilters;
  data: WorkplacePreview;
  place: WorkplaceLocation;
  radiusKm: number;
  onApply: (f: WorkplaceFilters) => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState(() => structuredClone(filters));
  const [error, setError] = useState('');
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const id = window.requestAnimationFrame(() => setVisible(true));
    return () => window.cancelAnimationFrame(id);
  }, []);

  const requestClose = () => {
    setVisible(false);
    window.setTimeout(onClose, 260);
  };

  const patch = (p: Partial<WorkplaceFilters>) => {
    setDraft((f) => ({ ...f, ...p }));
    setError('');
  };

  const estimatedCount = nearbyRooms(data, place, draft, 'distance', radiusKm).length;

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault();
    const validationError = validateWorkplaceFilters(draft);
    if (validationError) {
      setError(validationError);
      return;
    }
    onApply(draft);
    requestClose();
  };

  const handleReset = () => {
    setDraft(emptyWorkplaceFilters());
    setError('');
  };

  return (
    <>
      {/* Backdrop */}
      <div
        className={`fixed inset-0 z-[9980] touch-none bg-[#0E2140]/50 transition-opacity duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          visible ? 'opacity-100' : 'opacity-0'
        }`}
        onClick={requestClose}
      />

      {/* Drawer / Mobile Bottom Sheet */}
      <aside
        className={`fixed inset-x-0 bottom-0 z-[9985] flex max-h-[86dvh] w-full transform-gpu flex-col overflow-hidden rounded-t-2xl border-t border-[#E5E7EB] bg-white shadow-[0_-12px_36px_rgba(16,33,64,0.24)] transition-transform duration-270 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform sm:inset-x-auto sm:top-0 sm:right-0 sm:h-dvh sm:max-h-none sm:w-[480px] sm:max-w-full sm:rounded-none sm:border-t-0 sm:border-l sm:shadow-[-24px_0_48px_-32px_rgba(16,33,64,0.5)] ${
          visible
            ? 'translate-y-0 sm:translate-x-0'
            : 'translate-y-full sm:translate-x-full sm:translate-y-0'
        }`}
      >
        <div
          aria-hidden="true"
          className="mx-auto mt-2.5 h-1 w-9 shrink-0 rounded-full bg-[#D4DAE3] sm:hidden"
        />
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-[#EDF0F4] px-4 py-3 sm:px-5 sm:py-4">
          <div>
            <h2 className="text-[16px] font-semibold text-[#193158]">Bộ lọc tìm phòng</h2>
            <p className="num mt-0.5 text-[12px] text-[#667085]">
              Ước tính {estimatedCount} phòng phù hợp
            </p>
          </div>
          <button
            type="button"
            aria-label="Đóng bộ lọc"
            className="flex h-10 w-10 items-center justify-center rounded-[8px] text-[#667085] hover:bg-[#F7F8FA]"
            onClick={requestClose}
          >
            <X size={17} />
          </button>
        </div>

        {/* Body Form */}
        <form
          onSubmit={handleApply}
          className="scrollbar-thin flex flex-1 flex-col overflow-y-auto px-4 pt-4 sm:px-5"
        >
          {/* Ngân sách */}
          <section className="border-b border-[#EDF0F4] pb-4">
            <h3 className="text-[13px] font-semibold text-[#202938]">Ngân sách</h3>
            <div className="mt-2.5 flex items-center gap-2">
              <input
                type="number"
                min="0"
                step="100000"
                value={draft.minPrice}
                onChange={(e) => patch({ minPrice: e.target.value })}
                placeholder="Tối thiểu"
                className="num h-10 w-full rounded-[8px] border border-[#D4DAE3] px-3 text-base text-[#202938] focus:border-[#193158] focus:outline-none sm:text-[12.5px]"
              />
              <span className="text-[12px] text-[#98A2B3]">–</span>
              <input
                type="number"
                min="0"
                step="100000"
                value={draft.maxPrice}
                onChange={(e) => patch({ maxPrice: e.target.value })}
                placeholder="Tối đa"
                className="num h-10 w-full rounded-[8px] border border-[#D4DAE3] px-3 text-base text-[#202938] focus:border-[#193158] focus:outline-none sm:text-[12.5px]"
              />
            </div>
            <p className="mt-1.5 text-[11.5px] text-[#98A2B3]">
              VNĐ/tháng. Để trống nếu không giới hạn.
            </p>
            {error && <p className="mt-1.5 text-[11.5px] text-[#B42318]">{error}</p>}
          </section>

          {/* Loại hình */}
          <section className="border-b border-[#EDF0F4] py-4">
            <h3 className="text-[13px] font-semibold text-[#202938]">Loại hình</h3>
            <div className="mt-2.5 space-y-1">
              {ROOM_TYPES.map((type) => (
                <label
                  key={type}
                  className="flex cursor-pointer items-center gap-2 py-1 text-[12.5px] text-[#344054]"
                >
                  <input
                    type="checkbox"
                    checked={draft.types.includes(type)}
                    onChange={() =>
                      patch({
                        types: draft.types.includes(type)
                          ? draft.types.filter((t) => t !== type)
                          : [...draft.types, type],
                      })
                    }
                    className="h-4 w-4 rounded-[4px] border-[#C6CDD9] text-[#193158] focus:ring-[#193158]"
                  />
                  {type}
                </label>
              ))}
            </div>
          </section>

          {/* Diện tích */}
          <section className="border-b border-[#EDF0F4] py-4">
            <h3 className="text-[13px] font-semibold text-[#202938]">Diện tích</h3>
            <div className="mt-2.5 flex items-center gap-2">
              <input
                type="number"
                min="0"
                value={draft.minSize}
                onChange={(e) => patch({ minSize: e.target.value })}
                placeholder="Tối thiểu"
                className="num h-10 w-full rounded-[8px] border border-[#D4DAE3] px-3 text-base text-[#202938] focus:border-[#193158] focus:outline-none sm:text-[12.5px]"
              />
              <span className="text-[12px] text-[#98A2B3]">–</span>
              <input
                type="number"
                min="0"
                value={draft.maxSize}
                onChange={(e) => patch({ maxSize: e.target.value })}
                placeholder="Tối đa"
                className="num h-10 w-full rounded-[8px] border border-[#D4DAE3] px-3 text-base text-[#202938] focus:border-[#193158] focus:outline-none sm:text-[12.5px]"
              />
            </div>
            <p className="mt-1.5 text-[11.5px] text-[#98A2B3]">
              m². Tin chưa cập nhật diện tích được xem là chưa đáp ứng.
            </p>
          </section>

          {/* Tiện nghi trong phòng */}
          <section className="border-b border-[#EDF0F4] py-4">
            <h3 className="text-[13px] font-semibold text-[#202938]">Tiện nghi trong phòng</h3>
            <div className="mt-2.5 space-y-1">
              {IN_ROOM_OPTIONS.map(([key, label]) => (
                <label
                  key={key}
                  className="flex cursor-pointer items-center gap-2 py-1 text-[12.5px] text-[#344054]"
                >
                  <input
                    type="checkbox"
                    checked={draft.amenities.includes(key)}
                    onChange={() =>
                      patch({
                        amenities: draft.amenities.includes(key)
                          ? draft.amenities.filter((k) => k !== key)
                          : [...draft.amenities, key],
                      })
                    }
                    className="h-4 w-4 rounded-[4px] border-[#C6CDD9] text-[#193158] focus:ring-[#193158]"
                  />
                  {label}
                </label>
              ))}
            </div>
            <p className="mt-1 text-[11.5px] text-[#98A2B3]">
              Chỉ tính tiện nghi chủ nhà đã xác nhận; “Chưa cập nhật” không được coi là đáp ứng.
            </p>
          </section>

          {/* Điều kiện sinh hoạt */}
          <section className="border-b border-[#EDF0F4] py-4">
            <h3 className="text-[13px] font-semibold text-[#202938]">Điều kiện sinh hoạt</h3>
            <div className="mt-2.5 space-y-1">
              {LIVING_OPTIONS.map(([key, label]) => (
                <label
                  key={key}
                  className="flex cursor-pointer items-center gap-2 py-1 text-[12.5px] text-[#344054]"
                >
                  <input
                    type="checkbox"
                    checked={draft.rules.includes(key)}
                    onChange={() =>
                      patch({
                        rules: draft.rules.includes(key)
                          ? draft.rules.filter((k) => k !== key)
                          : [...draft.rules, key],
                      })
                    }
                    className="h-4 w-4 rounded-[4px] border-[#C6CDD9] text-[#193158] focus:ring-[#193158]"
                  />
                  {label}
                </label>
              ))}
            </div>
            <label className="mt-2.5 flex items-center justify-between gap-2 text-[12.5px] text-[#344054]">
              <span>Số người ở phù hợp</span>
              <select
                value={draft.people}
                onChange={(e) => patch({ people: e.target.value })}
                className="h-10 rounded-[8px] border border-[#D4DAE3] bg-white px-2.5 text-base text-[#344054] focus:border-[#193158] focus:outline-none sm:h-9 sm:text-[12.5px]"
              >
                <option value="">Không giới hạn</option>
                <option value="1">1 người</option>
                <option value="2">2 người</option>
                <option value="3">3 người</option>
                <option value="4">4 người</option>
              </select>
            </label>
          </section>

          {/* Tiện ích toà nhà */}
          <section className="border-b border-[#EDF0F4] py-4">
            <h3 className="text-[13px] font-semibold text-[#202938]">Tiện ích toà nhà</h3>
            <div className="mt-2.5 space-y-1">
              {Object.entries(BUILDING_AMENITIES).map(([key, label]) => (
                <label
                  key={key}
                  className="flex cursor-pointer items-center gap-2 py-1 text-[12.5px] text-[#344054]"
                >
                  <input
                    type="checkbox"
                    checked={draft.building.includes(key)}
                    onChange={() =>
                      patch({
                        building: draft.building.includes(key)
                          ? draft.building.filter((k) => k !== key)
                          : [...draft.building, key],
                      })
                    }
                    className="h-4 w-4 rounded-[4px] border-[#C6CDD9] text-[#193158] focus:ring-[#193158]"
                  />
                  {label}
                </label>
              ))}
            </div>
          </section>

          {/* Chi phí và dịch vụ */}
          <section className="py-4">
            <h3 className="text-[13px] font-semibold text-[#202938]">Chi phí và dịch vụ</h3>
            <div className="mt-2.5 space-y-1">
              {Object.entries(FEE_FILTERS).map(([key, label]) => (
                <label
                  key={key}
                  className="flex cursor-pointer items-center gap-2 py-1 text-[12.5px] text-[#344054]"
                >
                  <input
                    type="checkbox"
                    checked={draft.fees.includes(key)}
                    onChange={() =>
                      patch({
                        fees: draft.fees.includes(key)
                          ? draft.fees.filter((k) => k !== key)
                          : [...draft.fees, key],
                      })
                    }
                    className="h-4 w-4 rounded-[4px] border-[#C6CDD9] text-[#193158] focus:ring-[#193158]"
                  />
                  {label}
                </label>
              ))}
            </div>
            <p className="mt-1 text-[11.5px] text-[#98A2B3]">
              Miễn phí, có thu phí và chưa cập nhật là ba trạng thái khác nhau.
            </p>
            <label className="mt-2.5 flex cursor-pointer items-center gap-2 border-t border-[#EDF0F4] pt-2 text-[12.5px] text-[#344054]">
              <input
                type="checkbox"
                checked={draft.knownFixed}
                onChange={(e) => patch({ knownFixed: e.target.checked })}
                className="h-4 w-4 rounded-[4px] border-[#C6CDD9] text-[#193158] focus:ring-[#193158]"
              />
              Chỉ hiện tin đã cập nhật đủ phí cố định
            </label>
          </section>

          {/* Footer Actions */}
          <div className="sticky bottom-0 -mx-4 mt-auto flex items-center justify-between gap-3 border-t border-[#EDF0F4] bg-white px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] sm:-mx-5 sm:px-5">
            <button
              type="button"
              onClick={handleReset}
              className="min-h-10 text-[12.5px] text-[#667085] hover:text-[#B42318]"
            >
              Xóa bộ lọc
            </button>
            <button
              type="submit"
              className="flex h-10 items-center gap-1.5 rounded-[8px] bg-[#193158] px-5 text-[13px] font-semibold text-white hover:bg-[#24426E]"
            >
              Áp dụng bộ lọc
            </button>
          </div>
        </form>
      </aside>
    </>
  );
}
