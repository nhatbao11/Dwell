import { roomDetailsHref } from '@/lib/routes';
import Image from 'next/image';
import Link from 'next/link';
import { CalendarDays, MapPin, Users } from '@/components/ui/icons';
import type { RentalListing } from '@dwell/types';
import { formatDate, formatMoney } from '@/lib/format';
import { fixedMonthlyCost } from '@/features/rentals/utils/costs';
import { SaveListingButton } from '@/features/rentals/components/SaveListingButton';
import { RoomDetailsLink } from '@/features/rentals/components/RoomDetailsLink';
import { getAmenity } from '@/features/rentals/config/amenities';

export function RoomCard({
  listing,
  priority = false,
  showAvailability = false,
}: {
  listing: RentalListing;
  priority?: boolean;
  showAvailability?: boolean;
}) {
  const amenities = listing.amenities.flatMap((key) => {
    const amenity = getAmenity(key);
    return amenity ? [{ key, ...amenity }] : [];
  });
  const visibleAmenities = amenities.slice(0, 3);
  const remainingAmenities = amenities.slice(3);

  return (
    <article className="@container group flex h-full min-w-0 flex-col overflow-hidden rounded-xl border border-border bg-white transition-shadow duration-300 hover:border-navy/25 hover:shadow-lg hover:shadow-navy/5">
      <div className="relative aspect-[4/3] max-h-60 shrink-0 overflow-hidden bg-surface">
        <Link
          href={roomDetailsHref(listing.id)}
          aria-label={`Xem phòng: ${listing.title}`}
          className="absolute inset-0"
        >
          <Image
            unoptimized
            src={listing.image.src}
            alt={listing.image.alt}
            fill
            priority={priority}
            sizes="(max-width: 639px) calc(100vw - 32px), (max-width: 767px) 50vw, (max-width: 1023px) 33vw, (max-width: 1279px) 50vw, 33vw"
            className="object-cover transition-transform duration-500 motion-safe:group-hover:scale-[1.025]"
          />
        </Link>
        <span className="pointer-events-none absolute bottom-2 left-2 rounded border border-white/30 bg-navy/80 px-1.5 py-0.5 text-[0.625rem] font-medium text-white">
          Người đăng cung cấp
        </span>
        <SaveListingButton id={listing.id} title={listing.title} listing={listing} />
      </div>
      <div className="flex flex-1 flex-col p-3 sm:p-3.5">
        <p className="flex items-baseline gap-1 whitespace-nowrap text-[clamp(0.875rem,5.5cqw,1.25rem)] leading-tight font-semibold tabular-nums text-navy">
          {formatMoney(listing.basePriceMonthly)}
          <span className="text-[0.6875rem] font-normal text-muted">/tháng</span>
        </p>
        <h3 className="mt-1.5 min-w-0 text-sm leading-5 font-medium" title={listing.title}>
          <RoomDetailsLink
            listing={listing}
            className="block truncate text-left transition-colors hover:text-navy hover:underline hover:underline-offset-4"
          />
        </h3>
        <p className="mt-1.5 flex items-center gap-1 text-xs leading-5 text-muted">
          <MapPin size={12} className="shrink-0" />
          <span
            className="truncate"
            title={`${listing.property.ward}, ${listing.property.district}`}
          >
            {listing.property.ward}, {listing.property.district}
          </span>
        </p>
        <div className="mt-1.5 flex items-center gap-1.5 whitespace-nowrap text-[0.6875rem] leading-5 text-ink/85">
          <span>{listing.areaSqm} m²</span>
          <span aria-hidden="true" className="h-3 border-l border-border" />
          <span className="min-w-0 truncate" title={listing.typeLabel}>
            {listing.typeLabel}
          </span>
          <span aria-hidden="true" className="h-3 border-l border-border" />
          <span className="inline-flex shrink-0 items-center gap-1">
            <Users size={12} className="text-muted" />
            Tối đa {listing.maxTenants} người
          </span>
        </div>
        <div className="mt-1.5 flex min-h-5 items-center gap-2 text-[0.6875rem] leading-5 text-muted">
          {visibleAmenities.map((amenity) => (
            <span
              key={amenity.key}
              title={amenity.label}
              className="inline-flex min-w-0 items-center gap-1"
            >
              <amenity.icon size={12} className="shrink-0" />
              <span className="truncate">{amenity.shortLabel}</span>
            </span>
          ))}
          {remainingAmenities.length > 0 && (
            <span
              className="shrink-0 font-medium"
              title={remainingAmenities.map((amenity) => amenity.label).join(', ')}
              aria-label={`Thêm ${remainingAmenities.length} tiện ích: ${remainingAmenities.map((amenity) => amenity.label).join(', ')}`}
            >
              +{remainingAmenities.length}
            </span>
          )}
        </div>
        {showAvailability && (
          <p className="mt-1.5 flex items-center gap-1 text-xs leading-5 text-muted">
            <CalendarDays size={12} className="shrink-0" />
            {listing.availableFrom
              ? `Vào ở từ ${formatDate(listing.availableFrom)}`
              : 'Chưa có ngày vào ở'}
          </p>
        )}
        <div className="mt-auto pt-3">
          <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1 border-t border-border pt-2">
            <span className="text-[0.6875rem] leading-5 text-muted">Chi phí cố định đã biết</span>
            <span className="text-xs font-semibold tabular-nums text-navy">
              {formatMoney(fixedMonthlyCost(listing))}
            </span>
          </div>
          <p
            className="mt-0.5 truncate text-[0.6875rem] leading-5 text-muted"
            title={listing.costNote}
          >
            {listing.costNote}
          </p>
          {showAvailability && (
            <p className="text-[0.6875rem] leading-5 text-muted">
              Cập nhật {formatDate(listing.updatedAt)}
            </p>
          )}
        </div>
      </div>
    </article>
  );
}
