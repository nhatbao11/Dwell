import Link from 'next/link';
import { ChevronDown, RotateCcw, Search } from '@/components/ui/icons';
import {
  FILTER_AMENITIES,
  FURNISHING_OPTIONS,
  RENTAL_DISTRICTS,
  RENTAL_TYPE_LABELS,
} from '../../config/search-options';
import type { RentalSearchQuery } from '../../types';
import { getSelectedRentalTypes } from '../../utils/search-params';
import { FilterForm } from './FilterForm';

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
}: {
  query: RentalSearchQuery;
  prefix: string;
  typeCounts: Record<string, number>;
}) {
  const advancedCount =
    query.amenities.length +
    Number(Boolean(query.furnishing)) +
    Number(Boolean(query.bedrooms)) +
    Number(Boolean(query.availableBy));
  const selectedTypes = getSelectedRentalTypes(query);
  return (
    <FilterForm key={JSON.stringify(query)}>
      <input type="hidden" name="sort" value={query.sort} />
      <div className="flex items-center justify-between gap-2 border-b border-border pb-4">
        <h2 className="text-lg font-semibold text-navy">Bộ lọc</h2>
        <Link href="/search" className="text-link text-label text-muted">
          <RotateCcw size={14} />
          Đặt lại
        </Link>
      </div>
      <div className="filter-group">
        <label htmlFor={`${prefix}-district`} className="filter-legend">
          Khu vực
        </label>
        <select
          id={`${prefix}-district`}
          name="district"
          defaultValue={query.district}
          className="filter-input"
        >
          <option value="">TP. Hồ Chí Minh</option>
          {query.district && !RENTAL_DISTRICTS.some((d) => d === query.district) && (
            <option value={query.district}>Khu vực không có dữ liệu</option>
          )}
          {RENTAL_DISTRICTS.map((d) => (
            <option key={d}>{d}</option>
          ))}
        </select>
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
          {FILTER_AMENITIES.map((option) => (
            <label key={option.value} className="filter-choice">
              <input
                type="checkbox"
                name="amenities"
                value={option.value}
                defaultChecked={query.amenities.includes(option.value)}
              />
              {option.label}
            </label>
          ))}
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
      <div className="sticky bottom-0 border-t border-border bg-white py-4">
        <button type="submit" className="button-primary w-full">
          <Search size={17} />
          Áp dụng bộ lọc
        </button>
      </div>
    </FilterForm>
  );
}
