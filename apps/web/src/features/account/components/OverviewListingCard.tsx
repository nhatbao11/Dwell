import { formatListingPrice } from '@/lib/format';
import Image from 'next/image';
import Link from 'next/link';
import { MapPin, ArrowRight } from '@/components/ui/icons';
import type { SavedListingItem } from '@/features/rentals/types';
import { fixedMonthlyCost } from '@/features/rentals/utils/costs';
import { formatMoney } from '@/lib/format';
import { roomDetailsHref } from '@/lib/routes';
import { fullPublicLocationLabel } from '@/lib/location-label';

export function OverviewListingCard({
  item,
  priority = false,
}: {
  item: SavedListingItem;
  priority?: boolean;
}) {
  const { listing, savedAt } = item;
  const href = roomDetailsHref(listing.id);
  return (
    <article className="flex min-w-0 flex-row gap-3 overflow-hidden rounded-xl border border-border bg-white p-2.5 transition-colors hover:border-navy/30 sm:flex-col sm:gap-0 sm:p-0">
      <Link
        href={href}
        aria-label={`Xem phòng: ${listing.title}`}
        className="relative block h-28 w-28 shrink-0 overflow-hidden rounded-lg bg-surface sm:aspect-[4/3] sm:h-auto sm:w-full sm:rounded-none"
      >
        <Image
          unoptimized
          src={listing.image.src}
          alt={listing.image.alt}
          fill
          priority={priority}
          sizes="(max-width: 639px) 112px, (max-width: 1279px) 48vw, 340px"
          className="object-cover"
        />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col sm:p-4">
        <p className="text-[15px] font-semibold tabular-nums text-navy sm:text-price">
          {formatListingPrice(listing)}
          <span className="ml-1 text-xs font-normal text-muted sm:text-label">/tháng</span>
        </p>
        <h3 className="mt-1 line-clamp-2 text-[13.5px] font-medium leading-[18px] sm:mt-2 sm:text-card-title">
          <Link href={href} className="hover:underline hover:underline-offset-4">
            {listing.title}
          </Link>
        </h3>
        <p className="mt-1 flex items-start gap-1 text-xs text-muted sm:mt-2 sm:gap-1.5 sm:text-label">
          <MapPin size={13} className="mt-0.5 shrink-0 sm:mt-1 sm:size-3.5" />
          <span className="min-w-0 leading-5 break-words">
            {fullPublicLocationLabel(listing.property)}
          </span>
        </p>
        <p className="mt-1 text-xs text-muted sm:mt-2 sm:text-label">
          {listing.areaSqm} m²
          <span className="mx-1.5 text-border sm:mx-2" aria-hidden="true">
            |
          </span>
          {listing.typeLabel}
        </p>
        <div className="mt-auto pt-2 sm:pt-4">
          <div className="hidden border-t border-border pt-3 sm:block">
            <p className="text-label text-muted">Chi phí cố định đã biết</p>
            <p className="mt-1 text-body font-semibold tabular-nums text-navy">
              {formatMoney(fixedMonthlyCost(listing))}
              <span className="text-label font-normal text-muted">/tháng</span>
            </p>
            <p className="mt-1 line-clamp-1 text-caption text-muted">{listing.costNote}</p>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-x-2 border-t border-border pt-1.5 sm:mt-3 sm:pt-2">
            <span className="text-[11px] text-muted sm:text-caption">Đã lưu {savedAt}</span>
            <Link href={href} className="text-link text-xs font-medium text-navy sm:text-label">
              Xem chi tiết <ArrowRight size={13} />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
