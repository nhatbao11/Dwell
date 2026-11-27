'use client';
import { formatListingPrice } from '@/lib/format';

import { RentalImage } from '@/features/rentals/components/RentalImage';
import Link from 'next/link';
import { ArrowUpRight, Heart, MapPin, Navigation, X } from '@/components/ui/icons';
import { ContactLandlord } from '../components/detail/ContactLandlord';
import { formatMoney } from '@/lib/format';
import { roomDetailsHref } from '@/lib/routes';
import { fixedMonthlyCost } from '../utils/costs';
import { useSavedRoom } from '../hooks/useSavedRoom';
import { kmLabel } from './filter';
import type { WorkplaceListing } from './types';

export function WorkplaceRoomCard({
  room,
  selected = false,
  onSelect,
  onClose,
}: {
  room: WorkplaceListing;
  selected?: boolean;
  onSelect?: () => void;
  onClose?: () => void;
}) {
  const { listing, facts, distance } = room;
  const { saved, toggleSaved } = useSavedRoom(listing.id, listing);

  return (
    <article
      data-card={listing.id}
      onClick={onSelect}
      className={`overflow-hidden rounded-2xl border bg-white shadow-[0_16px_40px_-12px_rgba(16,33,64,0.35)] transition-colors ${
        selected ? 'border-[#193158]' : 'border-[#E5E7EB]'
      }`}
    >
      <div className="flex gap-2.5 p-2.5 sm:gap-3 sm:p-3">
        <Link
          href={roomDetailsHref(listing.id)}
          onClick={(e) => e.stopPropagation()}
          className="relative h-[84px] w-[84px] shrink-0 overflow-hidden rounded-xl bg-[#EEF1F5] sm:h-[96px] sm:w-[116px]"
        >
          <RentalImage
            src={listing.image.src}
            alt={listing.title}
            fill
            sizes="116px"
            className="h-full w-full object-cover"
          />
          <button
            type="button"
            data-save={listing.id}
            aria-label={saved ? `Bỏ lưu tin: ${listing.title}` : `Lưu tin: ${listing.title}`}
            aria-pressed={saved}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              toggleSaved();
            }}
            className={`absolute top-1.5 right-1.5 flex h-7 w-7 items-center justify-center rounded-full border border-[#E5E7EB] transition-colors ${
              saved ? 'bg-[#193158] text-white' : 'bg-white/95 text-[#193158] hover:bg-white'
            }`}
          >
            <Heart size={12} className={saved ? 'fill-current' : ''} />
          </button>
        </Link>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <p className="num text-[15.5px] font-bold leading-none text-[#193158] sm:text-[16.5px]">
                {formatListingPrice(listing)}
                <span className="text-[11px] font-normal text-[#667085]">/tháng</span>
              </p>
              <span className="num inline-flex items-center gap-1 rounded-full bg-[#EEF3FA] px-2 py-0.5 text-[11px] font-semibold text-[#193158]">
                <Navigation size={10} />
                {kmLabel(distance)}
              </span>
            </div>
            {onClose && (
              <button
                type="button"
                aria-label="Đóng thông tin phòng"
                onClick={(e) => {
                  e.stopPropagation();
                  onClose();
                }}
                className="-mt-0.5 -mr-1 flex size-7 shrink-0 items-center justify-center rounded-lg text-[#667085] hover:bg-[#F4F5F7] hover:text-[#193158]"
              >
                <X size={16} />
              </button>
            )}
          </div>

          <h3 className="mt-1 line-clamp-1 text-[13.5px] font-semibold leading-[18px] text-[#202938]">
            <Link
              href={roomDetailsHref(listing.id)}
              onClick={(e) => e.stopPropagation()}
              className="hover:text-[#193158] hover:underline"
            >
              {listing.title}
            </Link>
          </h3>

          <p className="mt-0.5 flex items-start gap-1 text-[11.5px] leading-5 text-[#667085]">
            <MapPin size={11} className="mt-[4.5px] shrink-0" />
            <span className="min-w-0 leading-5 break-words">{facts.area || 'TP. Hồ Chí Minh'}</span>
          </p>
          <p className="num mt-0.5 text-[11.5px] font-medium leading-5 text-[#475467]">
            {listing.areaSqm} m² · {listing.typeLabel}
          </p>

          <p className="mt-1 flex items-baseline justify-between gap-1.5 whitespace-nowrap text-[11px] sm:text-[11.5px]">
            <span className="text-[#667085]">Chi phí cố định đã biết</span>
            <span className="num shrink-0 font-semibold text-[#193158]">
              {formatMoney(fixedMonthlyCost(listing))}
            </span>
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 items-start gap-2 border-t border-[#EDF0F4] bg-white px-2.5 py-2 sm:px-3">
        <div onClick={(event) => event.stopPropagation()}>
          <ContactLandlord room={listing} label="Liên hệ" />
        </div>

        <Link
          href={roomDetailsHref(listing.id)}
          onClick={(e) => e.stopPropagation()}
          className="flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-border px-2 py-2.5 text-[13.5px] font-semibold text-navy transition hover:bg-slate-50 sm:min-h-12 sm:py-3 sm:text-body"
        >
          Xem chi tiết
          <ArrowUpRight size={16} aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}
