import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, CalendarDays, FileText } from '@/components/ui/icons';
import type { RentalListing } from '@dwell/types';
import { formatDate, formatMoney } from '@/lib/format';
import { RoomDetailsLink } from '@/features/rentals/components/RoomDetailsLink';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { publicAreaLabel } from '@/lib/location-label';

export function RecentListings({ listings: recent }: { listings: RentalListing[] }) {
  const visible = recent.slice(0, 4);
  if (!visible.length) return null;
  return (
    <section id="moi-dang" className="page-container section-space">
      <SectionHeading
        title="Mới đăng gần đây"
        description="Thời gian cập nhật lấy theo lần sửa tin gần nhất, không phải ngày đẩy tin."
        action={
          <Link href="/search" className="text-link">
            Xem tin mới <ArrowRight size={16} />
          </Link>
        }
      />
      <div className="mt-4 divide-y divide-border border-y border-border sm:mt-6">
        {visible.map((listing) => (
          <article
            key={listing.id}
            className="grid grid-cols-[88px_minmax(0,1fr)] items-start gap-x-3 gap-y-1 py-3 sm:grid-cols-[104px_minmax(0,1fr)_auto] sm:items-center sm:gap-x-5 sm:py-5 xl:grid-cols-[108px_minmax(0,1fr)_auto_auto] xl:gap-x-6"
          >
            <div className="relative row-span-2 aspect-[4/3] overflow-hidden rounded-lg bg-surface sm:row-span-1">
              <Image
                unoptimized
                src={listing.image.src}
                alt={listing.image.alt}
                fill
                sizes="(max-width: 639px) 88px, 108px"
                className="object-cover"
              />
            </div>
            <div className="min-w-0">
              <h3 className="text-card-title font-medium">
                <RoomDetailsLink
                  listing={listing}
                  className="line-clamp-2 text-left hover:text-navy hover:underline"
                />
              </h3>
              <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-label text-muted sm:mt-1.5">
                <span className="truncate">{publicAreaLabel(listing.property)}</span>
                <span className="text-border" aria-hidden="true">
                  |
                </span>
                <span className="shrink-0">{listing.areaSqm} m²</span>
              </p>
              <div className="mt-1.5 hidden flex-wrap items-center gap-x-4 gap-y-1 text-caption text-muted sm:flex xl:hidden">
                <span className="inline-flex items-center gap-1">
                  <CalendarDays size={13} />
                  {listing.availableFrom
                    ? `Vào ở từ ${formatDate(listing.availableFrom)}`
                    : 'Chưa có ngày vào ở'}
                </span>
                <span className="inline-flex items-center gap-1">
                  <FileText size={13} />
                  Tối thiểu {listing.minimumLeaseMonths} tháng
                </span>
              </div>
            </div>
            <div className="hidden items-center gap-5 text-label text-muted xl:flex">
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <CalendarDays size={15} />
                {listing.availableFrom
                  ? `Vào ở từ ${formatDate(listing.availableFrom)}`
                  : 'Chưa có ngày vào ở'}
              </span>
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <FileText size={15} />
                Tối thiểu {listing.minimumLeaseMonths} tháng
              </span>
            </div>
            <div className="col-start-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 min-w-0 sm:col-start-auto sm:block sm:text-right">
              <p className="whitespace-nowrap text-base font-semibold tabular-nums text-navy sm:text-lg">
                {formatMoney(listing.basePriceMonthly)}
                <span className="ml-1 text-caption font-normal text-muted">/tháng</span>
              </p>
              <p className="text-caption text-muted sm:mt-1">
                Cập nhật {formatDate(listing.updatedAt)}
              </p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
