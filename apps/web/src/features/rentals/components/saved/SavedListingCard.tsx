'use client';
import { formatListingPrice } from '@/lib/format';

import { RentalImage } from '@/features/rentals/components/RentalImage';
import Link from 'next/link';
import {
  ArrowUpDown,
  Check,
  CircleDashed,
  CirclePlus,
  Clock,
  Equal,
  Bookmark,
  BookmarkMinus,
  MapPin,
  Snowflake,
  TrendingUp,
  WashingMachine,
  Wifi,
} from '@/components/ui/icons';
import type { SavedListingItem } from '../../types';
import { formatMoney } from '@/lib/format';
import { hasAmenity } from '../../config/amenities';
import { fullPublicLocationLabel } from '@/lib/location-label';

interface SavedListingCardProps {
  item: SavedListingItem;
  isSelected: boolean;
  onToggleCompare: () => void;
  onUnsave: () => void;
  onContact: () => void;
}

export function SavedListingCard({
  item,
  isSelected,
  onToggleCompare,
  onUnsave,
  onContact,
}: SavedListingCardProps) {
  const { listing, savedAt, fixedCostMonthly, costNote, hasUnknownFeeIcon, changeAlert } = item;

  return (
    <article
      className={`flex flex-col overflow-hidden rounded-[12px] border bg-white p-3 transition-colors sm:p-0 ${
        isSelected ? 'border-navy ring-1 ring-navy/20' : 'border-border hover:border-[#C6CDD9]'
      }`}
    >
      <div className="flex gap-3 sm:block">
        {/* Listing image container */}
        <div className="relative h-[104px] w-[112px] shrink-0 overflow-hidden rounded-[8px] bg-[#EEF1F5] sm:h-auto sm:w-full sm:aspect-[4/3] sm:rounded-none">
          <RentalImage
            src={listing.image.src}
            alt={listing.image.alt}
            fill
            sizes="(min-width: 1280px) 340px, (min-width: 640px) 44vw, 112px"
            className="object-cover"
          />

          {/* Compare selection toggle (Desktop overlay) */}
          <button
            type="button"
            aria-label={`${isSelected ? 'Bỏ chọn' : 'Chọn'} so sánh: ${listing.title}`}
            aria-pressed={isSelected}
            onClick={onToggleCompare}
            className="hidden items-center rounded-[6px] bg-white/92 shadow-xs backdrop-blur-xs transition hover:bg-white sm:absolute sm:top-3 sm:left-3 sm:flex sm:min-h-10 sm:gap-1.5 sm:px-2 sm:py-1.5"
          >
            <span
              className={`flex h-[18px] w-[18px] items-center justify-center rounded-[4px] border ${
                isSelected ? 'border-navy bg-navy text-white' : 'border-[#C6CDD9] bg-white'
              }`}
            >
              {isSelected && <Check size={12} className="text-white" />}
            </span>
            <span
              className={`text-caption font-medium ${isSelected ? 'text-navy' : 'text-[#475467]'}`}
            >
              So sánh
            </span>
          </button>

          {/* Unsave / bookmark button */}
          <button
            type="button"
            aria-label={`Bỏ lưu tin: ${listing.title}`}
            aria-pressed="true"
            onClick={onUnsave}
            className="absolute top-1.5 right-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-navy text-white shadow-xs transition hover:scale-105 hover:bg-info sm:top-3 sm:right-3 sm:h-10 sm:w-10"
          >
            <Bookmark size={13} fill="white" className="text-white sm:size-[15px]" />
          </button>
        </div>

        {/* Listing primary info */}
        <div className="flex min-w-0 flex-1 flex-col sm:p-4 sm:pb-0">
          {/* Listing price */}
          <p className="tabular-nums text-[15.5px] font-semibold leading-none text-navy sm:text-price">
            {formatListingPrice(listing)}
            <span className="text-xs font-normal text-muted sm:text-caption">/tháng</span>
          </p>

          {/* Listing title */}
          <h2 className="mt-1 line-clamp-2 text-[14px] font-medium leading-[19px] text-ink sm:mt-2 sm:text-body sm:leading-[22px]">
            <Link
              href={`/rooms/${listing.id}`}
              className="transition hover:text-navy hover:underline"
            >
              {listing.title}
            </Link>
          </h2>

          {/* Listing location line */}
          <p className="mt-1 flex min-w-0 items-start gap-1 text-xs text-muted sm:mt-1.5 sm:gap-1.5 sm:text-sm">
            <MapPin size={12} className="mt-1 shrink-0 sm:mt-[3.5px] sm:size-[13px]" />
            <span className="min-w-0 leading-5 break-words">
              {fullPublicLocationLabel(listing.property)}
            </span>
          </p>

          {/* Listing specs row */}
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-[#475467] sm:mt-2.5 sm:gap-2.5 sm:text-sm">
            <span className="tabular-nums">{listing.areaSqm} m²</span>
            <span className="h-3 w-px bg-border" />
            <span>{listing.typeLabel}</span>
            <span className="hidden h-3 w-px bg-border sm:inline" />
            {listing.maxTenants != null && (
              <span className="hidden sm:inline">Tối đa {listing.maxTenants} người</span>
            )}
          </div>

          {/* Listing amenities row */}
          <div className="mt-2 hidden flex-wrap items-center gap-2.5 text-[12.5px] text-[#475467] sm:mt-2.5 sm:flex sm:gap-3.5 sm:text-sm">
            {hasAmenity(listing.amenities, 'wifi') && (
              <span className="flex items-center gap-1.5">
                <Wifi size={14} className="text-muted" />
                Internet
              </span>
            )}
            {hasAmenity(listing.amenities, 'air_conditioner') && (
              <span className="flex items-center gap-1.5">
                <Snowflake size={14} className="text-muted" />
                Máy lạnh
              </span>
            )}
            {hasAmenity(listing.amenities, 'washing_machine') && (
              <span className="flex items-center gap-1.5">
                <WashingMachine size={14} className="text-muted" />
                Máy giặt
              </span>
            )}
            {hasAmenity(listing.amenities, 'elevator') && (
              <span className="flex items-center gap-1.5">
                <ArrowUpDown size={14} className="text-muted" />
                Thang máy
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Listing secondary details & footer */}
      <div className="flex flex-1 flex-col sm:px-4 sm:pb-4">
        {/* Listing fixed cost row */}
        <div className="mt-2.5 flex flex-wrap items-baseline justify-between gap-x-3 border-t border-border pt-2 sm:mt-3 sm:pt-2.5">
          <span className="text-caption text-muted">Chi phí cố định đã biết</span>
          <span className="tabular-nums text-[13px] font-semibold text-navy sm:text-sm">
            {formatMoney(fixedCostMonthly)}/tháng
          </span>
        </div>

        {/* Cost note */}
        <p className="mt-1 hidden items-center gap-1.5 text-caption text-muted sm:flex">
          {hasUnknownFeeIcon && <CircleDashed size={12} className="shrink-0" />}
          <span>{costNote}</span>
        </p>

        {/* Price/Fee change alert */}
        {changeAlert && (
          <div
            className={`mt-2 flex items-start gap-1.5 rounded-[6px] px-2.5 py-1.5 text-caption leading-[17px] sm:mt-2.5 sm:py-2 ${
              changeAlert.type === 'price_increased'
                ? 'bg-warning-soft text-warning'
                : changeAlert.type === 'fee_added'
                  ? 'bg-info-soft text-info'
                  : 'bg-canvas text-[#475467]'
            }`}
          >
            {changeAlert.type === 'price_increased' && (
              <TrendingUp size={13} className="mt-0.5 shrink-0" />
            )}
            {changeAlert.type === 'fee_added' && (
              <CirclePlus size={13} className="mt-0.5 shrink-0" />
            )}
            {changeAlert.type === 'no_change' && <Equal size={13} className="mt-0.5 shrink-0" />}
            <span>{changeAlert.message}</span>
          </div>
        )}

        {/* Listing card footer bar */}
        <div className="mt-auto flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5 border-t border-[#EDF0F4] pt-2.5 sm:pt-3">
          <span className="flex items-center gap-1 text-caption text-muted">
            <Clock size={12} />
            Đã lưu {savedAt}
          </span>
          <div className="flex items-center gap-2.5 sm:gap-3">
            {/* Nút chọn So sánh gọn gàng trên điện thoại (< 640px) */}
            <button
              type="button"
              aria-label={`${isSelected ? 'Bỏ chọn' : 'Chọn'} so sánh: ${listing.title}`}
              aria-pressed={isSelected}
              onClick={onToggleCompare}
              className={`inline-flex min-h-8 items-center gap-1.5 rounded-md border px-2 py-1 text-xs font-medium transition-colors sm:hidden ${
                isSelected
                  ? 'border-navy/30 bg-info-soft text-navy'
                  : 'border-border bg-white text-[#475467] hover:border-[#C6CDD9]'
              }`}
            >
              <span
                className={`flex size-3.5 items-center justify-center rounded-[3px] border ${
                  isSelected ? 'border-navy bg-navy text-white' : 'border-[#C6CDD9] bg-white'
                }`}
              >
                {isSelected && <Check size={10} className="text-white" />}
              </span>
              <span>So sánh</span>
            </button>
            <button
              type="button"
              onClick={onUnsave}
              className="hidden min-h-8 items-center gap-1 text-xs text-muted transition-colors hover:text-error sm:flex sm:min-h-10 sm:text-sm"
            >
              <BookmarkMinus size={13} />
              Bỏ lưu
            </button>
            <button
              type="button"
              onClick={onContact}
              className="min-h-8 text-xs font-medium text-navy underline decoration-[#C6CDD9] underline-offset-4 transition-colors hover:decoration-[#193158] sm:min-h-10 sm:text-sm"
            >
              Liên hệ chủ nhà
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
