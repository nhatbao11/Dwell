import { Columns3, X } from '@/components/ui/icons';

interface CompareBarProps {
  selectedCount: number;
  totalCount: number;
  maxCount?: number;
  onClear: () => void;
  onCompare: () => void;
}

export function CompareBar({
  selectedCount,
  totalCount,
  maxCount = 3,
  onClear,
  onCompare,
}: CompareBarProps) {
  return (
    <div
      className={`mt-3 flex-wrap items-center justify-between gap-2.5 rounded-[10px] border px-3 py-2 sm:mt-5 sm:flex sm:gap-3 sm:px-4 sm:py-3 ${
        selectedCount > 0
          ? 'sticky top-[52px] z-20 flex border-navy/25 bg-white/98 shadow-md backdrop-blur-xs sm:static sm:z-auto sm:border-border sm:bg-canvas sm:shadow-none sm:backdrop-blur-none'
          : 'hidden border-border bg-canvas'
      }`}
    >
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-medium text-ink sm:text-sm">
          Đã chọn <span className="tabular-nums font-semibold text-navy">{selectedCount}</span>{' '}
          trong {totalCount} căn
        </p>
        <p className="mt-0.5 hidden text-[11.5px] leading-[16px] text-muted sm:block sm:text-caption sm:leading-[18px]">
          Chọn tối đa {maxCount} căn để so sánh.
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        {selectedCount > 0 && (
          <button
            type="button"
            onClick={onClear}
            className="flex min-h-9 items-center gap-1 rounded-lg px-2 text-xs font-medium text-muted transition-colors hover:bg-surface hover:text-navy sm:min-h-11 sm:gap-1.5 sm:text-sm"
          >
            <X size={13} />
            Bỏ chọn
          </button>
        )}
        <button
          type="button"
          onClick={onCompare}
          disabled={selectedCount < 2}
          className="flex min-h-9 items-center gap-1.5 rounded-[8px] bg-navy px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-11 sm:px-3.5 sm:py-2.5 sm:text-sm"
        >
          <Columns3 size={14} />
          So sánh ({selectedCount})
        </button>
      </div>
    </div>
  );
}
