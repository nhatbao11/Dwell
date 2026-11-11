'use client';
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
  return (
    <>
      <div
        className="mt-3.5 grid grid-cols-3 gap-2 sm:mt-6 sm:grid-cols-2 sm:gap-4 md:grid-cols-3"
        aria-label="Thống kê tài khoản"
      >
        <div className="overview-stat p-2.5 sm:p-4">
          <div className="flex items-start justify-between gap-1.5 sm:gap-2">
            <h2 className="text-xs font-medium text-navy sm:text-sm">Tin đã lưu</h2>
            <Bookmark size={14} className="hidden shrink-0 text-muted sm:block sm:size-[18px]" />
          </div>
          <p className="mt-1.5 text-xl font-semibold tabular-nums text-navy sm:mt-4 sm:text-3xl">
            {savedCount}
            <span className="ml-1 hidden text-xs font-normal text-muted sm:ml-2 sm:inline sm:text-sm">
              tin
            </span>
          </p>
          <p className="mt-1 hidden text-[11.5px] leading-4 text-muted sm:mt-2 sm:block sm:text-sm sm:leading-5">
            Trong đó {changedPriceCount} tin đã đổi giá.
          </p>
          <Link
            href="/saved"
            className="text-link mt-auto pt-1.5 text-[11px] font-medium text-navy sm:pt-3 sm:text-sm"
          >
            <span className="sm:hidden">Đã lưu</span>
            <span className="hidden sm:inline">Xem tin đã lưu</span> <ArrowRight size={12} />
          </Link>
        </div>
        <div className="overview-stat p-2.5 sm:p-4">
          <div className="flex items-start justify-between gap-1.5 sm:gap-2">
            <h2 className="text-xs font-medium text-navy sm:text-sm">
              <span className="sm:hidden">Chưa đọc</span>
              <span className="hidden sm:inline">Tin nhắn chưa đọc</span>
            </h2>
            <MessageSquare
              size={14}
              className="hidden shrink-0 text-muted sm:block sm:size-[18px]"
            />
          </div>
          <p className="mt-1.5 text-xl font-semibold tabular-nums text-navy sm:mt-4 sm:text-3xl">
            <UnreadConversationCount ids={activity.unreadConversationIds} />
            <span className="ml-1 hidden text-xs font-normal text-muted sm:ml-2 sm:inline sm:text-sm">
              chưa đọc
            </span>
          </p>
          <p className="mt-1 hidden text-[11.5px] leading-4 text-muted sm:mt-2 sm:block sm:text-sm sm:leading-5">
            {activity.awaitingReplyCount} hội thoại chờ bạn phản hồi.
          </p>
          <Link
            href={contactMessagesHref()}
            className="text-link mt-auto pt-1.5 text-[11px] font-medium text-navy sm:pt-3 sm:text-sm"
          >
            <span className="sm:hidden">Tin nhắn</span>
            <span className="hidden sm:inline">Xem tin nhắn</span> <ArrowRight size={12} />
          </Link>
        </div>
        <div className="overview-stat p-2.5 sm:col-span-2 sm:p-4 md:col-span-1">
          <div className="flex items-start justify-between gap-1.5 sm:gap-2">
            <h2 className="text-xs font-medium text-navy sm:text-sm">
              <span className="sm:hidden">Lịch hẹn</span>
              <span className="hidden sm:inline">Lịch xem phòng sắp tới</span>
            </h2>
            <CalendarDays
              size={14}
              className="hidden shrink-0 text-muted sm:block sm:size-[18px]"
            />
          </div>
          <p className="mt-1.5 text-xl font-semibold tabular-nums text-navy sm:mt-4 sm:text-3xl">
            {activity.confirmedCount}
            <span className="ml-1 hidden text-xs font-normal text-muted sm:ml-2 sm:inline sm:text-sm">
              lịch đã xác nhận
            </span>
          </p>
          <p className="mt-1 hidden text-[11.5px] leading-4 text-muted sm:mt-2 sm:block sm:text-sm sm:leading-5">
            Chưa gồm {activity.pendingCount} lịch đang chờ xác nhận.
          </p>
          <Link
            href={viewingAppointmentsHref()}
            className="text-link mt-auto pt-1.5 text-[11px] font-medium text-navy sm:pt-3 sm:text-sm"
          >
            <span className="sm:hidden">Lịch xem</span>
            <span className="hidden sm:inline">Xem lịch hẹn</span> <ArrowRight size={12} />
          </Link>
        </div>
      </div>
    </>
  );
}
