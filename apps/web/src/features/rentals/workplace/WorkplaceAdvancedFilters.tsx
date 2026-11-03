'use client';
import { useState } from 'react';
import { Alert } from '@/components/ui/Alert';
import { WorkspaceDialog, WorkspaceField } from '@/components/ui/WorkspaceUI';
import {
  BUILDING_AMENITIES,
  FEE_FILTERS,
  LIVING_RULES,
  ROOM_AMENITIES,
  ROOM_TYPES,
  emptyWorkplaceFilters,
  nearbyRooms,
  validateWorkplaceFilters,
} from './filter';
import type { WorkplaceFilters, WorkplacePreview, WorkplaceLocation } from './types';
export function WorkplaceAdvancedFilters({
  filters,
  data,
  place,
  onApply,
  onClose,
}: {
  filters: WorkplaceFilters;
  data: WorkplacePreview;
  place: WorkplaceLocation;
  onApply: (f: WorkplaceFilters) => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState(() => structuredClone(filters)),
    [error, setError] = useState('');
  const patch = (p: Partial<WorkplaceFilters>) => {
    setDraft((f) => ({ ...f, ...p }));
    setError('');
  };
  const checks = (
    label: string,
    key: 'types' | 'amenities' | 'rules' | 'building' | 'fees',
    options: Record<string, string>,
  ) => (
    <fieldset className="space-y-3 border-t border-border pt-4">
      <legend className="px-1 text-sm font-semibold">{label}</legend>
      <div className="grid gap-3 sm:grid-cols-2">
        {Object.entries(options).map(([value, label]) => (
          <label key={value} className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={draft[key].includes(value)}
              onChange={() =>
                patch({
                  [key]: draft[key].includes(value)
                    ? draft[key].filter((v) => v !== value)
                    : [...draft[key], value],
                })
              }
            />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
  const count = nearbyRooms(data, place, draft, 'distance').length;
  return (
    <WorkspaceDialog open wide title="Bộ lọc tìm phòng" onClose={onClose}>
      <form
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          const error = validateWorkplaceFilters(draft);
          if (error) {
            setError(error);
            return;
          }
          onApply(draft);
          onClose();
        }}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          {[
            ['minPrice', 'Giá tối thiểu (VND)'],
            ['maxPrice', 'Giá tối đa (VND)'],
            ['minSize', 'Diện tích tối thiểu (m²)'],
            ['maxSize', 'Diện tích tối đa (m²)'],
          ].map(([key, label]) => (
            <WorkspaceField key={key} label={label}>
              <input
                className="ws-input"
                type="number"
                min={0}
                value={draft[key as 'minPrice']}
                onChange={(e) => patch({ [key]: e.target.value })}
                placeholder="Không giới hạn"
              />
            </WorkspaceField>
          ))}
        </div>
        {checks('Loại hình', 'types', Object.fromEntries(ROOM_TYPES.map((t) => [t, t])))}
        {checks('Tiện nghi trong phòng', 'amenities', ROOM_AMENITIES)}
        <p className="text-xs text-muted">Tiện nghi “Chưa cập nhật” không được coi là đáp ứng.</p>
        {checks('Điều kiện sinh hoạt', 'rules', LIVING_RULES)}
        <WorkspaceField label="Số người ở phù hợp">
          <select
            className="ws-input"
            value={draft.people}
            onChange={(e) => patch({ people: e.target.value })}
          >
            <option value="">Không giới hạn</option>
            {[1, 2, 3, 4].map((n) => (
              <option key={n} value={n}>
                {n} người
              </option>
            ))}
          </select>
        </WorkspaceField>
        {checks('Tiện ích tòa nhà', 'building', BUILDING_AMENITIES)}
        {checks('Chi phí và dịch vụ', 'fees', FEE_FILTERS)}
        <label className="flex items-center gap-3 text-sm">
          <input
            type="checkbox"
            checked={draft.knownFixed}
            onChange={(e) => patch({ knownFixed: e.target.checked })}
          />
          Chỉ hiện tin đã cập nhật đủ phí cố định
        </label>
        <p className="text-xs text-muted">
          Miễn phí (0 đ) được tính là đã cập nhật. Chi phí chưa rõ không được tính là miễn phí.
        </p>
        {error && <Alert tone="error">{error}</Alert>}
        <div className="sticky bottom-0 flex flex-wrap items-center justify-between gap-3 border-t border-border bg-white py-3">
          <span className="text-xs text-muted">{count} phòng phù hợp trong mẫu</span>
          <div className="flex gap-2">
            <button
              type="button"
              className="ws-button"
              onClick={() => patch(emptyWorkplaceFilters())}
            >
              Xóa bộ lọc
            </button>
            <button className="ws-button ws-button-primary">Áp dụng bộ lọc</button>
          </div>
        </div>
      </form>
    </WorkspaceDialog>
  );
}
