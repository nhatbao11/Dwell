import Image from 'next/image';
import { ArrowRight, CalendarDays, FileText } from '@/components/ui/icons';
import type { RentalListing } from '@dwell/types';
import { formatDate, formatMoney } from '@/lib/format';
import { RoomDetailsLink } from '@/features/rentals/components/RoomDetailsLink';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { publicAreaLabel } from '@/lib/location-label';

export function RecentListings({ listings: recent }: { listings: RentalListing[] }) {
  return (
    <section id="moi-dang" className="page-container section-space">
      <SectionHeading
        title="Mới đăng gần đây"
        description="Thời gian cập nhật lấy theo lần sửa tin gần nhất, không phải ngày đẩy tin."
        action={
          <a href="#tin-noi-bat" className="text-link">
            Xem tin mới <ArrowRight size={16} />
          </a>
        }
      />
      <div className="mt-6 divide-y divide-border border-y border-border">
        {recent.map((listing) => (
          <article
            key={listing.id}
            className="grid grid-cols-[80px_minmax(0,1fr)] items-start gap-x-4 gap-y-2 py-5 sm:grid-cols-[96px_minmax(0,1fr)_auto] sm:items-center sm:gap-x-6 xl:grid-cols-[96px_minmax(0,1fr)_auto_auto]"
          >
            <div className="relative row-span-2 aspect-[4/3] overflow-hidden rounded-lg sm:row-span-1">
              <Image
                unoptimized
                src={listing.image.src}
                alt={listing.image.alt}
                fill
                sizes="(max-width: 639px) 80px, 96px"
                className="object-cover"
              />
            </div>
            <div className="min-w-0">
              <h3 className="text-card-title font-medium">
                <RoomDetailsLink
                  listing={listing}
                  className="text-left hover:text-navy hover:underline"
                />
              </h3>
              <p className="mt-1.5 text-label text-muted">
                {publicAreaLabel(listing.property)}
                <span className="mx-2 text-border">|</span>
                {listing.areaSqm} m²
              </p>
            </div>
            <div className="hidden items-center gap-5 text-label text-muted xl:flex">
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays size={15} />
                {listing.availableFrom
                  ? `Vào ở từ ${formatDate(listing.availableFrom)}`
                  : 'Chưa có ngày vào ở'}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <FileText size={15} />
                Tối thiểu {listing.minimumLeaseMonths} tháng
              </span>
            </div>
            <div className="col-start-2 min-w-0 sm:col-start-auto sm:text-right">
              <p className="text-base font-semibold tabular-nums text-navy sm:text-lg">
                {formatMoney(listing.basePriceMonthly)}
                <span className="ml-1 text-caption font-normal text-muted">/tháng</span>
              </p>
              <p className="mt-1 text-caption text-muted">
                Cập nhật {formatDate(listing.updatedAt)}
              </p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
