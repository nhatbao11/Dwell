'use client';

import { CalendarCheck, MessageSquare, CalendarClock, ArrowRight } from '@/components/ui/icons';
import type { OverviewActivity } from '../types';
import { useReadConversations } from '../hooks/useReadConversations';
import { ActivityDetails } from './ActivityDetails';

export function AttentionSection({ items: initialItems }: { items: OverviewActivity[] }) {
  const { readIds } = useReadConversations();
  const items = initialItems.filter((item) => item.kind === 'viewing' || !readIds.has(item.id));
  return (
    <section className="mt-7" aria-labelledby="attention-heading">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 id="attention-heading" className="text-lg font-semibold text-navy">
          Việc cần bạn chú ý
        </h2>
        <span className="rounded-md border border-border bg-white px-2 py-1 text-caption tabular-nums text-muted">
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
                className="flex flex-col gap-2.5 px-4 py-3.5 sm:flex-row sm:items-center sm:gap-4 sm:px-5 sm:py-4"
              >
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-surface text-navy">
                    <Icon size={18} />
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                      <h3 className="text-body font-medium">{item.ownerName}</h3>
                      <span
                        className={`rounded-md px-2 py-0.5 text-caption font-medium ${item.kind === 'viewing' ? 'bg-[#edf7f1] text-[#246245]' : item.kind === 'reschedule' ? 'bg-warning-soft text-[#795b10]' : 'bg-info-soft text-navy'}`}
                      >
                        {item.statusLabel}
                      </span>
                      <span className="text-caption text-muted">{item.timeLabel}</span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-sm font-medium text-ink">
                      {item.roomTitle}
                      {item.roomNote ? (
                        <span className="font-normal text-muted"> · {item.roomNote}</span>
                      ) : null}
                    </p>
                    {item.content ? (
                      <p className="mt-1 line-clamp-1 text-sm text-muted">{item.content}</p>
                    ) : null}
                  </div>
                </div>
                <div className="flex items-center pl-12 sm:shrink-0 sm:pl-0">
                  <ActivityDetails item={item} />
                  <ArrowRight size={14} className="ml-1 shrink-0 text-navy" />
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="rounded-xl border border-dashed border-border bg-white p-6 text-body text-muted">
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
