import Link from 'next/link';
import { CalendarDays, Search } from 'lucide-react';
import type { ViewingFilter } from '../../types';

const labels: Record<ViewingFilter, string> = {
  all: 'Bạn chưa có lịch xem phòng nào.',
  upcoming: 'Chưa có lịch xem phòng sắp tới.',
  pending: 'Chưa có lịch đang chờ xác nhận.',
  completed: 'Chưa có lịch xem phòng đã hoàn thành.',
  cancelled: 'Chưa có lịch xem phòng đã hủy.',
};
export function ViewingsEmptyState({
  filter,
  onReset,
}: {
  filter: ViewingFilter;
  onReset: () => void;
}) {
  return (
    <div className="rounded-xl border border-dashed border-[#c6cdd9] bg-white px-5 py-10 text-center sm:py-14">
      <CalendarDays size={30} strokeWidth={1.5} className="mx-auto text-muted" />
      <h2 className="mt-4 text-lg font-medium text-navy">{labels[filter]}</h2>
      <p className="mx-auto mt-2 max-w-lg text-body text-muted">
        Liên hệ chủ nhà để trao đổi và đặt lịch xem căn nhà bạn quan tâm.
      </p>
      <div className="mt-5 flex flex-wrap justify-center gap-3">
        <Link href="/search" className="button-primary">
          <Search size={16} />
          Tìm nhà
        </Link>
        {filter !== 'all' && (
          <button type="button" onClick={onReset} className="button-outline">
            Xem tất cả lịch
          </button>
        )}
      </div>
    </div>
  );
}
