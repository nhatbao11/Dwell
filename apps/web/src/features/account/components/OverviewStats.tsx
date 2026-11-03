'use client';
import { useViewingRequests } from '../hooks/useViewingRequests';
import Link from 'next/link';
import { Bookmark, MessageSquare, CalendarDays, ArrowRight } from '@/components/ui/icons';
import type { AccountActivityData } from '../types';
import { contactMessagesHref, viewingAppointmentsHref } from '@/lib/routes';
import { UnreadConversationCount } from '../hooks/useReadConversations';

export function OverviewStats({
  savedCount,
  changedPriceCount,
  activity,
}: {
  savedCount: number;
  changedPriceCount: number;
  activity: AccountActivityData;
}) {
  const { requests } = useViewingRequests();
  return (
    <>
      <div className="mt-6 grid gap-4 sm:grid-cols-3" aria-label="Thống kê tài khoản">
        <div className="overview-stat">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-medium">Tin đã lưu</h2>
            <Bookmark size={18} className="text-muted" />
          </div>
          <p className="mt-4 text-3xl font-semibold tabular-nums text-navy">
            {savedCount}
            <span className="ml-2 text-sm font-normal text-muted">tin</span>
          </p>
          <p className="mt-2 text-sm text-muted">Trong đó {changedPriceCount} tin đã đổi giá.</p>
          <Link href="/saved" className="text-link mt-auto pt-3 text-sm font-medium text-navy">
            Xem tin đã lưu <ArrowRight size={15} />
          </Link>
        </div>
        <div className="overview-stat">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-medium">Tin nhắn chưa đọc</h2>
            <MessageSquare size={18} className="shrink-0 text-muted" />
          </div>
          <p className="mt-4 text-3xl font-semibold tabular-nums text-navy">
            <UnreadConversationCount ids={activity.unreadConversationIds} />
          </p>
          <p className="mt-1 text-sm text-muted">hội thoại chưa đọc</p>
          <p className="mt-2 text-sm text-muted">
            {activity.awaitingReplyCount} hội thoại đang chờ bạn phản hồi.
          </p>
          <Link
            href={contactMessagesHref()}
            className="text-link mt-auto pt-3 text-sm font-medium text-navy"
          >
            Xem tin nhắn <ArrowRight size={15} />
          </Link>
        </div>
        <div className="overview-stat">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-medium">Lịch xem phòng sắp tới</h2>
            <CalendarDays size={18} className="shrink-0 text-muted" />
          </div>
          <p className="mt-4 text-3xl font-semibold tabular-nums text-navy">
            {activity.confirmedCount}
          </p>
          <p className="mt-1 text-sm text-muted">lịch đã xác nhận</p>
          <p className="mt-2 text-sm text-muted">
            Chưa gồm {activity.pendingCount + requests.length} lịch đang chờ xác nhận.
          </p>
          <Link
            href={viewingAppointmentsHref()}
            className="text-link mt-auto pt-3 text-sm font-medium text-navy"
          >
            Xem lịch hẹn <ArrowRight size={15} />
          </Link>
        </div>
      </div>
      <p className="mt-3 text-right text-caption text-muted">
        Số liệu mẫu tính đến {activity.snapshotLabel}
      </p>
    </>
  );
}
