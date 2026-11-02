'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  ArrowUpDown,
  Check,
  CircleDashed,
  CirclePlus,
  Clock,
  Equal,
  Heart,
  HeartOff,
  MapPin,
  Snowflake,
  TrendingUp,
  WashingMachine,
  Wifi,
} from 'lucide-react';
import type { SavedListingItem } from '../../types';
import { formatMoney } from '@/lib/format';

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
  const [imgSrc, setImgSrc] = useState(
    item.imageUrl || listing.image?.src || '/images/studio-loft.jpg',
  );

  return (
    <article className="flex flex-col overflow-hidden rounded-[12px] border border-[#E5E7EB] bg-white transition-colors hover:border-[#C6CDD9]">
      {/* Listing image container */}
      <div className="relative aspect-[4/3] shrink-0 overflow-hidden bg-[#EEF1F5]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imgSrc}
          alt={listing.title}
          className="h-full w-full object-cover"
          decoding="async"
          loading="lazy"
          onError={() => setImgSrc(listing.image?.src || '/images/studio-loft.jpg')}
        />

        {/* Compare selection toggle */}
        <button
          type="button"
          aria-label={`${isSelected ? 'Bỏ chọn' : 'Chọn'} so sánh: ${listing.title}`}
          aria-pressed={isSelected}
          onClick={onToggleCompare}
          className="absolute top-3 left-3 flex items-center gap-1.5 rounded-[6px] bg-white/90 px-2 py-1.5 shadow-xs backdrop-blur-xs transition hover:bg-white"
        >
          <span
            className={`flex h-[18px] w-[18px] items-center justify-center rounded-[4px] border ${
              isSelected ? 'border-[#193158] bg-[#193158] text-white' : 'border-[#C6CDD9] bg-white'
            }`}
          >
            {isSelected && <Check size={12} strokeWidth={3} className="text-white" />}
          </span>
          <span
            className={`text-[11.5px] font-medium ${
              isSelected ? 'text-[#193158]' : 'text-[#475467]'
            }`}
          >
            So sánh
          </span>
        </button>

        {/* Unsave / Heart button */}
        <button
          type="button"
          aria-label={`Bỏ lưu tin: ${listing.title}`}
          aria-pressed="true"
          onClick={onUnsave}
          className="absolute top-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-[#193158] text-white shadow-xs transition hover:scale-105 hover:bg-[#254E8C]"
        >
          <Heart size={16} fill="white" className="text-white" />
        </button>
      </div>

      {/* Listing details container */}
      <div className="flex flex-1 flex-col p-4">
        {/* Listing price */}
        <p className="tabular-nums text-[19px] font-semibold leading-none text-[#193158]">
          {formatMoney(listing.basePriceMonthly)}
          <span className="text-[12.5px] font-normal text-[#667085]">/tháng</span>
        </p>

        {/* Listing title */}
        <h2 className="mt-2 text-[15px] font-medium leading-[22px] text-[#202938]">
          <Link
            href={`/rooms/${listing.id}`}
            className="transition hover:text-[#193158] hover:underline"
          >
            {listing.title}
          </Link>
        </h2>

        {/* Listing location line */}
        <p className="mt-1.5 flex items-center gap-1.5 text-[13px] text-[#667085]">
          <MapPin size={14} className="shrink-0" />
          <span>
            {listing.property.ward}, {listing.property.district}
          </span>
        </p>

        {/* Listing specs row */}
        <div className="mt-2.5 flex items-center gap-2.5 text-[13px] text-[#475467]">
          <span className="tabular-nums">{listing.areaSqm} m²</span>
          <span className="h-3 w-px bg-[#E5E7EB]" />
          <span>{listing.typeLabel}</span>
          <span className="h-3 w-px bg-[#E5E7EB]" />
          <span>Tối đa {listing.maxTenants} người</span>
        </div>

        {/* Listing amenities row */}
        <div className="mt-2.5 flex items-center gap-3.5 text-[13px] text-[#475467]">
          {listing.amenities.includes('wifi') && (
            <span className="flex items-center gap-1.5">
              <Wifi size={14} className="text-[#667085]" />
              Internet
            </span>
          )}
          {listing.amenities.includes('air_conditioner') && (
            <span className="flex items-center gap-1.5">
              <Snowflake size={14} className="text-[#667085]" />
              Máy lạnh
            </span>
          )}
          {listing.amenities.includes('washing_machine') && (
            <span className="flex items-center gap-1.5">
              <WashingMachine size={14} className="text-[#667085]" />
              Máy giặt
            </span>
          )}
          {listing.amenities.includes('elevator') && (
            <span className="flex items-center gap-1.5">
              <ArrowUpDown size={14} className="text-[#667085]" />
              Thang máy
            </span>
          )}
        </div>

        {/* Listing fixed cost row */}
        <div className="mt-3 flex items-baseline justify-between border-t border-[#E5E7EB] pt-2.5">
          <span className="text-[12.5px] text-[#667085]">Chi phí cố định đã biết</span>
          <span className="tabular-nums text-[13.5px] font-semibold text-[#193158]">
            {formatMoney(fixedCostMonthly)}/tháng
          </span>
        </div>

        {/* Cost note */}
        <p className="mt-1 flex items-center gap-1.5 text-[12px] text-[#98A2B3]">
          {hasUnknownFeeIcon && <CircleDashed size={12} className="shrink-0" />}
          <span>{costNote}</span>
        </p>

        {/* Price/Fee change alert */}
        {changeAlert && (
          <div
            className={`mt-2.5 flex items-start gap-1.5 rounded-[6px] px-2.5 py-2 text-[12px] leading-[17px] ${
              changeAlert.type === 'price_increased'
                ? 'bg-[#FFFAEB] text-[#B54708]'
                : changeAlert.type === 'fee_added'
                  ? 'bg-[#EEF3FA] text-[#254E8C]'
                  : 'bg-[#F7F8FA] text-[#475467]'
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
        <div className="mt-auto flex items-center justify-between border-t border-[#EDF0F4] pt-3">
          <span className="flex items-center gap-1.5 text-[12px] text-[#98A2B3]">
            <Clock size={12} />
            Đã lưu {savedAt}
          </span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onUnsave}
              className="flex items-center gap-1.5 text-[12.5px] text-[#667085] transition-colors hover:text-[#B42318]"
            >
              <HeartOff size={13} />
              Bỏ lưu
            </button>
            <button
              type="button"
              onClick={onContact}
              className="text-[13px] font-medium text-[#193158] underline decoration-[#C6CDD9] underline-offset-4 transition-colors hover:decoration-[#193158]"
            >
              Liên hệ chủ nhà
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
