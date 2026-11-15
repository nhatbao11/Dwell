import Link from 'next/link';
import { ArrowUpRight, MapPin } from '@/components/ui/icons';
import { DEFAULT_RENTAL_AREAS, normalizeRegion } from '@/features/rentals/config/search-options';
import type { RentalAreaSummary } from '@/features/rentals/types';
import { listingSearchHref } from '@/lib/routes';
import { SectionHeading } from '@/components/ui/SectionHeading';

const DEFAULT_LOCATIONS_LIMIT = 6;

function formatProvinceShort(province: string) {
  return province.replace(/^Thành phố\s+/i, 'TP. ').replace(/^Tỉnh\s+/i, '');
}

function areaMergeKey(district: string, province: string) {
  const trimmed = district.trim();
  const isNumberedDistrict = /^quận\s+\d+$/i.test(trimmed);
  const districtKey = isNumberedDistrict
    ? trimmed.toLowerCase().replace(/\s+/g, ' ')
    : `${/^(phường|xã|thị trấn)\b/i.test(trimmed) ? 'ward:' : 'area:'}${normalizeRegion(trimmed.replace(/^(quận|huyện)\s+/i, ''))}`;
  return `${normalizeRegion(province)}::${districtKey}`;
}

function selectTopAreas(
  areas: RentalAreaSummary[],
  limit = DEFAULT_LOCATIONS_LIMIT,
): RentalAreaSummary[] {
  const merged = new Map<string, RentalAreaSummary>();

  for (const item of areas) {
    if (!item?.district || !item?.province) continue;
    const key = areaMergeKey(item.district, item.province);
    const existing = merged.get(key);
    if (existing) {
      existing.listingCount += item.listingCount || 0;
    } else {
      merged.set(key, {
        district: item.district.trim(),
        province: item.province.trim(),
        listingCount: item.listingCount || 0,
      });
    }
  }

  const sorted = [...merged.values()].sort(
    (a, b) => b.listingCount - a.listingCount || a.district.localeCompare(b.district, 'vi'),
  );

  if (sorted.length < limit) {
    for (const fallback of DEFAULT_RENTAL_AREAS) {
      if (sorted.length >= limit) break;
      const key = areaMergeKey(fallback.district, fallback.province);
      if (!merged.has(key)) {
        const entry: RentalAreaSummary = {
          district: fallback.district,
          province: fallback.province,
          listingCount: 0,
        };
        merged.set(key, entry);
        sorted.push(entry);
      }
    }
  }

  return sorted.slice(0, limit);
}

export function LocationsSection({ areas }: { areas: RentalAreaSummary[] }) {
  const visibleAreas = selectTopAreas(areas, DEFAULT_LOCATIONS_LIMIT);
  if (!visibleAreas.length) return null;
  return (
    <section id="khu-vuc" className="page-container section-space">
      <SectionHeading
        title="Tìm nhà theo khu vực"
        description="Chọn nơi bạn muốn sống, rồi tìm không gian vừa với ngân sách."
      />
      <div className="mt-4 grid grid-cols-2 gap-2.5 sm:mt-7 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
        {visibleAreas.map(({ district, province, listingCount }) => {
          const shortProvince = formatProvinceShort(province);
          return (
            <Link
              key={`${province}:${district}`}
              href={listingSearchHref(district, undefined, undefined, province)}
              className="group flex min-w-0 items-center justify-between gap-2 rounded-xl border border-border bg-white p-3 shadow-2xs transition-all hover:border-navy/35 hover:shadow-sm sm:rounded-2xl sm:p-4"
            >
              <div className="min-w-0">
                <span className="block truncate text-[13.5px] font-semibold text-navy sm:text-[15.5px]">
                  {district}
                </span>
                {district !== province && (
                  <span className="mt-0.5 flex items-center gap-1 truncate text-[11.5px] text-muted sm:mt-1 sm:text-xs">
                    <MapPin size={11} className=" hidden shrink-0 sm:inline-block" />
                    <span className="truncate">{shortProvince}</span>
                  </span>
                )}
              </div>
              <span className="flex shrink-0 items-center gap-1.5 whitespace-nowrap sm:gap-2.5">
                <span className="rounded-full bg-surface px-2 py-0.5 text-[11px] font-semibold tabular-nums text-navy sm:px-2.5 sm:py-1 sm:text-xs">
                  {listingCount} tin
                </span>
                <ArrowUpRight
                  size={15}
                  className="hidden text-navy transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 sm:inline-block sm:size-[18px]"
                />
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
