'use client';

import { useState, useEffect, useCallback, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronDown, MapPin, RotateCcw, Search, SlidersHorizontal } from '@/components/ui/icons';
import {
  FILTER_AMENITIES,
  FURNISHING_OPTIONS,
  RENTAL_TYPE_LABELS,
} from '../../config/search-options';
import {
  findProvince,
  inferProvinceFromArea,
  VIETNAM_PROVINCES,
  type WardOption,
} from '../../data/administrative-units';
import type { RentalSearchQuery } from '../../types';
import { getSelectedRentalTypes } from '../../utils/search-params';
import { FilterForm } from './FilterForm';
import { SearchableSelect, type SelectOption } from './SearchableSelect';

const QUICK_PRICE_PRESETS = [
  { label: 'Dưới 3 tr', min: '', max: '3000000' },
  { label: '3 – 5 tr', min: '3000000', max: '5000000' },
  { label: '5 – 8 tr', min: '5000000', max: '8000000' },
  { label: '8 – 12 tr', min: '8000000', max: '12000000' },
  { label: 'Trên 12 tr', min: '12000000', max: '' },
] as const;

const QUICK_AREA_PRESETS = [
  { label: '< 20 m²', min: '', max: '20' },
  { label: '20 – 30 m²', min: '20', max: '30' },
  { label: '30 – 50 m²', min: '30', max: '50' },
  { label: '> 50 m²', min: '50', max: '' },
] as const;

function NumberRange({
  name,
  title,
  unit,
  minValue,
  maxValue,
  prefix,
}: {
  name: 'Price' | 'Area';
  title: string;
  unit: string;
  minValue?: number;
  maxValue?: number;
  prefix: string;
}) {
  const presets = name === 'Price' ? QUICK_PRICE_PRESETS : QUICK_AREA_PRESETS;
  const [minStr, setMinStr] = useState(minValue !== undefined ? String(minValue) : '');
  const [maxStr, setMaxStr] = useState(maxValue !== undefined ? String(maxValue) : '');

  const applyPreset = (min: string, max: string) => {
    if (minStr === min && maxStr === max) {
      setMinStr('');
      setMaxStr('');
    } else {
      setMinStr(min);
      setMaxStr(max);
    }
  };

  return (
    <fieldset className="filter-group">
      <legend className="filter-legend">{title}</legend>
      <div className="clear-both mb-2.5 flex flex-wrap gap-1.5">
        {presets.map((preset) => {
          const isSelected = minStr === preset.min && maxStr === preset.max;
          return (
            <button
              key={preset.label}
              type="button"
              aria-pressed={isSelected}
              onClick={() => applyPreset(preset.min, preset.max)}
              className={`rounded-full border px-2.5 py-1 text-[11.5px] font-medium transition-colors active:scale-95 ${
                isSelected
                  ? 'border-navy bg-navy font-semibold text-white'
                  : 'border-border bg-surface/75 text-navy hover:border-navy/40 hover:bg-info-soft'
              }`}
            >
              {preset.label}
            </button>
          );
        })}
      </div>
      <div className="clear-both grid grid-cols-2 gap-2">
        {(['min', 'max'] as const).map((bound, index) => (
          <div key={bound}>
            <label
              htmlFor={`${prefix}-${bound}${name}`}
              className="mb-1 block text-label text-muted"
            >
              {index ? 'Đến' : 'Từ'} ({unit})
            </label>
            <input
              id={`${prefix}-${bound}${name}`}
              name={`${bound}${name}`}
              type="number"
              min="0"
              max={name === 'Price' ? '1000000000000' : '1000000'}
              step={name === 'Price' ? '1' : '0.1'}
              inputMode={name === 'Price' ? 'numeric' : 'decimal'}
              value={index ? maxStr : minStr}
              onChange={(e) => (index ? setMaxStr(e.target.value) : setMinStr(e.target.value))}
              placeholder={index ? 'Tối đa' : 'Tối thiểu'}
              className="filter-input"
            />
          </div>
        ))}
      </div>
      {name === 'Price' && (
        <p className="mt-1.5 text-caption text-muted">Lọc theo tiền thuê, chưa gồm phí định kỳ.</p>
      )}
    </fieldset>
  );
}

export function RentalFilterFields({
  query,
  prefix,
  typeCounts,
  areas = [],
  initialWards = [],
}: {
  query: RentalSearchQuery;
  prefix: string;
  typeCounts: Record<string, number>;
  areas?: { district: string; province: string }[];
  initialWards?: WardOption[];
}) {
  const matchedProv =
    findProvince(query.province) ||
    inferProvinceFromArea(query.district, areas) ||
    inferProvinceFromArea(query.ward, areas);
  const initialProvince = matchedProv ? matchedProv.name : query.province || '';
  const initialWard =
    query.ward || (query.district && query.district !== initialProvince ? query.district : '');

  const router = useRouter();
  const [, startTransition] = useTransition();
  const [selectedProvince, setSelectedProvince] = useState(initialProvince);
  const [selectedWard, setSelectedWard] = useState(initialWard);
  const [wards, setWards] = useState<WardOption[]>(initialWards);
  const [loadingWards, setLoadingWards] = useState(false);
  const [resetNonce, setResetNonce] = useState(0);
  const [isReset, setIsReset] = useState(false);

  // Prefetch /search so resetting filters is instant
  useEffect(() => {
    router.prefetch('/search');
  }, [router]);

  const handleResetFilters = useCallback(() => {
    setIsReset(true);
    setResetNonce((prev) => prev + 1);
    setSelectedProvince('');
    setSelectedWard('');
    window.dispatchEvent(new CustomEvent('dwell:province-change', { detail: { province: '' } }));
    window.dispatchEvent(new CustomEvent('dwell:ward-change', { detail: { ward: '' } }));
    window.dispatchEvent(new CustomEvent('dwell:filter-close'));
    const hasSearchQuery =
      typeof window !== 'undefined' &&
      (window.location.pathname !== '/search' || window.location.search !== '');
    if (hasSearchQuery) {
      window.dispatchEvent(new CustomEvent('dwell:search-loading', { detail: { loading: true } }));
      startTransition(() => {
        router.replace('/search', { scroll: false });
      });
    }
  }, [router]);

  // Sync state if query changes externally
  useEffect(() => {
    const provMatch =
      findProvince(query.province) ||
      inferProvinceFromArea(query.district, areas) ||
      inferProvinceFromArea(query.ward, areas);
    const prov = provMatch ? provMatch.name : query.province || '';
    queueMicrotask(() => {
      setIsReset(false);
      setSelectedProvince(prov);
      setSelectedWard(
        query.ward || (query.district && query.district !== prov ? query.district : ''),
      );
    });
  }, [query, areas]);

  // Bi-directional event synchronization with the top search bar
  useEffect(() => {
    const handleProvinceChange = (e: Event) => {
      const customEvent = e as CustomEvent<{ province: string; preserveWard?: boolean }>;
      if (customEvent.detail && typeof customEvent.detail.province === 'string') {
        const next = customEvent.detail.province;
        setSelectedProvince(next);
        if (!customEvent.detail.preserveWard) {
          setSelectedWard('');
        }
      }
    };
    const handleWardChange = (e: Event) => {
      const customEvent = e as CustomEvent<{ ward: string }>;
      if (customEvent.detail && typeof customEvent.detail.ward === 'string') {
        setSelectedWard(customEvent.detail.ward);
      }
    };
    const handleFilterReset = () => {
      handleResetFilters();
    };
    window.addEventListener('dwell:province-change', handleProvinceChange);
    window.addEventListener('dwell:ward-change', handleWardChange);
    window.addEventListener('dwell:filter-reset', handleFilterReset);
    return () => {
      window.removeEventListener('dwell:province-change', handleProvinceChange);
      window.removeEventListener('dwell:ward-change', handleWardChange);
      window.removeEventListener('dwell:filter-reset', handleFilterReset);
    };
  }, [handleResetFilters]);

  // Load wards whenever selectedProvince changes
  useEffect(() => {
    if (!selectedProvince) {
      queueMicrotask(() => setWards([]));
      return;
    }

    // Check if initialWards already match the selected province
    const provObj = findProvince(selectedProvince);
    if (initialWards.length > 0 && provObj && initialWards[0]?.provinceCode === provObj.code) {
      queueMicrotask(() => setWards(initialWards));
      return;
    }

    let isSubscribed = true;
    queueMicrotask(() => {
      if (isSubscribed) setLoadingWards(true);
    });
    fetch(`/api/administrative-units?province=${encodeURIComponent(selectedProvince)}`)
      .then((res) => res.json())
      .then((resData) => {
        if (isSubscribed && resData.success && Array.isArray(resData.data)) {
          setWards(resData.data);
        }
      })
      .catch(() => {
        // keep current wards or empty
      })
      .finally(() => {
        if (isSubscribed) setLoadingWards(false);
      });

    return () => {
      isSubscribed = false;
    };
  }, [selectedProvince, initialWards]);

  function handleProvinceSelect(newProvince: string) {
    setSelectedProvince(newProvince);
    setSelectedWard(''); // reset ward when province changes
    window.dispatchEvent(
      new CustomEvent('dwell:province-change', { detail: { province: newProvince } }),
    );
    window.dispatchEvent(new CustomEvent('dwell:ward-change', { detail: { ward: '' } }));
  }

  function handleWardSelect(newWard: string) {
    setSelectedWard(newWard);
    window.dispatchEvent(new CustomEvent('dwell:ward-change', { detail: { ward: newWard } }));
  }

  const provinceOptions: SelectOption[] = [
    { value: '', label: 'Tất cả tỉnh/thành' },
    ...VIETNAM_PROVINCES.map((prov) => ({
      value: prov.name,
      label: prov.name,
    })),
  ];

  const extraAreaNames = Array.from(
    new Set([
      ...areas
        .filter((a) => {
          const p = findProvince(a.province);
          return (p ? p.name : a.province) === selectedProvince && a.district !== selectedProvince;
        })
        .map((a) => a.district),
      ...(selectedWard ? [selectedWard] : []),
    ]),
  ).filter((name) => !wards.some((w) => w.name === name));

  const wardOptions: SelectOption[] = [
    {
      value: '',
      label: selectedProvince ? `Tất cả xã/phường tại ${selectedProvince}` : 'Tất cả xã/phường',
    },
    ...extraAreaNames.map((name) => ({
      value: name,
      label: name,
    })),
    ...wards.map((w) => ({
      value: w.name,
      label: w.name,
    })),
  ];

  const activeQuery = isReset
    ? {
        ...query,
        q: '',
        province: '',
        ward: '',
        district: '',
        propertyType: '',
        typeLabel: '',
        minPrice: undefined,
        maxPrice: undefined,
        minArea: undefined,
        maxArea: undefined,
        types: [],
        amenities: [],
        furnishing: '',
        bedrooms: undefined,
        availableBy: '',
      }
    : query;

  const advancedCount =
    activeQuery.amenities.length +
    Number(Boolean(activeQuery.furnishing)) +
    Number(Boolean(activeQuery.bedrooms)) +
    Number(Boolean(activeQuery.availableBy));
  const selectedTypes = getSelectedRentalTypes(activeQuery);
  const [advancedOpen, setAdvancedOpen] = useState(true);

  return (
    <FilterForm
      key={`${JSON.stringify(query)}-${resetNonce}`}
      className="flex min-h-0 flex-1 flex-col overflow-hidden"
    >
      <input type="hidden" name="sort" value={activeQuery.sort} />
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-2 pb-4 [-webkit-overflow-scrolling:touch] sm:px-5 sm:pt-3">
        <div
          className={`items-center justify-between gap-2 ${
            prefix === 'desktop' ? 'hidden sm:flex' : 'flex border-b border-border pb-4'
          }`}
        >
          <h2
            className={`flex items-center gap-2 font-semibold text-navy ${
              prefix === 'desktop' ? 'text-sm' : 'text-lg'
            }`}
          >
            {prefix === 'desktop' && <SlidersHorizontal size={15} />}
            Bộ lọc
          </h2>
          <button
            type="button"
            onClick={handleResetFilters}
            className="text-link text-label text-muted"
          >
            <RotateCcw size={14} />
            Đặt lại
          </button>
        </div>

        {prefix === 'desktop' && (
          <p className="filter-main-label mt-2 hidden text-[11px] tracking-[0.06em] text-muted uppercase sm:block">
            Bộ lọc chính
          </p>
        )}

        {/* Mã bài viết / Từ khóa */}
        <div className="filter-group">
          <label htmlFor={`${prefix}-q`} className="filter-legend">
            Mã bài viết / Từ khóa
          </label>
          <input
            id={`${prefix}-q`}
            name="q"
            type="text"
            maxLength={100}
            defaultValue={activeQuery.q || ''}
            placeholder="VD: LST001 hoặc tiêu đề, tên đường…"
            className="filter-input clear-both mt-1"
          />
        </div>

        {/* Tỉnh / Thành phố */}
        <div className="filter-group">
          <label htmlFor={`${prefix}-province`} className="filter-legend">
            Tỉnh / Thành phố
          </label>
          <div className="clear-both mt-1">
            <SearchableSelect
              name="province"
              value={selectedProvince}
              options={provinceOptions}
              onChange={handleProvinceSelect}
              searchable={true}
              searchPlaceholder="Tìm tỉnh / thành phố..."
              placeholder="Tất cả tỉnh/thành"
              variant="filter"
              icon={<MapPin size={15} />}
            />
          </div>
        </div>

        {/* Khu vực (Xã / Phường theo Tỉnh / Thành đã chọn) */}
        <div className="filter-group">
          <label htmlFor={`${prefix}-ward`} className="filter-legend">
            Khu vực (Xã / Phường)
          </label>
          <div className="clear-both mt-1">
            <SearchableSelect
              name="ward"
              value={selectedWard}
              options={wardOptions}
              onChange={handleWardSelect}
              searchable={true}
              searchPlaceholder="Tìm xã / phường..."
              placeholder={
                selectedProvince ? `Tất cả xã/phường tại ${selectedProvince}` : 'Tất cả xã/phường'
              }
              variant="filter"
              disabled={!selectedProvince}
              disabledPlaceholder="-- Vui lòng chọn tỉnh/thành trước --"
              loading={loadingWards}
              loadingMessage="Đang tải danh sách xã/phường..."
            />
          </div>
        </div>

        <NumberRange
          name="Price"
          title="Giá thuê mỗi tháng"
          unit="đ"
          minValue={activeQuery.minPrice}
          maxValue={activeQuery.maxPrice}
          prefix={prefix}
        />

        <fieldset className="filter-group">
          <legend className="filter-legend">Loại hình</legend>
          {RENTAL_TYPE_LABELS.map((type) => (
            <label key={type} className="filter-choice">
              <input
                type="checkbox"
                name="types"
                value={type}
                defaultChecked={selectedTypes.includes(type)}
              />
              {type}
              <span className="ml-auto text-caption tabular-nums text-muted">
                {typeCounts[type] || 0}
              </span>
            </label>
          ))}
        </fieldset>

        <NumberRange
          name="Area"
          title="Diện tích"
          unit="m²"
          minValue={activeQuery.minArea}
          maxValue={activeQuery.maxArea}
          prefix={prefix}
        />

        <div className="border-t border-border pt-3">
          <button
            type="button"
            aria-expanded={advancedOpen}
            onClick={() => setAdvancedOpen((prev) => !prev)}
            className="flex min-h-10 w-full items-center justify-between gap-2 rounded-lg border border-border bg-surface/50 px-3 text-[13px] font-semibold text-navy transition-colors hover:bg-surface"
          >
            <span>
              Bộ lọc nâng cao{' '}
              {advancedCount > 0 && (
                <span className="ml-1 rounded bg-navy px-2 py-0.5 text-label text-white">
                  {advancedCount}
                </span>
              )}
            </span>
            <ChevronDown
              size={16}
              className={`shrink-0 transition-transform duration-200 ${advancedOpen ? 'rotate-180' : ''}`}
            />
          </button>

          <div
            className={`grid transition-[grid-template-rows,opacity] duration-250 ease-out ${
              advancedOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
            }`}
          >
            <div className="min-h-0 overflow-hidden">
              <fieldset className="filter-group">
                <legend className="filter-legend">Nội thất</legend>
                <div className="clear-both grid grid-cols-2 gap-x-2 sm:block">
                  {[{ value: '', label: 'Tất cả' }, ...FURNISHING_OPTIONS].map((option) => (
                    <label key={option.value} className="filter-choice min-w-0">
                      <input
                        type="radio"
                        name="furnishing"
                        value={option.value}
                        defaultChecked={activeQuery.furnishing === option.value}
                      />
                      <span className="truncate">{option.label}</span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <fieldset className="filter-group">
                <legend className="filter-legend">Tiện ích</legend>
                <p className="clear-both mb-2 text-caption text-muted">
                  Có tất cả tiện ích bạn chọn.
                </p>
                <div className="clear-both grid grid-cols-2 gap-x-2">
                  {FILTER_AMENITIES.map((option) => (
                    <label key={option.value} className="filter-choice min-w-0">
                      <input
                        type="checkbox"
                        name="amenities"
                        value={option.value}
                        defaultChecked={activeQuery.amenities.includes(option.value)}
                      />
                      <span className="truncate">{option.label}</span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <fieldset className="filter-group">
                <legend className="filter-legend">Số phòng ngủ</legend>
                <div className="clear-both flex flex-wrap gap-2">
                  {['', '1', '2', '3'].map((value) => (
                    <label key={value} className="filter-bedroom">
                      <input
                        type="radio"
                        name="bedrooms"
                        value={value}
                        defaultChecked={String(activeQuery.bedrooms || '') === value}
                      />
                      <span>{value === '' ? 'Tất cả' : value === '3' ? '3+' : value}</span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <div className="filter-group">
                <label htmlFor={`${prefix}-availableBy`} className="filter-legend">
                  Có thể vào ở chậm nhất
                </label>
                <input
                  id={`${prefix}-availableBy`}
                  name="availableBy"
                  type="date"
                  defaultValue={activeQuery.availableBy}
                  className="filter-input clear-both"
                />
                <p className="mt-2 text-caption text-muted">
                  Tin chưa có ngày vào ở sẽ không hiện khi bạn chọn ngày.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="shrink-0 border-t border-border bg-white px-4 pt-2.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] sm:px-5 sm:py-3.5">
        <button type="submit" className="button-primary w-full">
          <Search size={17} />
          Áp dụng bộ lọc
        </button>
      </div>
    </FilterForm>
  );
}
