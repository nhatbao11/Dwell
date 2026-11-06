import Link from 'next/link';
import { ArrowRight, SearchX, X } from '@/components/ui/icons';
import type { RentalListing } from '@dwell/types';
import { RoomCard } from '@/features/rentals/components/RoomCard';
import { SectionHeading } from '@/components/ui/SectionHeading';

interface FeaturedListingsProps {
  listings: RentalListing[];
  total: number;
  totalAvailable: number;
  active: boolean;
  badges: string[];
}

export function FeaturedListings({
  listings,
  total,
  totalAvailable,
  active,
  badges,
}: FeaturedListingsProps) {
  return (
    <section id="tin-noi-bat" className="page-container pt-10 sm:pt-14">
      <SectionHeading
        title={active ? 'Kết quả tìm nhà' : 'Tin đăng nổi bật'}
        description="Mỗi thẻ ghi tiền thuê và phần phí định kỳ đã biết, để bạn so sánh trước khi liên hệ chủ nhà."
        action={
          <Link href="/search" className="text-link">
            Xem tất cả tin đăng <ArrowRight size={16} />
          </Link>
        }
      />
      {active && (
        <div className="mt-6 flex flex-wrap items-center gap-2">
          {badges.map((b) => (
            <span
              key={String(b)}
              className="rounded-full bg-surface px-3 py-2 text-label text-navy"
            >
              {b}
            </span>
          ))}
          <Link href="/#tin-noi-bat" className="text-link px-2 py-2 text-label">
            <X size={13} />
            Xóa bộ lọc
          </Link>
        </div>
      )}
      <p role="status" className={active ? 'mt-4 text-label text-muted' : 'sr-only'}>
        {total} tin đăng{active ? ' phù hợp' : ''}
      </p>
      {listings.length ? (
        <div className="mt-7 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-7">
          {listings.map((listing, i) => (
            <RoomCard key={listing.id} listing={listing} priority={i < 3} showAvailability />
          ))}
        </div>
      ) : (
        <div className="mt-7 rounded-xl border border-dashed border-border bg-surface py-16 text-center">
          <SearchX size={32} className="mx-auto text-navy" />
          <h3 className="mt-4 font-medium text-navy">Chưa tìm thấy không gian phù hợp</h3>
          <p className="mx-auto mt-2 max-w-sm px-4 text-body leading-6 text-muted">
            Thử mở rộng ngân sách hoặc chọn khu vực khác. Hiện có {totalAvailable} tin đang công
            khai.
          </p>
          <Link href="/#tin-noi-bat" className="button-outline mt-6 inline-flex">
            Xem tất cả tin đăng <ArrowRight size={15} />
          </Link>
        </div>
      )}
      {!active && (
        <div className="mt-8 flex justify-center">
          <a href="#moi-dang" className="button-outline">
            Khám phá tin mới đăng <ArrowRight size={15} />
          </a>
        </div>
      )}
    </section>
  );
}

export function FeaturedListingsSkeleton() {
  return (
    <section className="page-container pt-10 sm:pt-14" aria-label="Đang tải tin đăng">
      <SectionHeading title="Tin đăng nổi bật" />
      <div className="mt-7 grid gap-5 sm:grid-cols-2 md:grid-cols-3">
        {[1, 2, 3].map((n) => (
          <div key={n} className="h-[420px] animate-pulse rounded-xl bg-surface" />
        ))}
      </div>
    </section>
  );
}
