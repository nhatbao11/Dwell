'use client';

import { CalendarCheck, MessageSquare, CalendarClock, ArrowRight } from '@/components/ui/icons';
import type { OverviewActivity } from '../types';
import { useReadConversations } from '../hooks/useReadConversations';
import { ActivityDetails } from './ActivityDetails';

export function AttentionSection({ items: initialItems }: { items: OverviewActivity[] }) {
  const { readIds } = useReadConversations();
  const items = initialItems.filter((item) => item.kind === 'viewing' || !readIds.has(item.id));
  return (
    <section className="mt-5 sm:mt-7" aria-labelledby="attention-heading">
      <div className="mb-3 flex items-center justify-between gap-3 sm:mb-4">
        <h2 id="attention-heading" className="text-[15.5px] font-semibold text-navy sm:text-lg">
          Việc cần bạn chú ý
        </h2>
        <span className="rounded-md border border-border bg-white px-2 py-0.5 text-caption tabular-nums text-muted sm:py-1">
          {items.length} việc
        </span>
      </div>
      {items.length > 0 ? (
        <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-white">
          {items.map((item) => {
            const Icon =
              item.kind === 'viewing'
                ? CalendarCheck
                : item.kind === 'reschedule'
                  ? CalendarClock
                  : MessageSquare;
            return (
              <li
                key={`${item.kind}-${item.id}`}
                className="flex flex-col gap-2 px-3.5 py-3 sm:flex-row sm:items-center sm:gap-4 sm:px-5 sm:py-4"
              >
                <div className="flex min-w-0 flex-1 items-start gap-2.5 sm:gap-3">
                  <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-surface text-navy sm:size-9">
                    <Icon size={16} className="sm:size-[18px]" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 sm:gap-x-2.5">
                      <h3 className="text-[13.5px] font-semibold text-ink sm:text-body sm:font-medium">
                        {item.ownerName}
                      </h3>
                      <span
                        className={`rounded-md px-2 py-0.5 text-caption font-medium ${item.kind === 'viewing' ? 'bg-[#edf7f1] text-[#246245]' : item.kind === 'reschedule' ? 'bg-warning-soft text-[#795b10]' : 'bg-info-soft text-navy'}`}
                      >
                        {item.statusLabel}
                      </span>
                      <span className="text-caption text-muted">{item.timeLabel}</span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-[13px] font-medium text-ink sm:text-sm">
                      {item.roomTitle}
                      {item.roomNote ? (
                        <span className="font-normal text-muted"> · {item.roomNote}</span>
                      ) : null}
                    </p>
                    {item.content ? (
                      <p className="mt-0.5 line-clamp-1 text-xs text-muted sm:mt-1 sm:text-sm">
                        {item.content}
                      </p>
                    ) : null}
                  </div>
                </div>
                <div className="flex items-center justify-end border-t border-border/50 pt-2 sm:shrink-0 sm:justify-start sm:border-0 sm:pt-0">
                  <ActivityDetails item={item} />
                  <ArrowRight size={14} className="ml-1 shrink-0 text-navy" />
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="rounded-xl border border-dashed border-border bg-white p-5 text-sm text-muted sm:p-6 sm:text-body">
          Bạn đã xem hết các cập nhật cần chú ý.
        </p>
      )}
      <p className="mt-3 hidden text-caption leading-relaxed text-muted sm:block">
        Hiển thị hội thoại chưa đọc và lịch đã xác nhận gần nhất. Tin nhắn đã đọc và lịch đang chờ
        chủ nhà xác nhận không được tính vào danh sách này.
      </p>
    </section>
  );
}
