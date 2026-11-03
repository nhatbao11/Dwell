import { SlidersHorizontal } from '@/components/ui/icons';
import { DialogAction } from '@/components/ui/DialogAction';
import type { RentalSearchQuery } from '../../types';
import { getRentalFilterChips } from '../../utils/search-params';
import { RentalFilterFields } from './RentalFilterFields';

export function RentalFilters({
  query,
  typeCounts,
}: {
  query: RentalSearchQuery;
  typeCounts: Record<string, number>;
}) {
  const count = getRentalFilterChips(query).length;
  return (
    <>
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
          <RentalFilterFields query={query} typeCounts={typeCounts} prefix="mobile" />
        </DialogAction>
      </div>
      <aside
        aria-label="Bộ lọc tìm phòng"
        className="hidden self-start rounded-xl border border-border bg-white p-5 lg:block"
      >
        <RentalFilterFields query={query} typeCounts={typeCounts} prefix="desktop" />
      </aside>
    </>
  );
}
