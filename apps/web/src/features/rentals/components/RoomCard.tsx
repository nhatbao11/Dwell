import { formatListingPrice } from '@/lib/format';
import { roomDetailsHref } from '@/lib/routes';
import Link from 'next/link';
import { CalendarDays, MapPin, Users } from '@/components/ui/icons';
import type { RentalListing } from '@dwell/types';
import { formatDate, formatMoney } from '@/lib/format';
import { fixedMonthlyCost } from '@/features/rentals/utils/costs';
import { SaveListingButton } from '@/features/rentals/components/SaveListingButton';
import { getAmenity } from '@/features/rentals/config/amenities';
import { fullPublicLocationLabel } from '@/lib/location-label';
import { RentalImage } from '@/features/rentals/components/RentalImage';

const AMENITY_DISPLAY_PRIORITY = [
  ['storefront', 'Mặt tiền kinh doanh', 'Mặt tiền'],
  ['private_entrance', 'Lối đi riêng biệt', 'Lối đi riêng'],
  ['three_phase_power', 'Nguồn điện 3 pha', 'Điện 3 pha'],
  ['private_restroom', 'Nhà vệ sinh riêng', 'WC riêng'],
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
      className={`@container group relative isolate flex h-full min-w-0 flex-col overflow-hidden ${
        searchCard
          ? 'rounded-2xl bg-transparent transition-colors sm:rounded-xl sm:border sm:border-border sm:bg-white sm:hover:border-[#c6cdd9]'
          : 'rounded-xl border border-border bg-white transition-shadow duration-300 hover:border-navy/25 hover:shadow-lg hover:shadow-navy/5'
      }`}
    >
      <div
        className={`relative shrink-0 overflow-hidden bg-surface ${
          searchCard
            ? 'aspect-square w-full rounded-2xl sm:aspect-[4/3] sm:rounded-none'
            : 'aspect-[16/10] max-h-52 sm:aspect-[4/3]'
        }`}
      >
        <RentalImage
          src={listing.image.src}
          alt={listing.image.alt}
          fill
          priority={priority}
          sizes={
            searchCard
              ? '(max-width: 639px) 50vw, (max-width: 1023px) 50vw, 33vw'
              : '(max-width: 639px) calc(100vw - 24px), (max-width: 1023px) 50vw, 33vw'
          }
          className="object-cover transition-transform duration-500 motion-safe:group-hover:scale-[1.025]"
        />
        <span className="absolute top-2.5 left-2.5 z-10 rounded-md bg-navy/85 px-2 py-0.5 text-[10.5px] font-medium text-white backdrop-blur-xs sm:top-3 sm:left-3 sm:text-xs">
          {listing.typeLabel} · {listing.areaSqm} m²
        </span>
        <SaveListingButton id={listing.id} title={listing.title} listing={listing} />
      </div>
      <div
        className={`flex min-w-0 flex-1 flex-col ${searchCard ? 'px-0.5 pt-2 pb-1 sm:p-4' : 'p-3 sm:p-4'}`}
      >
        <div className="flex items-center justify-between gap-1.5">
          <p
            className={`flex items-baseline gap-1 whitespace-nowrap font-bold tabular-nums text-navy sm:font-semibold ${
              searchCard
                ? 'text-[15px] leading-tight sm:text-[18.5px] sm:leading-none'
                : 'text-[15.5px] leading-tight sm:text-[17.5px]'
            }`}
          >
            {formatListingPrice(listing)}
            <span
              className={`${searchCard ? 'text-[11px] sm:text-[12.5px]' : 'text-[11px]'} font-normal text-muted`}
            >
              /tháng
            </span>
          </p>
          {/^LST\d+$/i.test(listing.id) && (
            <span
              className="shrink-0 rounded bg-surface px-1.5 py-0.5 font-mono text-[10.5px] font-semibold text-navy sm:text-[11px]"
              title={`Mã bài viết: ${listing.id.toUpperCase()}`}
            >
              {listing.id.toUpperCase()}
            </span>
          )}
        </div>
        <h3
          className={`min-w-0 font-medium ${
            searchCard
              ? 'sr-only sm:not-sr-only sm:mt-2 sm:min-h-11 sm:line-clamp-2 sm:text-[15px] sm:leading-[22px]'
              : 'mt-1.5 text-[13.5px] leading-5 sm:text-sm'
          }`}
          style={{ textWrap: 'wrap' }}
          title={listing.title}
        >
          <span
            className={`block text-left transition-colors group-hover:text-navy group-hover:underline group-hover:underline-offset-4 ${searchCard ? 'line-clamp-2' : 'truncate'}`}
          >
            {listing.title}
          </span>
        </h3>
        <p
          className={`mt-1 flex items-start text-muted ${searchCard ? 'gap-1 text-[12.5px] sm:mt-1.5 sm:gap-1.5 sm:text-[13px]' : 'gap-1 text-xs leading-5'}`}
        >
          <MapPin
            size={12}
            className={`mt-1 shrink-0 ${searchCard ? 'hidden sm:inline-block' : ''}`}
          />
          <span
            className={`min-w-0 leading-5 ${searchCard ? 'truncate sm:whitespace-normal sm:break-words' : 'break-words'}`}
            title={fullPublicLocationLabel(listing.property)}
          >
            {fullPublicLocationLabel(listing.property)}
          </span>
        </p>
        <div
          className={`flex-wrap items-center gap-y-0.5 text-ink/85 ${
            searchCard
              ? 'mt-1 hidden gap-x-2 text-[12px] sm:mt-2.5 sm:flex sm:gap-x-2.5 sm:text-[13px]'
              : 'mt-1.5 flex gap-x-2 text-xs leading-5'
          }`}
        >
          <span>{listing.areaSqm} m²</span>
          <span aria-hidden="true" className="h-3 border-l border-border" />
          <span className="min-w-0 truncate" title={listing.typeLabel}>
            {listing.typeLabel}
          </span>
          {listing.maxTenants != null && (
            <>
              <span aria-hidden="true" className="hidden h-3 border-l border-border sm:inline" />
              <span className="hidden shrink-0 items-center gap-1 sm:inline-flex">
                {!searchCard && <Users size={12} className="text-muted" />}
                Tối đa {listing.maxTenants} người
              </span>
            </>
          )}
        </div>
        <div
          className={`flex min-h-5 items-center overflow-hidden text-muted ${
            searchCard
              ? 'mt-1.5 hidden gap-2.5 text-[12.5px] sm:mt-2.5 sm:flex sm:gap-3 sm:text-[13px]'
              : 'mt-1.5 gap-2 text-xs leading-5'
          }`}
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
            className={`hidden items-center text-muted sm:flex ${searchCard ? 'mt-2 gap-1.5 text-[12.5px]' : 'mt-1.5 gap-1 text-xs leading-5'}`}
          >
            <CalendarDays size={searchCard ? 13 : 12} className="shrink-0" />
            {listing.availableFrom
              ? `Vào ở từ ${formatDate(listing.availableFrom)}`
              : 'Chưa có ngày vào ở'}
          </p>
        )}
        <div className={searchCard ? 'mt-auto hidden pt-3 sm:block' : 'mt-auto pt-2 sm:pt-3'}>
          <div
            className={`flex items-baseline justify-between gap-1.5 whitespace-nowrap border-t border-border ${searchCard ? 'pt-1.5 sm:pt-2.5' : 'pt-2'}`}
          >
            <span
              className={`${searchCard ? 'text-[11px] sm:text-[12.5px]' : 'text-[11px] leading-5'} text-muted`}
            >
              Chi phí cố định đã biết
            </span>
            <span
              className={`${searchCard ? 'text-[12px] sm:text-[13.5px]' : 'text-xs'} shrink-0 font-semibold tabular-nums text-navy`}
            >
              {formatMoney(fixedMonthlyCost(listing))}
            </span>
          </div>
          <p
            className={`${searchCard ? 'mt-0.5 hidden text-xs sm:block' : 'mt-0.5 text-[11px] leading-5'} truncate text-muted`}
            title={`${listing.costNote}${showAvailability ? `. Cập nhật ${formatDate(listing.updatedAt)}` : ''}`}
          >
            {listing.costNote}
            {showAvailability && <> · Cập nhật {formatDate(listing.updatedAt)}</>}
          </p>
        </div>
      </div>
      <Link
        href={roomDetailsHref(listing.id)}
        aria-label={`Xem phòng: ${listing.title}`}
        className="absolute inset-0 z-10 rounded-xl focus-visible:ring-2 focus-visible:ring-navy focus-visible:ring-inset focus-visible:outline-none"
      />
    </article>
  );
}
