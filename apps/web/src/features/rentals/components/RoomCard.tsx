import { roomDetailsHref } from '@/lib/routes';
import Link from 'next/link';
import { CalendarDays, MapPin, Users } from '@/components/ui/icons';
import type { RentalListing } from '@dwell/types';
import { formatDate, formatMoney } from '@/lib/format';
import { fixedMonthlyCost } from '@/features/rentals/utils/costs';
import { SaveListingButton } from '@/features/rentals/components/SaveListingButton';
import { RoomDetailsLink } from '@/features/rentals/components/RoomDetailsLink';
import { getAmenity } from '@/features/rentals/config/amenities';
import { publicAreaLabel } from '@/lib/location-label';
import { RentalImage } from '@/features/rentals/components/RentalImage';

const AMENITY_DISPLAY_PRIORITY = [
  ['wifi', 'Wifi/Internet', 'Wifi'],
  ['air_conditioner', 'Máy lạnh'],
  ['washing_machine', 'Máy giặt'],
  ['parking', 'Chỗ để xe máy', 'Chỗ để xe'],
  ['private_kitchen', 'Bếp nấu', 'Bếp riêng'],
  ['elevator', 'Thang máy'],
  ['water_heater', 'Máy nước nóng', 'Nóng lạnh'],
  ['furnished', 'Full nội thất'],
  ['refrigerator', 'Tủ lạnh'],
  ['security', 'Bảo vệ'],
  ['camera', 'Camera an ninh', 'Camera'],
  ['fire_safety', 'Hệ thống phòng cháy chữa cháy', 'PCCC'],
];

function amenityDisplayRank(key: string, shortLabel: string) {
  const rank = AMENITY_DISPLAY_PRIORITY.findIndex(
    (aliases) => aliases.includes(key) || aliases.includes(shortLabel),
  );
  return rank === -1 ? AMENITY_DISPLAY_PRIORITY.length : rank;
}

export function RoomCard({
  listing,
  priority = false,
  showAvailability = false,
  variant = 'search',
}: {
  listing: RentalListing;
  priority?: boolean;
  showAvailability?: boolean;
  variant?: 'search' | 'compact';
}) {
  const searchCard = variant === 'search';
  const amenities = listing.amenities
    .flatMap((key) => {
      const amenity = getAmenity(key);
      return amenity ? [{ key, ...amenity }] : [];
    })
    .sort(
      (first, second) =>
        amenityDisplayRank(first.key, first.shortLabel) -
        amenityDisplayRank(second.key, second.shortLabel),
    );
  const visibleAmenityCount = 3;
  const visibleAmenities = amenities.slice(0, visibleAmenityCount);
  const remainingAmenities = amenities.slice(visibleAmenityCount);

  return (
    <article
      className={`@container group flex h-full min-w-0 flex-col overflow-hidden rounded-xl border border-border bg-white ${searchCard ? 'transition-colors hover:border-[#c6cdd9]' : 'transition-shadow duration-300 hover:border-navy/25 hover:shadow-lg hover:shadow-navy/5'}`}
    >
      <div
        className={`relative shrink-0 overflow-hidden bg-surface ${searchCard ? 'aspect-[4/3]' : 'aspect-[16/10] max-h-60 sm:aspect-[4/3]'}`}
      >
        <Link
          href={roomDetailsHref(listing.id)}
          aria-label={`Xem phòng: ${listing.title}`}
          className="absolute inset-0"
        >
          <RentalImage
            src={listing.image.src}
            alt={listing.image.alt}
            fill
            priority={priority}
            sizes="(max-width: 639px) calc(100vw - 32px), (max-width: 767px) 50vw, (max-width: 1023px) 33vw, (max-width: 1279px) 50vw, 33vw"
            className="object-cover transition-transform duration-500 motion-safe:group-hover:scale-[1.025]"
          />
        </Link>
        <SaveListingButton id={listing.id} title={listing.title} listing={listing} />
      </div>
      <div className={`flex flex-1 flex-col ${searchCard ? 'p-4' : 'p-4 sm:p-[18px]'}`}>
        <p
          className={`flex items-baseline gap-1 whitespace-nowrap font-semibold tabular-nums text-navy ${searchCard ? 'text-[19px] leading-none' : 'text-[clamp(0.875rem,5.5cqw,1.25rem)] leading-tight'}`}
        >
          {formatMoney(listing.basePriceMonthly)}
          <span
            className={`${searchCard ? 'text-[12.5px]' : 'text-[0.6875rem]'} font-normal text-muted`}
          >
            /tháng
          </span>
        </p>
        <h3
          className={`min-w-0 font-medium ${searchCard ? 'mt-2 min-h-11 text-[15px] leading-[22px]' : 'mt-1.5 text-sm leading-5'}`}
          style={{ textWrap: 'wrap' }}
          title={listing.title}
        >
          <RoomDetailsLink
            listing={listing}
            className={`block text-left transition-colors hover:text-navy hover:underline hover:underline-offset-4 ${searchCard ? 'line-clamp-2' : 'truncate'}`}
          />
        </h3>
        <p
          className={`mt-1.5 flex items-center text-muted ${searchCard ? 'gap-1.5 text-[13px]' : 'gap-1 text-xs leading-5'}`}
        >
          <MapPin size={searchCard ? 14 : 12} className="shrink-0" />
          <span className="truncate" title={publicAreaLabel(listing.property)}>
            {publicAreaLabel(listing.property)}
          </span>
        </p>
        <div
          className={`flex flex-wrap items-center gap-y-1 text-ink/85 ${searchCard ? 'mt-2.5 gap-x-2.5 text-[13px]' : 'mt-2 gap-x-2 text-[0.75rem] leading-5'}`}
        >
          <span>{listing.areaSqm} m²</span>
          <span aria-hidden="true" className="h-3 border-l border-border" />
          <span className="min-w-0 truncate" title={listing.typeLabel}>
            {listing.typeLabel}
          </span>
          <span aria-hidden="true" className="h-3 border-l border-border" />
          <span className="inline-flex shrink-0 items-center gap-1">
            {!searchCard && <Users size={12} className="text-muted" />}
            Tối đa {listing.maxTenants} người
          </span>
        </div>
        <div
          className={`flex min-h-5 items-center text-muted ${searchCard ? 'mt-2.5 gap-3.5 text-[13px]' : 'mt-2 gap-3 text-[0.75rem] leading-5'}`}
        >
          {visibleAmenities.map((amenity) => (
            <span
              key={amenity.key}
              title={amenity.label}
              className={`inline-flex min-w-0 items-center ${searchCard ? 'gap-1.5' : 'gap-1'}`}
            >
              <amenity.icon size={searchCard ? 14 : 12} className="shrink-0" />
              <span className="truncate">{amenity.shortLabel}</span>
            </span>
          ))}
          {remainingAmenities.length > 0 && (
            <span
              className="shrink-0 rounded-md bg-surface px-1.5 py-0.5 text-xs font-medium text-navy"
              title={remainingAmenities.map((amenity) => amenity.label).join(', ')}
              aria-label={`Thêm ${remainingAmenities.length} tiện ích: ${remainingAmenities.map((amenity) => amenity.label).join(', ')}`}
            >
              +{remainingAmenities.length}
            </span>
          )}
        </div>
        {showAvailability && (
          <p
            className={`flex items-center text-muted ${searchCard ? 'mt-2 gap-1.5 text-[12.5px]' : 'mt-1.5 gap-1 text-xs leading-5'}`}
          >
            <CalendarDays size={searchCard ? 13 : 12} className="shrink-0" />
            {listing.availableFrom
              ? `Vào ở từ ${formatDate(listing.availableFrom)}`
              : 'Chưa có ngày vào ở'}
          </p>
        )}
        <div className="mt-auto pt-3">
          <div
            className={`flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1 border-t border-border ${searchCard ? 'pt-2.5' : 'pt-2'}`}
          >
            <span
              className={`${searchCard ? 'text-[12.5px]' : 'text-[0.6875rem] leading-5'} text-muted`}
            >
              Chi phí cố định đã biết
            </span>
            <span
              className={`${searchCard ? 'text-[13.5px]' : 'text-xs'} font-semibold tabular-nums text-navy`}
            >
              {formatMoney(fixedMonthlyCost(listing))}
            </span>
          </div>
          <p
            className={`${searchCard ? 'mt-1 text-xs' : 'mt-0.5 text-[0.6875rem] leading-5'} truncate text-muted`}
            title={`${listing.costNote}${showAvailability ? `. Cập nhật ${formatDate(listing.updatedAt)}` : ''}`}
          >
            {listing.costNote}
            {showAvailability && <> · Cập nhật {formatDate(listing.updatedAt)}</>}
          </p>
        </div>
      </div>
    </article>
  );
}
