import Link from 'next/link';
import { ArrowUpRight } from '@/components/ui/icons';
import type { RentalAreaSummary } from '@/features/rentals/types';
import { listingSearchHref } from '@/lib/routes';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { rentalProvinceHref } from '@/features/rentals/utils/area-seo';

export function LocationsSection({ areas }: { areas: RentalAreaSummary[] }) {
  const visibleAreas = areas.slice(0, 6);
  if (!visibleAreas.length) return null;
  return (
    <section id="khu-vuc" className="page-container section-space">
      <SectionHeading
        title="Tìm nhà theo khu vực"
        description="Chọn nơi bạn muốn sống, rồi tìm không gian vừa với ngân sách."
        action={<span className="text-label font-normal text-muted">Số tin đang công khai</span>}
      />
      <div className="mt-4 grid gap-x-8 sm:mt-8 md:grid-cols-2 lg:gap-x-12">
        {visibleAreas.map(({ district, province, listingCount }) => (
          <Link
            key={`${province}:${district}`}
            href={listingSearchHref(district, undefined, undefined, province)}
            className="group flex min-w-0 items-center justify-between gap-3 border-b border-border py-3 transition-colors hover:border-navy sm:gap-4 sm:py-5"
          >
            <div className="min-w-0">
              <span className="block truncate text-[14px] font-medium text-navy sm:text-body">
                {district}
              </span>
              {district !== province && (
                <span className="mt-0.5 block truncate text-label text-muted sm:mt-1">
                  {province}
                </span>
              )}
            </div>
            <span className="flex shrink-0 items-center gap-2.5 whitespace-nowrap sm:gap-5">
              <span className="text-label tabular-nums text-muted">{listingCount} tin</span>
              <ArrowUpRight
                size={17}
                className="text-navy transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 sm:size-[19px]"
              />
            </span>
          </Link>
        ))}
      </div>
      <nav
        aria-label="Tìm phòng theo tỉnh thành"
        className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm"
      >
        {[
          ...new Set(areas.filter((area) => area.listingCount > 0).map((area) => area.province)),
        ].map((province) => {
          const href = rentalProvinceHref(province);
          return href ? (
            <Link key={province} href={href} className="text-link">
              Xem tin tại {province}
            </Link>
          ) : null;
        })}
      </nav>
    </section>
  );
}
