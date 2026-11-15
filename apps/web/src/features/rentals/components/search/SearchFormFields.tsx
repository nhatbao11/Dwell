'use client';

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  useTransition,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import { ChevronDown, Search, X } from '@/components/ui/icons';
import { PROPERTY_TYPE_OPTIONS } from '@/features/rentals/config/search-options';
import { findProvince, inferProvinceFromArea } from '@/features/rentals/data/administrative-units';
import { LocationPlateSelector } from './LocationPlateSelector';
import { SearchableSelect, type SelectOption } from './SearchableSelect';

const BASE_PRICE_OPTIONS: SelectOption[] = [
  { value: '', label: 'Mọi mức giá' },
  { value: 'max-3000000', label: 'Dưới 3 tr' },
  { value: '3000000-5000000', label: '3 – 5 tr' },
  { value: '5000000-8000000', label: '5 – 8 tr' },
  { value: '8000000-12000000', label: '8 – 12 tr' },
  { value: 'min-12000000', label: 'Trên 12 tr' },
];

function resolvePriceValue(priceRange?: string, maxPrice?: string, minPrice?: string): string {
  if (priceRange === 'max-3000000' || (!minPrice && maxPrice === '3000000')) return 'max-3000000';
  if (priceRange === '3000000-5000000' || (minPrice === '3000000' && maxPrice === '5000000'))
    return '3000000-5000000';
  if (priceRange === '5000000-8000000' || (minPrice === '5000000' && maxPrice === '8000000'))
    return '5000000-8000000';
  if (priceRange === '8000000-12000000' || (minPrice === '8000000' && maxPrice === '12000000'))
    return '8000000-12000000';
  if (priceRange === 'min-12000000' || (minPrice === '12000000' && !maxPrice))
    return 'min-12000000';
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
  areas = [],
  collapsibleOnMobile = false,
  stickyOnScroll = false,
  mobileDropdowns = false,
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
  collapsibleOnMobile?: boolean;
  stickyOnScroll?: boolean;
  mobileDropdowns?: boolean;
  children?: ReactNode;
}) {
  const currentPriceValue = resolvePriceValue(priceRange, maxPrice, minPrice);
  const matchedProv =
    findProvince(province) ||
    inferProvinceFromArea(district, areas) ||
    inferProvinceFromArea(ward, areas);
  const initialProv = matchedProv ? matchedProv.name : province;
  const initialWard = ward || (district && district !== initialProv ? district : '');
  const [priceChanged, setPriceChanged] = useState(false);
  const [mobileExpanded, setMobileExpanded] = useState(false);
  const [isStuck, setIsStuck] = useState(false);
  const [stickyExpanded, setStickyExpanded] = useState(false);
  const [hasOpenedSheet, setHasOpenedSheet] = useState(false);
  const heroFormRef = useRef<HTMLDivElement>(null);

  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (!stickyOnScroll) return;
    const el = heroFormRef.current;
    if (!el) return;

    const checkSticky = () => {
      if (window.innerWidth >= 640) {
        setIsStuck(false);
        setStickyExpanded(false);
        return;
      }
      const rect = el.getBoundingClientRect();
      const headerHeight = 52;
      const shouldStick = rect.bottom <= headerHeight + 4;
      setIsStuck((prev) => {
        if (prev !== shouldStick && !shouldStick) {
          setStickyExpanded(false);
        }
        return shouldStick;
      });
    };

    checkSticky();
    window.addEventListener('scroll', checkSticky, { passive: true });
    window.addEventListener('resize', checkSticky, { passive: true });
    return () => {
      window.removeEventListener('scroll', checkSticky);
      window.removeEventListener('resize', checkSticky);
    };
  }, [stickyOnScroll]);

  useEffect(() => {
    if (!stickyExpanded) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setStickyExpanded(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [stickyExpanded]);

  useEffect(() => {
    if (!mobileExpanded) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileExpanded(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileExpanded]);

  const summaryLocation = initialProv
    ? initialWard
      ? `${initialWard}, ${initialProv.replace(/^Thành phố /, 'TP. ')}`
      : initialProv
    : initialWard || 'Toàn quốc';
  const summaryType =
    PROPERTY_TYPE_OPTIONS.find((item) => item.value === propertyType)?.label || 'Mọi loại hình';
  const summaryPrice =
    BASE_PRICE_OPTIONS.find((item) => item.value === currentPriceValue)?.label || 'Mọi mức giá';

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const params = new URLSearchParams();

    const selectedPriceRange = String(formData.get('priceRange') || '').trim();
    for (const [key, value] of formData.entries()) {
      if (key !== 'priceRange' && typeof value === 'string' && value.trim())
        params.append(key, value.trim());
    }
    if (selectedPriceRange || priceChanged) {
      params.delete('minPrice');
      params.delete('maxPrice');
      if (selectedPriceRange.startsWith('max-')) {
        params.set('maxPrice', selectedPriceRange.slice(4));
      } else if (selectedPriceRange.startsWith('min-')) {
        params.set('minPrice', selectedPriceRange.slice(4));
      } else if (selectedPriceRange.includes('-')) {
        const [min, max] = selectedPriceRange.split('-');
        if (min) params.set('minPrice', min);
        if (max) params.set('maxPrice', max);
      }
    }
    setMobileExpanded(false);
    setStickyExpanded(false);
    const targetUrl = `/search${params.toString() ? `?${params.toString()}` : ''}`;
    const currentUrl = `${window.location.pathname}${window.location.search}`;
    if (targetUrl === currentUrl) return;
    window.dispatchEvent(new CustomEvent('dwell:search-loading', { detail: { loading: true } }));
    startTransition(() => {
      router.push(targetUrl, { scroll: false });
    });
  }

  const hasCustomFilter =
    summaryLocation !== 'Toàn quốc' ||
    summaryType !== 'Mọi loại hình' ||
    summaryPrice !== 'Mọi mức giá';

  const sheetOpen = stickyExpanded || mobileExpanded;
  const portalMounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const closeSheet = () => {
    setStickyExpanded(false);
    setMobileExpanded(false);
  };

  const renderFormFields = (inSheet = false) => (
    <form
      action="/search"
      method="get"
      aria-label={inSheet ? 'Tìm nhà cho thuê nhanh' : 'Tìm nhà cho thuê'}
      onSubmit={handleSubmit}
      className={`search-plate grid grid-cols-2 gap-1.5 rounded-xl border border-border bg-white p-2 sm:gap-2.5 sm:rounded-2xl sm:p-3 xl:grid-cols-[1.15fr_1fr_1.12fr_auto] ${
        !inSheet && collapsibleOnMobile ? 'hidden sm:grid' : 'grid'
      }`}
    >
      {children}
      <div className="col-span-2 sm:contents">
        <LocationPlateSelector
          province={initialProv}
          ward={initialWard}
          areas={areas}
          mobilePresentation={mobileDropdowns && !inSheet ? 'dropdown' : 'sheet'}
          label="Địa điểm"
        />
      </div>
      <SearchableSelect
        name="propertyType"
        mobilePresentation={mobileDropdowns && !inSheet ? 'dropdown' : 'sheet'}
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
        mobilePresentation={mobileDropdowns && !inSheet ? 'dropdown' : 'sheet'}
        label="Mức giá thuê"
        value={currentPriceValue}
        options={priceOptions()}
        searchable={false}
        onChange={() => setPriceChanged(true)}
        placeholder="Mọi mức giá"
        variant="plate"
      />
      {inSheet ? (
        <div className="col-span-2 flex gap-2">
          <button
            type="button"
            onClick={closeSheet}
            aria-label="Đóng khung tìm kiếm"
            className="button-outline min-h-10 px-3 text-xs"
          >
            Thu gọn
          </button>
          <button
            type="submit"
            disabled={isPending}
            className="button-primary min-h-10 flex-1 px-5 text-[14px]"
          >
            <Search size={17} className={isPending ? 'animate-spin' : ''} />
            {isPending ? 'Đang tìm...' : 'Tìm nhà'}
          </button>
        </div>
      ) : (
        <button
          type="submit"
          disabled={isPending}
          className="button-primary col-span-2 min-h-10 px-5 text-[14px] sm:col-span-1 sm:min-h-16 sm:px-6 sm:text-body xl:px-8"
        >
          <Search size={19} className={isPending ? 'animate-spin' : ''} />
          {isPending ? 'Đang tìm...' : 'Tìm nhà'}
        </button>
      )}
    </form>
  );

  return (
    <div ref={heroFormRef}>
      {collapsibleOnMobile && (
        <button
          type="button"
          onClick={() => {
            setHasOpenedSheet(true);
            setMobileExpanded(true);
          }}
          aria-expanded={mobileExpanded}
          aria-label="Mở rộng thanh tìm kiếm"
          className="flex w-full items-center justify-between gap-2.5 rounded-xl border border-border bg-surface/75 px-3 py-2 text-left transition-colors hover:bg-surface sm:hidden"
        >
          <span className="flex min-w-0 flex-1 items-center gap-2.5">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-navy text-gold">
              <Search size={15} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-semibold text-navy">
                {summaryLocation}
              </span>
              <span className="block truncate text-[11.5px] text-muted">
                {summaryType} · {summaryPrice}
              </span>
            </span>
          </span>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-white px-2 py-1 text-xs font-medium text-navy shadow-2xs ring-1 ring-border">
            Đổi
            <ChevronDown size={13} />
          </span>
        </button>
      )}

      {renderFormFields(false)}

      {stickyOnScroll && (
        <div
          role="region"
          aria-label="Thanh tìm kiếm cố định"
          aria-hidden={!isStuck}
          className={`fixed inset-x-0 top-[52px] z-25 border-b border-border bg-white/98 py-2 shadow-[0_4px_18px_rgba(16,33,64,0.08)] backdrop-blur-md transition-[transform,opacity,visibility] duration-250 ease-out sm:hidden ${
            isStuck
              ? 'visible pointer-events-auto translate-y-0 opacity-100'
              : 'invisible pointer-events-none -translate-y-3 opacity-0'
          }`}
        >
          <div className="page-container">
            <button
              type="button"
              onClick={() => {
                setHasOpenedSheet(true);
                setStickyExpanded(true);
              }}
              aria-expanded={stickyExpanded}
              aria-label="Mở tìm kiếm nhanh dưới header"
              className="mx-auto flex h-10 w-full max-w-2xl items-center justify-between gap-2.5 rounded-full border border-border bg-surface/85 pr-1.5 pl-3.5 text-left shadow-2xs transition hover:border-navy/30 hover:bg-white sm:h-11 sm:pl-4"
            >
              <span className="flex min-w-0 flex-1 items-center gap-2.5">
                <Search size={16} className="shrink-0 text-navy" />
                <span className="truncate text-[13px] font-medium text-navy sm:text-sm">
                  {hasCustomFilter
                    ? `${summaryLocation} · ${summaryType} · ${summaryPrice}`
                    : 'Tìm phòng theo khu vực, loại hình, mức giá…'}
                </span>
              </span>
              <span className="inline-flex h-7 shrink-0 items-center gap-1 rounded-full bg-gold px-3 text-xs font-semibold text-navy sm:h-8 sm:px-3.5">
                Tìm nhà
              </span>
            </button>
          </div>
        </div>
      )}

      {(stickyOnScroll || collapsibleOnMobile) &&
        (() => {
          const sheetLayer = (
            <div className="sm:hidden">
              <div
                aria-hidden="true"
                onClick={closeSheet}
                className={`fixed inset-0 z-50 bg-navy/45 backdrop-blur-[1px] transition-[opacity,visibility] duration-280 ease-out ${
                  sheetOpen
                    ? 'visible pointer-events-auto opacity-100'
                    : 'invisible pointer-events-none opacity-0'
                }`}
              />
              <div
                aria-hidden={!sheetOpen}
                className={`fixed inset-x-0 bottom-0 z-[55] mx-auto w-full max-w-4xl rounded-t-2xl border-t border-border bg-white px-4 pt-2.5 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-[0_-12px_36px_rgba(14,33,64,0.22)] transition-[transform,visibility] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  sheetOpen
                    ? 'visible pointer-events-auto translate-y-0'
                    : 'invisible pointer-events-none translate-y-full'
                }`}
              >
                <div
                  aria-hidden="true"
                  className="mx-auto mb-2 h-1 w-9 rounded-full bg-[#D4DAE3]"
                />
                <div className="mb-2.5 flex items-center justify-between">
                  <p className="text-sm font-semibold text-navy">Tìm phòng theo nhu cầu</p>
                  <button
                    type="button"
                    aria-label="Đóng bảng tìm kiếm"
                    onClick={closeSheet}
                    className="flex size-8 items-center justify-center rounded-lg text-muted hover:bg-surface hover:text-navy"
                  >
                    <X size={18} />
                  </button>
                </div>
                {(sheetOpen || hasOpenedSheet) && renderFormFields(true)}
              </div>
            </div>
          );
          return portalMounted && typeof document !== 'undefined'
            ? createPortal(sheetLayer, document.body)
            : sheetLayer;
        })()}
    </div>
  );
}
