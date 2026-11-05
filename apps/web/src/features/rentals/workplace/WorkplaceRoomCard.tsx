'use client';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Heart, Navigation, X } from '@/components/ui/icons';
import { useSavedRoom } from '../hooks/useSavedRoom';
import { hasFact, kmLabel, ROOM_AMENITIES } from './filter';
import type { WorkplaceListing } from './types';
export function WorkplaceRoomCard({
  room,
  selected = false,
  onSelect,
  onClose,
  compact = false,
}: {
  room: WorkplaceListing;
  selected?: boolean;
  onSelect?: () => void;
  onClose?: () => void;
  compact?: boolean;
}) {
  const { listing, facts, distance } = room;
  const { saved, toggleSaved } = useSavedRoom(listing.id);
  const tags = Object.entries(ROOM_AMENITIES)
    .filter(([key]) => hasFact(facts.amenities[key]))
    .map(([, value]) => value);
  if (hasFact(facts.rules.freeHours)) tags.push('Giờ tự do');
  return (
    <article
      data-workplace-room={listing.id}
      className={`min-w-0 overflow-hidden rounded-xl border bg-white ${selected ? 'border-navy ring-1 ring-navy/30' : 'border-border'} ${compact ? 'shadow-lg lg:shadow-sm' : ''}`}
    >
      <div className="flex items-center justify-between gap-3 px-3 pt-3 text-xs text-muted">
        <span className="flex items-center gap-1">
          <Navigation size={12} />
          Cách công ty <strong className="text-navy">{kmLabel(distance)}</strong>
        </span>
        {onClose && (
          <button
            aria-label="Đóng thẻ phòng"
            className="flex size-7 items-center justify-center rounded hover:bg-slate-100"
            onClick={onClose}
          >
            <X size={16} />
          </button>
        )}
      </div>
      <div className="flex gap-3 p-3">
        <button
          type="button"
          className={`relative shrink-0 overflow-hidden rounded-lg ${compact ? 'h-[72px] w-[72px]' : 'h-[104px] w-[116px]'}`}
          onClick={onSelect}
          aria-label={`Chọn ${listing.title} trên bản đồ`}
        >
          <Image
            unoptimized
            src={listing.image.src}
            alt={listing.image.alt}
            fill
            sizes={compact ? '72px' : '116px'}
            className="object-cover"
          />
        </button>
        <div className="min-w-0 flex-1">
          <p className="text-base font-semibold text-navy">
            {listing.basePriceMonthly.toLocaleString('vi-VN')} đ
            <span className="text-[11px] font-normal text-muted">/tháng</span>
          </p>
          <button
            onClick={onSelect}
            className="mt-1 line-clamp-2 text-left text-[13px] font-medium leading-5 hover:underline"
          >
            {listing.title}
          </button>
          <p className="mt-1 text-xs leading-5 text-muted">
            {facts.area} · {listing.typeLabel} · {listing.areaSqm} m²
          </p>
        </div>
      </div>
      <div className="flex flex-wrap gap-1.5 px-3 pb-3">
        {[
          ...tags.slice(0, 2),
          ...(tags.includes('Giờ tự do') ? ['Giờ tự do'] : tags.slice(2, 3)),
        ].map((tag) => (
          <span key={tag} className="rounded bg-slate-100 px-2 py-1 text-[11px] text-muted">
            {tag}
          </span>
        ))}
      </div>
      <div className="flex items-center gap-2 border-t border-border px-3 py-2.5">
        <Link
          href={`/rooms/${listing.id}`}
          className={`inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-lg px-3 text-xs font-medium ${compact ? 'bg-navy text-white' : 'text-navy hover:bg-slate-50'}`}
        >
          Xem chi tiết <ArrowRight size={15} />
        </Link>
        <button
          className={`flex size-10 items-center justify-center rounded-lg border ${saved ? 'border-navy bg-info-soft text-navy' : 'border-border text-muted'}`}
          aria-label={`${saved ? 'Bỏ lưu' : 'Lưu tin'}: ${listing.title}`}
          aria-pressed={saved}
          onClick={toggleSaved}
        >
          <Heart size={17} fill={saved ? 'currentColor' : 'none'} />
        </button>
      </div>
    </article>
  );
}
