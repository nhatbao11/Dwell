import Image from 'next/image';
import Link from 'next/link';
import { MapPin, ArrowRight } from '@/components/ui/icons';
import type { SavedListingItem } from '@/features/rentals/types';
import { fixedMonthlyCost } from '@/features/rentals/utils/costs';
import { formatMoney } from '@/lib/format';
import { roomDetailsHref } from '@/lib/routes';
import { publicAreaLabel } from '@/lib/location-label';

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
    <article className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-border bg-white transition-colors hover:border-navy/30">
      <Link
        href={href}
        aria-label={`Xem phòng: ${listing.title}`}
        className="relative block aspect-[4/3] overflow-hidden bg-surface"
      >
        <Image
          src={listing.image.src}
          alt={listing.image.alt}
          fill
          priority={priority}
          sizes="(max-width: 767px) calc(100vw - 32px), (max-width: 1279px) 48vw, 340px"
          className="object-cover"
        />
      </Link>
      <div className="flex flex-1 flex-col p-4">
        <p className="text-price font-semibold tabular-nums text-navy">
          {formatMoney(listing.basePriceMonthly)}
          <span className="ml-1 text-label font-normal text-muted">/tháng</span>
        </p>
        <h3 className="mt-2 text-card-title font-medium">
          <Link href={href} className="hover:underline hover:underline-offset-4">
            {listing.title}
          </Link>
        </h3>
        <p className="mt-2 flex items-start gap-1.5 text-label text-muted">
          <MapPin size={14} className="mt-1 shrink-0" />
          <span>{publicAreaLabel(listing.property)}</span>
        </p>
        <p className="mt-2 text-label text-muted">
          {listing.areaSqm} m²
          <span className="mx-2 text-border" aria-hidden="true">
            |
          </span>
          {listing.typeLabel}
        </p>
        <div className="mt-auto pt-4">
          <div className="border-t border-border pt-3">
            <p className="text-label text-muted">Chi phí cố định đã biết</p>
            <p className="mt-1 text-body font-semibold tabular-nums text-navy">
              {formatMoney(fixedMonthlyCost(listing))}
              <span className="text-label font-normal text-muted">/tháng</span>
            </p>
            <p className="mt-1 text-caption text-muted">{listing.costNote}</p>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-x-2 border-t border-border pt-2">
            <span className="text-caption text-muted">Đã lưu {savedAt}</span>
            <Link href={href} className="text-link text-label font-medium text-navy">
              Xem chi tiết <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
