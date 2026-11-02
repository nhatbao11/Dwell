import Link from 'next/link';
import { Clock, Search, Trash2 } from 'lucide-react';
import type { SavedSearchItem } from '../../types';

interface SavedSearchRowProps {
  item: SavedSearchItem;
  isLast?: boolean;
  onDelete: () => void;
  onToggleNotification: () => void;
}

export function SavedSearchRow({
  item,
  isLast = false,
  onDelete,
  onToggleNotification,
}: SavedSearchRowProps) {
  const { title, savedAt, filters, searchHref, notificationsEnabled } = item;

  return (
    <div
      className={`flex flex-col items-start gap-4 py-5 sm:flex-row sm:items-start sm:gap-6 ${
        isLast ? 'border-y border-[#E5E7EB]' : 'border-t border-[#E5E7EB]'
      }`}
    >
      <div className="min-w-0 flex-1">
        {/* Search title and save date row */}
        <div className="flex flex-wrap items-center gap-2.5">
          <h3 className="text-[15.5px] font-medium text-[#202938]">{title}</h3>
          <span className="flex items-center gap-1.5 rounded-[6px] border border-[#E5E7EB] px-1.5 py-0.5 text-[11px] text-[#667085]">
            <Clock size={11} />
            Lưu {savedAt}
          </span>
        </div>

        {/* Search filters list */}
        <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-[13px] text-[#475467]">
          {filters.map((filter, index) => (
            <span key={filter} className="inline-flex items-center gap-2.5">
              <span>{filter}</span>
              {index < filters.length - 1 && <span className="h-3 w-px bg-[#E5E7EB]" />}
            </span>
          ))}
        </div>

        {/* Search action buttons row */}
        <div className="mt-3 flex items-center gap-4">
          <Link
            href={searchHref}
            className="flex items-center gap-1.5 rounded-[8px] border border-[#D4DAE3] bg-white px-3 py-2 text-[12.5px] font-medium text-[#193158] transition-colors hover:border-[#193158]"
          >
            <Search size={13} />
            Chạy lại tìm kiếm
          </Link>
          <button
            type="button"
            onClick={onDelete}
            className="flex items-center gap-1.5 text-[12.5px] text-[#667085] transition-colors hover:text-[#B42318]"
          >
            <Trash2 size={13} />
            Xoá
          </button>
        </div>
      </div>

      {/* Notification control wrapper */}
      <div className="flex w-full shrink-0 flex-col items-start gap-2 pt-1 sm:w-[210px] sm:items-end">
        <div className="flex items-center gap-2.5">
          <span className="text-[12.5px] text-[#475467]">Thông báo tin mới</span>
          <button
            type="button"
            role="switch"
            aria-checked={notificationsEnabled}
            aria-label={`Thông báo khi có tin mới cho tìm kiếm ${title}`}
            onClick={onToggleNotification}
            className={`relative h-[22px] w-[38px] rounded-full transition-colors ${
              notificationsEnabled ? 'bg-[#193158]' : 'bg-[#E5E7EB]'
            }`}
          >
            <span
              className={`absolute top-[3px] h-4 w-4 rounded-full transition-transform ${
                notificationsEnabled
                  ? 'right-[3px] bg-[#FDCB27]'
                  : 'left-[3px] border border-[#D4DAE3] bg-white'
              }`}
            />
          </button>
        </div>
        <p className="text-left text-[11.5px] leading-[17px] text-[#98A2B3] sm:text-right">
          {notificationsEnabled
            ? 'Đang bật. Bạn nhận thông báo trong ứng dụng khi có tin mới.'
            : 'Đang tắt. Bộ lọc vẫn được giữ để bạn chạy lại sau.'}
        </p>
      </div>
    </div>
  );
}
