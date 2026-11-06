import Link from 'next/link';
import { ArrowRight } from '@/components/ui/icons';
import type { RentalListing } from '@dwell/types';
import { RoomCard } from '@/features/rentals/components/RoomCard';
import { listingSearchHref } from '@/lib/routes';
import { SectionHeading } from '@/components/ui/SectionHeading';

export function RelatedRooms({
  listings,
  district,
}: {
  listings: RentalListing[];
  district: string;
}) {
  return (
    <section className="mt-10 border-t border-border py-10 sm:mt-14 sm:py-12">
      <SectionHeading
        title={`Tin khác ở ${district}`}
        description="Các tin đang hiển thị trong cùng khu vực."
        action={
          <Link href={listingSearchHref(district)} className="text-link">
            Xem tất cả <ArrowRight size={16} />
          </Link>
        }
      />
      {!listings.length && (
        <p className="mt-6 rounded-xl border border-dashed border-border bg-surface p-6 text-label text-muted">
          Chưa có tin khác đang hiển thị trong khu vực này.
        </p>
      )}
      <div className="mt-6 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        {listings.map((item) => (
          <RoomCard key={item.id} listing={item} />
        ))}
      </div>
    </section>
  );
}
