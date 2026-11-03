import { ChevronDown, MapPin, Search } from '@/components/ui/icons';
import { RENTAL_DISTRICTS, PROPERTY_TYPE_OPTIONS } from '@/features/rentals/config/search-options';
import type { RentalSearchParams } from '@/features/rentals/types';
import { parseRentalSearchParams } from '@/features/rentals/utils/search-params';

export async function SearchForm({ searchParams }: { searchParams: Promise<RentalSearchParams> }) {
  const query = parseRentalSearchParams(await searchParams);
  return (
    <SearchFormFields
      district={query.district}
      propertyType={query.propertyType}
      maxPrice={query.maxPrice ? String(query.maxPrice) : ''}
    />
  );
}

export function SearchFormFields({
  district = '',
  propertyType = '',
  maxPrice = '',
}: {
  district?: string;
  propertyType?: string;
  maxPrice?: string;
}) {
  return (
    <form
      key={`${district}:${propertyType}:${maxPrice}`}
      action="/search"
      method="get"
      aria-label="Tìm nhà cho thuê"
      className="search-plate grid gap-2.5 rounded-2xl border border-border bg-white p-2.5 sm:p-3 sm:grid-cols-2 xl:grid-cols-[1.15fr_1fr_1.12fr_auto]"
    >
      <div className="search-field">
        <label htmlFor="district">Địa điểm</label>
        <div className="relative">
          <MapPin size={16} className="pointer-events-none absolute top-2 left-0 text-navy/65" />
          <select id="district" name="district" defaultValue={district} className="pl-6">
            <option value="">TP. Hồ Chí Minh</option>
            {RENTAL_DISTRICTS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
          <ChevronDown size={16} className="select-chevron" />
        </div>
      </div>
      <div className="search-field">
        <label htmlFor="propertyType">Loại hình</label>
        <div className="relative">
          <select id="propertyType" name="propertyType" defaultValue={propertyType}>
            <option value="">Tất cả loại hình</option>
            {PROPERTY_TYPE_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          <ChevronDown size={16} className="select-chevron" />
        </div>
      </div>
      <div className="search-field">
        <label htmlFor="maxPrice">Tiền thuê mỗi tháng</label>
        <div className="relative">
          <select id="maxPrice" name="maxPrice" defaultValue={maxPrice}>
            <option value="">Tất cả mức giá</option>
            <option value="3000000">Đến 3.000.000 đ</option>
            <option value="5000000">Đến 5.000.000 đ</option>
            <option value="8000000">Đến 8.000.000 đ</option>
            <option value="15000000">Đến 15.000.000 đ</option>
          </select>
          <ChevronDown size={16} className="select-chevron" />
        </div>
      </div>
      <button type="submit" className="button-primary min-h-12 px-6 text-body sm:min-h-16 xl:px-8">
        <Search size={19} />
        Tìm nhà
      </button>
    </form>
  );
}
