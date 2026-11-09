'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { ChevronDown, MapPin, RotateCcw, Search, SlidersHorizontal } from '@/components/ui/icons';
import {
  FILTER_AMENITIES,
  FURNISHING_OPTIONS,
  RENTAL_TYPE_LABELS,
} from '../../config/search-options';
import { findProvince, VIETNAM_PROVINCES, type WardOption } from '../../data/administrative-units';
import type { RentalSearchQuery } from '../../types';
import { getSelectedRentalTypes } from '../../utils/search-params';
import { FilterForm } from './FilterForm';
import { SearchableSelect, type SelectOption } from './SearchableSelect';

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
  return (
    <fieldset className="filter-group">
      <legend className="filter-legend">{title}</legend>
      <div className="grid grid-cols-2 gap-2">
        {['min', 'max'].map((bound, index) => (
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
              defaultValue={index ? maxValue : minValue}
              placeholder={index ? 'Tối đa' : 'Tối thiểu'}
              className="filter-input"
            />
          </div>
        ))}
      </div>
      {name === 'Price' && (
        <p className="mt-2 text-caption text-muted">Lọc theo tiền thuê, chưa gồm phí định kỳ.</p>
      )}
    </fieldset>
  );
}

export function RentalFilterFields({
  query,
  prefix,
  typeCounts,
  initialWards = [],
}: {
  query: RentalSearchQuery;
  prefix: string;
  typeCounts: Record<string, number>;
  areas?: { district: string; province: string }[];
  initialWards?: WardOption[];
}) {
  const matchedProv = findProvince(query.province || query.district);
  const initialProvince = query.province || (matchedProv ? matchedProv.name : '');
  const initialWard =
    query.ward || (query.district && query.district !== initialProvince ? query.district : '');

  const [selectedProvince, setSelectedProvince] = useState(initialProvince);
  const [selectedWard, setSelectedWard] = useState(initialWard);
  const [wards, setWards] = useState<WardOption[]>(initialWards);
  const [loadingWards, setLoadingWards] = useState(false);

  // Sync state if query changes externally
  useEffect(() => {
    const prov = query.province || (findProvince(query.district)?.name ?? '');
    queueMicrotask(() => {
      setSelectedProvince(prov);
      setSelectedWard(
        query.ward || (query.district && query.district !== prov ? query.district : ''),
      );
    });
  }, [query.province, query.ward, query.district]);

  // Bi-directional event synchronization with the top search bar
  useEffect(() => {
    const handleProvinceChange = (e: Event) => {
      const customEvent = e as CustomEvent<{ province: string }>;
      if (customEvent.detail && typeof customEvent.detail.province === 'string') {
        const next = customEvent.detail.province;
        setSelectedProvince((prev) => {
          if (prev === next) return prev;
          setSelectedWard('');
          return next;
        });
      }
    };
    const handleWardChange = (e: Event) => {
      const customEvent = e as CustomEvent<{ ward: string }>;
      if (customEvent.detail && typeof customEvent.detail.ward === 'string') {
        setSelectedWard(customEvent.detail.ward);
      }
    };
    window.addEventListener('dwell:province-change', handleProvinceChange);
    window.addEventListener('dwell:ward-change', handleWardChange);
    return () => {
      window.removeEventListener('dwell:province-change', handleProvinceChange);
      window.removeEventListener('dwell:ward-change', handleWardChange);
    };
  }, []);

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

  const wardOptions: SelectOption[] = [
    {
      value: '',
      label: selectedProvince ? `Tất cả xã/phường tại ${selectedProvince}` : 'Tất cả xã/phường',
    },
    ...wards.map((w) => ({
      value: w.name,
      label: w.name,
    })),
  ];

  const advancedCount =
    query.amenities.length +
    Number(Boolean(query.furnishing)) +
    Number(Boolean(query.bedrooms)) +
    Number(Boolean(query.availableBy));
  const selectedTypes = getSelectedRentalTypes(query);

  return (
    <FilterForm key={JSON.stringify(query)}>
      <input type="hidden" name="sort" value={query.sort} />
      <div
        className={`flex items-center justify-between gap-2 ${prefix === 'desktop' ? '' : 'border-b border-border pb-4'}`}
      >
        <h2
          className={`flex items-center gap-2 font-semibold text-navy ${prefix === 'desktop' ? 'text-sm' : 'text-lg'}`}
        >
          {prefix === 'desktop' && <SlidersHorizontal size={15} />}
          Bộ lọc
        </h2>
        <Link
          href="/search"
          scroll={false}
          onClick={() => {
            window.dispatchEvent(
              new CustomEvent('dwell:search-loading', { detail: { loading: true } }),
            );
          }}
          className="text-link text-label text-muted"
        >
          <RotateCcw size={14} />
          Đặt lại
        </Link>
      </div>

      {prefix === 'desktop' && (
        <p className="filter-main-label mt-3 text-[11px] tracking-[0.06em] text-muted uppercase">
          Bộ lọc chính
        </p>
      )}

      {/* Tỉnh / Thành phố */}
      <div className="filter-group">
        <label htmlFor={`${prefix}-province`} className="filter-legend">
          Tỉnh / Thành phố
        </label>
        <div className="mt-1">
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
        <div className="mt-1">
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
        minValue={query.minPrice}
        maxValue={query.maxPrice}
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
        minValue={query.minArea}
        maxValue={query.maxArea}
        prefix={prefix}
      />

      <details open className="border-t border-border pt-4">
        <summary className="flex min-h-11 list-none items-center justify-between gap-2 font-semibold text-navy">
          <span>
            Bộ lọc nâng cao{' '}
            {advancedCount > 0 && (
              <span className="ml-1 rounded bg-navy px-2 py-0.5 text-label text-white">
                {advancedCount}
              </span>
            )}
          </span>
          <ChevronDown size={17} className="shrink-0" />
        </summary>

        <fieldset className="filter-group">
          <legend className="filter-legend">Nội thất</legend>
          {[{ value: '', label: 'Tất cả' }, ...FURNISHING_OPTIONS].map((option) => (
            <label key={option.value} className="filter-choice">
              <input
                type="radio"
                name="furnishing"
                value={option.value}
                defaultChecked={query.furnishing === option.value}
              />
              {option.label}
            </label>
          ))}
        </fieldset>

        <fieldset className="filter-group">
          <legend className="filter-legend">Tiện ích</legend>
          <p className="mb-2 text-caption text-muted">Có tất cả tiện ích bạn chọn.</p>
          <div className="grid grid-cols-2 gap-x-2">
            {FILTER_AMENITIES.map((option) => (
              <label key={option.value} className="filter-choice">
                <input
                  type="checkbox"
                  name="amenities"
                  value={option.value}
                  defaultChecked={query.amenities.includes(option.value)}
                />
                <span className="truncate">{option.label}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="filter-group">
          <legend className="filter-legend">
            Số phòng ngủ <span className="text-caption text-muted">(chưa có dữ liệu)</span>
          </legend>
          <div className="flex flex-wrap gap-2">
            {['', '1', '2', '3'].map((value) => (
              <label key={value} className="filter-bedroom">
                <input
                  type="radio"
                  name="bedrooms"
                  value={value}
                  disabled={value !== ''}
                  defaultChecked={value === ''}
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
            defaultValue={query.availableBy}
            className="filter-input"
          />
          <p className="mt-2 text-caption text-muted">
            Tin chưa có ngày vào ở sẽ không hiện khi bạn chọn ngày. Các tiêu chí khác cũng chỉ xét
            thông tin đã cung cấp.
          </p>
        </div>
      </details>

      <div
        className={`${prefix === 'mobile' ? 'sticky bottom-0 bg-white' : ''} mt-4 border-t border-border pt-4`}
      >
        <button type="submit" className="button-primary w-full">
          <Search size={17} />
          Áp dụng bộ lọc
        </button>
      </div>
    </FilterForm>
  );
}
