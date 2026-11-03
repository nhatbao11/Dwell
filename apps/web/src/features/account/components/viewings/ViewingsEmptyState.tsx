import Link from 'next/link';
import { CalendarDays, Search } from '@/components/ui/icons';
import { EmptyState } from '@/components/ui/EmptyState';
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
    <EmptyState
      icon={CalendarDays}
      title={labels[filter]}
      description="Liên hệ chủ nhà để trao đổi và đặt lịch xem căn nhà bạn quan tâm."
      actions={
        <>
          <Link href="/search" className="button-primary">
            <Search size={16} />
            Tìm nhà
          </Link>
          {filter !== 'all' && (
            <button type="button" onClick={onReset} className="button-outline">
              Xem tất cả lịch
            </button>
          )}
        </>
      }
    />
  );
}
