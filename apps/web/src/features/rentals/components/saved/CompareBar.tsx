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
  if (totalCount === 0) return null;

  return (
    <div
      className={`mt-3 flex items-center justify-between gap-2.5 rounded-[10px] border px-3.5 py-2.5 transition-shadow sm:mt-5 sm:gap-3 sm:px-4 sm:py-3 ${
        selectedCount > 0
          ? 'sticky top-[56px] z-30 border-navy/20 bg-white/98 shadow-[0_6px_20px_rgba(14,33,64,0.08)] backdrop-blur-md sm:static sm:z-auto sm:border-border sm:bg-canvas sm:shadow-none sm:backdrop-blur-none'
          : 'border-border bg-canvas'
      }`}
    >
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-medium text-ink sm:text-sm">
          Đã chọn <span className="font-semibold text-navy tabular-nums">{selectedCount}</span>{' '}
          trong {totalCount} căn
        </p>
        <p className="mt-0.5 truncate text-[11.5px] leading-[16px] text-muted sm:text-caption sm:leading-[18px]">
          {selectedCount === 1
            ? 'Chọn thêm ít nhất 1 căn nữa để so sánh.'
            : `Chọn từ 2 đến ${maxCount} căn để so sánh.`}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
        {selectedCount > 0 && (
          <button
            type="button"
            onClick={onClear}
            className="flex min-h-9 items-center gap-1 rounded-lg px-2 text-xs font-medium text-muted transition-colors hover:bg-surface hover:text-navy sm:min-h-11 sm:gap-1.5 sm:text-sm"
          >
            <X size={13} />
            <span>Bỏ chọn</span>
          </button>
        )}
        <button
          type="button"
          onClick={onCompare}
          disabled={selectedCount < 2}
          className="flex min-h-9 items-center gap-1.5 rounded-[8px] bg-navy px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-45 sm:min-h-11 sm:px-3.5 sm:py-2.5 sm:text-sm"
        >
          <Columns3 size={14} />
          <span>So sánh ({selectedCount})</span>
        </button>
      </div>
    </div>
  );
}
