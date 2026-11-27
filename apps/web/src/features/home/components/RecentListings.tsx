import { formatListingPrice } from '@/lib/format';
import Link from 'next/link';
import { ArrowRight, CalendarDays, MapPin } from '@/components/ui/icons';
import type { RentalListing } from '@dwell/types';
import { formatDate } from '@/lib/format';
import { roomDetailsHref } from '@/lib/routes';
import { RentalImage } from '@/features/rentals/components/RentalImage';
import { SaveListingButton } from '@/features/rentals/components/SaveListingButton';
import { fullPublicLocationLabel } from '@/lib/location-label';

export function RecentListings({ listings: recent }: { listings: RentalListing[] }) {
  const visible = recent.slice(0, 4);
  if (!visible.length) return null;
  return (
    <section id="moi-dang" className="page-container section-space">
      <div className="flex items-center justify-between gap-3 md:items-end md:gap-8">
        <div className="min-w-0">
          <h2 className="section-title">Mới đăng gần đây</h2>
          <p className="mt-1 hidden max-w-[560px] text-[13px] leading-relaxed text-muted sm:mt-2 sm:block sm:text-body">
            Thời gian cập nhật lấy theo lần sửa tin gần nhất, không phải ngày đẩy tin.
          </p>
        </div>
        <div className="shrink-0 text-label font-medium text-navy">
          <Link href="/search" className="text-link">
            <span>Xem tin mới</span>
            <ArrowRight size={15} />
          </Link>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-x-3 gap-y-4 sm:mt-7 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4 lg:gap-6">
        {visible.map((listing) => (
          <article
            key={listing.id}
            className="group relative isolate flex h-full min-w-0 flex-col overflow-hidden rounded-2xl bg-transparent transition-all duration-200 sm:rounded-2xl sm:border sm:border-border sm:bg-white sm:shadow-2xs sm:hover:-translate-y-0.5 sm:hover:border-navy/30 sm:hover:shadow-md sm:hover:shadow-navy/5"
          >
            <div className="relative aspect-square w-full shrink-0 overflow-hidden rounded-2xl bg-surface sm:aspect-[4/3] sm:rounded-none">
              <RentalImage
                src={listing.image.src}
                alt={listing.image.alt}
                fill
                sizes="(max-width: 639px) 50vw, (max-width: 1023px) 50vw, 25vw"
                className="object-cover transition-transform duration-500 motion-safe:group-hover:scale-[1.025]"
              />
              <span className="absolute top-2.5 left-2.5 z-10 rounded-md bg-navy/85 px-2 py-0.5 text-[10.5px] font-medium text-white backdrop-blur-xs sm:top-3 sm:left-3 sm:text-xs">
                {listing.typeLabel} · {listing.areaSqm} m²
              </span>
              <SaveListingButton id={listing.id} title={listing.title} listing={listing} />
            </div>

            <div className="flex min-w-0 flex-1 flex-col px-0.5 pt-2 pb-1 sm:p-4">
              <p className="flex items-baseline gap-1 whitespace-nowrap text-[15px] leading-tight font-bold tabular-nums text-navy sm:text-[17px] sm:font-semibold">
                {formatListingPrice(listing)}
                <span className="text-[11px] font-normal text-muted sm:text-xs">/tháng</span>
              </p>

              <h3
                className="mt-1 hidden min-w-0 font-medium text-wrap text-ink sm:mt-2 sm:line-clamp-2 sm:block sm:min-h-10 sm:text-[14.5px] sm:leading-5"
                title={listing.title}
              >
                <span className="transition-colors group-hover:text-navy group-hover:underline group-hover:underline-offset-4">
                  {listing.title}
                </span>
              </h3>

              <p
                className="mt-1 flex items-start gap-1 text-[12.5px] leading-5 text-muted sm:mt-1.5 sm:text-[13px]"
                title={fullPublicLocationLabel(listing.property)}
              >
                <MapPin size={12} className="mt-1 shrink-0" />
                <span className="min-w-0 truncate sm:text-wrap sm:break-words">
                  {fullPublicLocationLabel(listing.property)}
                </span>
              </p>

              <div className="mt-auto hidden items-center justify-between gap-2 border-t border-border/80 pt-2.5 text-[11.5px] text-muted sm:mt-3 sm:flex">
                <span className="inline-flex items-center gap-1 truncate">
                  <CalendarDays size={12} className="shrink-0" />
                  <span>Cập nhật {formatDate(listing.updatedAt)}</span>
                </span>
                <span className="shrink-0 font-medium text-navy">
                  {listing.minimumLeaseMonths == null
                    ? 'Thời hạn thỏa thuận'
                    : `${listing.minimumLeaseMonths} tháng+`}
                </span>
              </div>
            </div>

            <Link
              href={roomDetailsHref(listing.id)}
              aria-label={`Xem phòng: ${listing.title}`}
              className="absolute inset-0 z-10 rounded-2xl focus-visible:ring-2 focus-visible:ring-navy focus-visible:ring-inset focus-visible:outline-none"
            />
          </article>
        ))}
      </div>
    </section>
  );
}
