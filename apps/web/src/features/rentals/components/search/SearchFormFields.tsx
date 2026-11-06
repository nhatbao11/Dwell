'use client';

import { useEffect, useState, useTransition, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { MapPin, Search } from '@/components/ui/icons';
import { PROPERTY_TYPE_OPTIONS } from '@/features/rentals/config/search-options';
import { findProvince, VIETNAM_PROVINCES } from '@/features/rentals/data/administrative-units';
import { SearchableSelect, type SelectOption } from './SearchableSelect';

const BASE_PRICE_OPTIONS: SelectOption[] = [
  { value: '', label: 'Mọi mức giá' },
  { value: 'max-5000000', label: '< 5.000.000đ' },
  { value: 'max-10000000', label: '< 10.000.000đ' },
  { value: 'max-20000000', label: '< 20.000.000đ' },
  { value: 'min-20000000', label: '> 20.000.000đ' },
];

function resolvePriceValue(priceRange?: string, maxPrice?: string, minPrice?: string): string {
  if (priceRange === 'max-5000000' || maxPrice === '5000000') return 'max-5000000';
  if (priceRange === 'max-10000000' || maxPrice === '10000000') return 'max-10000000';
  if (priceRange === 'max-20000000' || maxPrice === '20000000') return 'max-20000000';
  if (priceRange === 'min-20000000' || (minPrice === '20000000' && !maxPrice))
    return 'min-20000000';
  return '';
}

function priceOptions(): SelectOption[] {
  return BASE_PRICE_OPTIONS;
}

export function SearchFormFields({
  province = '',
  ward = '',
  district = '',
  propertyType = '',
  maxPrice = '',
  minPrice = '',
  priceRange = '',
  children,
}: {
  province?: string;
  ward?: string;
  district?: string;
  propertyType?: string;
  maxPrice?: string;
  minPrice?: string;
  priceRange?: string;
  provinces?: string[];
  areas?: { district: string; province: string }[];
  children?: ReactNode;
}) {
  const currentPriceValue = resolvePriceValue(priceRange, maxPrice, minPrice);
  const matchedProv = findProvince(province || district);
  const initialProv = province || (matchedProv ? matchedProv.name : '');
  const [currentProvince, setCurrentProvince] = useState(initialProv);
  const [currentWard, setCurrentWard] = useState(ward);
  const [priceChanged, setPriceChanged] = useState(false);

  // Synchronize when prop changes
  useEffect(() => {
    const matched = findProvince(province || district);
    const p = province || (matched ? matched.name : '');
    queueMicrotask(() => {
      setCurrentProvince(p);
      setCurrentWard(ward);
    });
  }, [province, district, ward]);

  // Bi-directional event synchronization with the sidebar filter
  useEffect(() => {
    const handleProvinceChange = (e: Event) => {
      const customEvent = e as CustomEvent<{ province: string }>;
      if (customEvent.detail && typeof customEvent.detail.province === 'string') {
        const next = customEvent.detail.province;
        setCurrentProvince((prev) => {
          if (prev === next) return prev;
          setCurrentWard('');
          return next;
        });
      }
    };
    window.addEventListener('dwell:province-change', handleProvinceChange);
    return () => window.removeEventListener('dwell:province-change', handleProvinceChange);
  }, []);

  function onProvinceChange(val: string) {
    setCurrentProvince(val);
    setCurrentWard('');
    window.dispatchEvent(new CustomEvent('dwell:province-change', { detail: { province: val } }));
  }

  const provinceOptions: SelectOption[] = [
    { value: '', label: 'Tất cả tỉnh/thành' },
    ...VIETNAM_PROVINCES.map((p) => ({
      value: p.name,
      label: p.name,
    })),
  ];

  if (currentProvince && !provinceOptions.some((o) => o.value === currentProvince)) {
    provinceOptions.push({ value: currentProvince, label: currentProvince });
  }

  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const params = new URLSearchParams();

    // Trigger instant loading on the rooms listing container
    window.dispatchEvent(new CustomEvent('dwell:search-loading', { detail: { loading: true } }));

    const selectedPriceRange = String(formData.get('priceRange') || '').trim();
    for (const [key, value] of formData.entries()) {
      if (key !== 'priceRange' && typeof value === 'string' && value.trim())
        params.append(key, value.trim());
    }
    if (selectedPriceRange || priceChanged) {
      params.delete('minPrice');
      params.delete('maxPrice');
      if (selectedPriceRange.startsWith('max-'))
        params.set('maxPrice', selectedPriceRange.slice(4));
      else if (selectedPriceRange.startsWith('min-'))
        params.set('minPrice', selectedPriceRange.slice(4));
    }
    const targetUrl = `/search${params.toString() ? `?${params.toString()}` : ''}`;
    startTransition(() => {
      router.push(targetUrl, { scroll: false });
    });
  }

  return (
    <form
      action="/search"
      method="get"
      aria-label="Tìm nhà cho thuê"
      onSubmit={handleSubmit}
      className="search-plate grid gap-2.5 rounded-2xl border border-border bg-white p-2.5 sm:grid-cols-2 sm:p-3 xl:grid-cols-[1.15fr_1fr_1.12fr_auto]"
    >
      {children}
      {currentWard && <input type="hidden" name="ward" value={currentWard} />}
      <SearchableSelect
        name="province"
        label="Tỉnh / Thành phố"
        value={currentProvince}
        options={provinceOptions}
        onChange={onProvinceChange}
        searchable={true}
        searchPlaceholder="Tìm tỉnh / thành phố..."
        placeholder="Tất cả tỉnh/thành"
        variant="plate"
        icon={<MapPin size={17} />}
      />
      <SearchableSelect
        name="propertyType"
        label="Loại hình"
        value={propertyType}
        options={[
          { value: '', label: 'Tất cả loại hình' },
          ...PROPERTY_TYPE_OPTIONS.map((option) => ({ ...option })),
        ]}
        searchable={false}
        placeholder="Tất cả loại hình"
        variant="plate"
      />
      <SearchableSelect
        name="priceRange"
        label="Mức giá thuê"
        value={currentPriceValue}
        options={priceOptions()}
        searchable={false}
        onChange={() => setPriceChanged(true)}
        placeholder="Mọi mức giá"
        variant="plate"
      />
      <button
        type="submit"
        disabled={isPending}
        className="button-primary min-h-12 px-6 text-body sm:min-h-16 xl:px-8"
      >
        <Search size={19} className={isPending ? 'animate-spin' : ''} />
        {isPending ? 'Đang tìm...' : 'Tìm nhà'}
      </button>
    </form>
  );
}
