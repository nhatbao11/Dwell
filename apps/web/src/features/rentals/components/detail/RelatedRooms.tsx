import Link from 'next/link';
import { ArrowRight } from '@/components/ui/icons';
import type { RentalListing } from '@dwell/types';
import { RoomCard } from '@/features/rentals/components/RoomCard';
import { listingSearchHref } from '@/lib/routes';
import { SectionHeading } from '@/components/ui/SectionHeading';

export function RelatedRooms({
  listings,
  area,
  isCommercial = false,
}: {
  listings: RentalListing[];
  area: string;
  isCommercial?: boolean;
}) {
  return (
    <section className="mt-7 border-t border-border py-6 sm:mt-12 sm:py-10 lg:mt-14 lg:py-12">
      <SectionHeading
        title={isCommercial ? `Mặt bằng cho thuê khác tại ${area}` : `Tin khác ở ${area}`}
        description={
          isCommercial
            ? 'Các mặt bằng kinh doanh đang hiển thị trong cùng khu vực.'
            : 'Các tin đang hiển thị trong cùng khu vực.'
        }
        action={
          <Link href={listingSearchHref(area)} className="text-link">
            Xem tất cả <ArrowRight size={16} />
          </Link>
        }
      />
      {!listings.length && (
        <p className="mt-4 rounded-xl border border-dashed border-border bg-surface p-4 text-label text-muted sm:mt-6 sm:p-6">
          Chưa có tin khác đang hiển thị trong khu vực này.
        </p>
      )}
      <div className="mt-4 grid auto-cols-[calc((100%_-_0.75rem)/2)] grid-flow-col gap-3 overflow-x-auto pb-2 sm:mt-6 sm:auto-cols-auto sm:grid-flow-row sm:grid-cols-2 sm:gap-5 sm:overflow-visible sm:pb-0 lg:grid-cols-3 lg:gap-6">
        {listings.map((item) => (
          <RoomCard key={item.id} listing={item} />
        ))}
      </div>
    </section>
  );
}
