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
  return (
    <article className="group flex h-full min-w-0 flex-col overflow-hidden rounded-xl border border-border bg-white transition-shadow duration-300 hover:border-navy/25 hover:shadow-lg hover:shadow-navy/5">
      <div className="relative aspect-[3/2] overflow-hidden bg-surface md:aspect-[4/3]">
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
            sizes="(max-width: 767px) calc(100vw - 32px), (max-width: 1279px) calc((100vw - 72px) / 2), 370px"
            className="object-cover transition-transform duration-500 motion-safe:group-hover:scale-[1.025]"
          />
        </Link>
        <span className="pointer-events-none absolute bottom-3 left-3 rounded-md border border-white/30 bg-navy/80 px-2 py-1 text-caption font-medium text-white">
          Tin đăng mẫu
        </span>
        <SaveListingButton id={listing.id} title={listing.title} />
      </div>
      <div className="flex flex-1 flex-col p-4 sm:p-[18px]">
        <p className="text-price font-semibold tabular-nums text-navy">
          {formatMoney(listing.basePriceMonthly)}
          <span className="ml-1 text-label font-normal text-muted">/tháng</span>
        </p>
        <h3 className="mt-2.5 text-card-title font-medium">
          <RoomDetailsLink
            listing={listing}
            className="text-left transition-colors hover:text-navy hover:underline hover:underline-offset-4"
          />
        </h3>
        <p className="mt-2 flex items-start gap-1.5 text-label text-muted">
          <MapPin size={15} className="mt-1 shrink-0" />
          <span>
            {listing.property.ward}, {listing.property.district}
          </span>
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-label text-ink/85">
          <span>{listing.areaSqm} m²</span>
          <span aria-hidden="true" className="h-3 border-l border-border" />
          <span>{listing.typeLabel}</span>
          <span aria-hidden="true" className="h-3 border-l border-border" />
          <span className="inline-flex items-center gap-1">
            <Users size={14} className="text-muted" />
            Tối đa {listing.maxTenants} người
          </span>
        </div>
        <div className="mt-2.5 flex flex-wrap gap-x-3 gap-y-2 text-label text-muted">
          {listing.amenities.map((key) => {
            const amenity = getAmenity(key);
            return amenity ? (
              <span key={key} className="inline-flex items-center gap-1.5">
                <amenity.icon size={15} />
                {amenity.shortLabel}
              </span>
            ) : null;
          })}
        </div>
        {showAvailability && (
          <p className="mt-3 flex items-center gap-1.5 text-label text-muted">
            <CalendarDays size={15} className="shrink-0" />
            {listing.availableFrom
              ? `Vào ở từ ${formatDate(listing.availableFrom)}`
              : 'Chưa có ngày vào ở'}
          </p>
        )}
        <div className="mt-auto pt-4">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-t border-border pt-3">
            <span className="text-label text-muted">Chi phí cố định đã biết</span>
            <span className="text-body font-semibold tabular-nums text-navy">
              {formatMoney(fixedMonthlyCost(listing))}
            </span>
          </div>
          <p className="mt-1 text-caption text-muted">
            {listing.costNote}
            {showAvailability ? ` · Cập nhật ${formatDate(listing.updatedAt)}` : ''}
          </p>
        </div>
      </div>
    </article>
  );
}
