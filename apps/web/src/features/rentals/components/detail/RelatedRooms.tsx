import Link from 'next/link';
import { ArrowRight } from '@/components/ui/icons';
import type { RentalListing } from '@dwell/types';
import { RoomCard } from '@/features/rentals/components/RoomCard';
import { SectionHeading } from '@/components/ui/SectionHeading';

export function RelatedRooms({ listings }: { listings: RentalListing[] }) {
  return (
    <section className="mt-10 border-t border-border py-10 sm:mt-14 sm:py-12">
      <SectionHeading
        title="Tin đăng tương tự"
        description="Ưu tiên khu vực, loại hình và khoảng giá. Tất cả là tin mẫu, không dựa trên đánh giá hay điểm phù hợp."
        action={
          <Link href="/#tin-noi-bat" className="text-link">
            Xem tất cả <ArrowRight size={16} />
          </Link>
        }
      />
      <div className="mt-6 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        {listings.map((item) => (
          <RoomCard key={item.id} listing={item} />
        ))}
      </div>
    </section>
  );
}
