import Link from 'next/link';
import { ArrowUpRight } from '@/components/ui/icons';
import type { RentalAreaSummary } from '@/features/rentals/types';
import { listingSearchHref } from '@/lib/routes';
import { SectionHeading } from '@/components/ui/SectionHeading';

export function LocationsSection({ areas }: { areas: RentalAreaSummary[] }) {
  return (
    <section id="khu-vuc" className="page-container section-space">
      <SectionHeading
        title="Tìm nhà theo khu vực"
        description="Chọn nơi bạn muốn sống, rồi tìm không gian vừa với ngân sách."
        action={<span className="text-label font-normal text-muted">Số tin đang công khai</span>}
      />
      <div className="mt-8 grid gap-x-12 md:grid-cols-2">
        {areas.map(({ district, province, listingCount }) => (
          <Link
            key={`${province}:${district}`}
            href={listingSearchHref(district)}
            className="group flex items-center justify-between gap-4 border-b border-border py-5 transition-colors hover:border-navy"
          >
            <div className="flex items-center gap-4">
              <span>
                <span className="block text-body font-medium text-navy">{district}</span>
                {district !== province && (
                  <span className="mt-1 block text-label text-muted">{province}</span>
                )}
              </span>
            </div>
            <span className="flex items-center gap-5">
              <span className="text-label text-muted">{listingCount} tin</span>
              <ArrowUpRight
                size={19}
                className="text-navy transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              />
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
