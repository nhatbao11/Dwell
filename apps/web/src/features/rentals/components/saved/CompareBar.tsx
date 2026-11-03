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
    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-border bg-canvas px-4 py-3">
      <div className="min-w-0">
        <p className="text-sm font-medium text-ink">
          Đã chọn <span className="tabular-nums font-semibold text-navy">{selectedCount}</span>{' '}
          trong {totalCount} căn
        </p>
        <p className="mt-0.5 text-caption leading-[18px] text-muted">
          Chọn tối đa {maxCount} căn để so sánh.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        {selectedCount > 0 && (
          <button
            type="button"
            onClick={onClear}
            className="flex min-h-11 items-center gap-1.5 text-sm text-muted transition-colors hover:text-navy"
          >
            <X size={13} />
            Bỏ chọn
          </button>
        )}
        <button
          type="button"
          onClick={onCompare}
          disabled={selectedCount < 2}
          className="flex items-center gap-1.5 rounded-[8px] bg-navy px-3.5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Columns3 size={14} />
          So sánh ({selectedCount})
        </button>
      </div>
    </div>
  );
}
