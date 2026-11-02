import { Columns3, X } from 'lucide-react';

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
    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-[#E5E7EB] bg-[#F7F8FA] px-4 py-3">
      <div className="min-w-0">
        <p className="text-sm font-medium text-[#202938]">
          Đã chọn <span className="tabular-nums font-semibold text-[#193158]">{selectedCount}</span>{' '}
          trong {totalCount} căn
        </p>
        <p className="mt-0.5 text-caption leading-[18px] text-[#667085]">
          Chọn tối đa {maxCount} căn để so sánh.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        {selectedCount > 0 && (
          <button
            type="button"
            onClick={onClear}
            className="flex min-h-11 items-center gap-1.5 text-sm text-[#667085] transition-colors hover:text-[#193158]"
          >
            <X size={13} />
            Bỏ chọn
          </button>
        )}
        <button
          type="button"
          onClick={onCompare}
          disabled={selectedCount < 2}
          className="flex items-center gap-1.5 rounded-[8px] bg-[#193158] px-3.5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#24426E] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Columns3 size={14} />
          So sánh ({selectedCount})
        </button>
      </div>
    </div>
  );
}
