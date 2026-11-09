'use client';

import { RentalImage } from '@/features/rentals/components/RentalImage';
import Link from 'next/link';
import {
  AppWindow,
  Armchair,
  Bath,
  ChevronRight,
  Clock,
  CookingPot,
  Heart,
  Layers,
  MapPin,
  Navigation,
  Snowflake,
  Sun,
  WashingMachine,
} from '@/components/ui/icons';
import { useSavedRoom } from '../hooks/useSavedRoom';
import { hasFact, kmLabel } from './filter';
import type { WorkplaceListing } from './types';

const AMENITY_DEFS: [string, string, typeof Bath][] = [
  ['wc', 'WC riêng', Bath],
  ['balcony', 'Ban công', Sun],
  ['ac', 'Máy lạnh', Snowflake],
  ['mezzanine', 'Gác lửng', Layers],
  ['kitchen', 'Bếp riêng', CookingPot],
  ['furniture', 'Nội thất', Armchair],
  ['washer', 'Máy giặt', WashingMachine],
  ['windows', 'Cửa sổ', AppWindow],
];

export function WorkplaceRoomCard({
  room,
  selected = false,
  onSelect,
}: {
  room: WorkplaceListing;
  selected?: boolean;
  onSelect?: () => void;
}) {
  const { listing, facts, distance } = room;
  const { saved, toggleSaved } = useSavedRoom(listing.id, listing);

  const chips: { label: string; Icon: typeof Bath }[] = [];
  for (const [key, label, Icon] of AMENITY_DEFS) {
    if (hasFact(facts.amenities[key])) {
      chips.push({ label, Icon });
    }
  }
  if (hasFact(facts.rules.freeHours)) {
    chips.push({ label: 'Giờ tự do', Icon: Clock });
  }

  const visibleChips = chips.slice(0, 3);
  const hiddenChipCount = Math.max(0, chips.length - visibleChips.length);

  return (
    <article
      data-card={listing.id}
      onClick={onSelect}
      className={`cursor-pointer rounded-[12px] border bg-white transition-colors ${
        selected
          ? 'border-[#193158] shadow-[0_0_0_1px_#193158_inset]'
          : 'border-[#E5E7EB] hover:border-[#C6CDD9]'
      }`}
    >
      <div className="flex gap-3 p-3">
        <div className="relative h-[104px] w-[136px] shrink-0 overflow-hidden rounded-[8px] bg-[#EEF1F5]">
          <RentalImage
            src={listing.image.src}
            alt={`${listing.title}`}
            fill
            sizes="136px"
            className="h-full w-full object-cover"
          />
          <button
            type="button"
            data-save={listing.id}
            aria-label={saved ? `Bỏ lưu tin: ${listing.title}` : `Lưu tin: ${listing.title}`}
            aria-pressed={saved}
            onClick={(e) => {
              e.stopPropagation();
              toggleSaved();
            }}
            className={`absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full border border-[#E5E7EB] transition-colors ${
              saved ? 'bg-[#193158] text-white' : 'bg-white/95 text-[#193158] hover:bg-white'
            }`}
          >
            <Heart size={13} className={saved ? 'fill-current' : ''} />
          </button>
        </div>
        <div className="min-w-0 flex-1">
          <p className="num text-[16px] font-semibold leading-none text-[#193158]">
            {listing.basePriceMonthly.toLocaleString('vi-VN')} đ
            <span className="text-[11.5px] font-normal text-[#667085]">/tháng</span>
          </p>
          <h3 className="mt-1.5 line-clamp-2 text-[13.5px] font-medium leading-[19px] text-[#202938]">
            {listing.title}
          </h3>
          <p className="num mt-1 flex items-center gap-1 text-[12px] font-medium text-[#254E8C]">
            <Navigation size={12} />
            Cách công ty {kmLabel(distance)}
          </p>
          <p className="mt-1 flex items-center gap-1.5 text-[11.5px] text-[#667085]">
            <MapPin size={12} />
            <span className="truncate">{facts.area || 'TP. Hồ Chí Minh'}</span>
          </p>
          <p className="num mt-1 text-[11.5px] text-[#475467]">
            {listing.areaSqm} m² <span className="mx-1 text-[#D4DAE3]">|</span> {listing.typeLabel}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-1.5 border-t border-[#EDF0F4] px-3 py-2.5">
        {visibleChips.map(({ label, Icon }) => (
          <span
            key={label}
            className="inline-flex items-center gap-1 rounded-[6px] bg-[#F4F5F7] px-1.5 py-[2px] text-[11px] text-[#475467]"
          >
            <Icon size={11} className="text-[#667085]" />
            {label}
          </span>
        ))}
        {hiddenChipCount > 0 && (
          <span
            className="inline-flex rounded-[6px] bg-[#EEF3FA] px-1.5 py-[2px] text-[11px] font-medium text-[#193158]"
            aria-label={`Còn ${hiddenChipCount} tiện ích khác`}
          >
            +{hiddenChipCount}
          </span>
        )}
        <Link
          href={`/rooms/${listing.id}`}
          onClick={(e) => e.stopPropagation()}
          className="ml-auto flex h-8 items-center gap-1 rounded-[6px] px-2 text-[12px] font-medium text-[#193158] hover:bg-[#EEF3FA]"
        >
          Xem chi tiết
          <ChevronRight size={12} />
        </Link>
      </div>
    </article>
  );
}
