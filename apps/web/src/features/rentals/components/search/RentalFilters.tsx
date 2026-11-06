import { SlidersHorizontal } from '@/components/ui/icons';
import { DialogAction } from '@/components/ui/DialogAction';
import type { RentalSearchQuery } from '../../types';
import type { WardOption } from '../../data/administrative-units';
import { getRentalFilterChips } from '../../utils/search-params';
import { RentalFilterFields } from './RentalFilterFields';

export function RentalFilters({
  query,
  typeCounts,
  areas = [],
  initialWards = [],
  mode = 'all',
}: {
  query: RentalSearchQuery;
  typeCounts: Record<string, number>;
  areas?: { district: string; province: string }[];
  initialWards?: WardOption[];
  mode?: 'all' | 'mobile' | 'desktop';
}) {
  const count = getRentalFilterChips(query).length;
  return (
    <>
      {mode !== 'desktop' && (
        <div className="lg:hidden">
          <DialogAction
            title="Lọc phòng phù hợp"
            className="button-outline w-full bg-white"
            label={
              <>
                <SlidersHorizontal size={18} />
                Bộ lọc nâng cao
                {count > 0 && <span className="rounded bg-navy px-2 text-white">{count}</span>}
              </>
            }
          >
            <RentalFilterFields
              query={query}
              typeCounts={typeCounts}
              areas={areas}
              initialWards={initialWards}
              prefix="mobile"
            />
          </DialogAction>
        </div>
      )}
      {mode !== 'mobile' && (
        <aside
          aria-label="Bộ lọc tìm phòng"
          className="search-filter hidden self-start rounded-xl border border-border bg-white px-6 pt-4 pb-5 lg:block"
        >
          <RentalFilterFields
            query={query}
            typeCounts={typeCounts}
            areas={areas}
            initialWards={initialWards}
            prefix="desktop"
          />
        </aside>
      )}
    </>
  );
}
