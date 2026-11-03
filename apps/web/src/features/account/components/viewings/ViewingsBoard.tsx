'use client';

import { useViewingRequests } from '../../hooks/useViewingRequests';
import { useEffect } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { AppointmentStatus } from '@dwell/types';
import { Info, MessageSquare } from '@/components/ui/icons';
import { contactMessagesHref, viewingAppointmentsHref } from '@/lib/routes';
import { formatDate } from '@/lib/format';
import type { ViewingAppointmentItem, ViewingAppointmentsData, ViewingFilter } from '../../types';
import { ViewingAppointmentCard } from './ViewingAppointmentCard';
import { ViewingsEmptyState } from './ViewingsEmptyState';

const filterOptions: { value: ViewingFilter; label: string }[] = [
  { value: 'all', label: 'Tất cả' },
  { value: 'upcoming', label: 'Sắp tới' },
  { value: 'pending', label: 'Chờ xác nhận' },
  { value: 'completed', label: 'Đã hoàn thành' },
  { value: 'cancelled', label: 'Đã hủy' },
];
function groupItems(items: ViewingAppointmentItem[]) {
  const groups = new Map<string, ViewingAppointmentItem[]>();
  const rank = (item: ViewingAppointmentItem) =>
    item.status === AppointmentStatus.CONFIRMED
      ? 0
      : item.status === AppointmentStatus.PENDING
        ? 1
        : item.status === AppointmentStatus.COMPLETED
          ? 2
          : 3;
  const sorted = [...items].sort(
    (a, b) =>
      rank(a) - rank(b) || new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime(),
  );
  for (const item of sorted) {
    const label =
      item.status === AppointmentStatus.PENDING
        ? item.proposedChange
          ? 'Đề xuất đổi lịch'
          : 'Chờ xác nhận'
        : item.status === AppointmentStatus.COMPLETED
          ? 'Đã hoàn thành'
          : item.status === AppointmentStatus.CANCELLED
            ? 'Đã hủy'
            : `${new Intl.DateTimeFormat('vi-VN', { weekday: 'long', timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date(item.scheduledAt))}, ${formatDate(item.scheduledAt)}`;
    const group = groups.get(label) || [];
    group.push(item);
    groups.set(label, group);
  }
  return [...groups.entries()];
}
export function ViewingsBoard({ items: initialItems, snapshotAt }: ViewingAppointmentsData) {
  const { requests } = useViewingRequests();
  const items = [
    ...requests,
    ...initialItems.filter((item) => !requests.some((r) => r.id === item.id)),
  ];
  const params = useSearchParams();
  const requested = params.get('status');
  const active: ViewingFilter =
    filterOptions.find((option) => option.value === requested)?.value || 'all';
  const selectedId = params.get('viewing');
  const isUpcoming = (item: ViewingAppointmentItem) =>
    item.status === AppointmentStatus.CONFIRMED &&
    new Date(item.scheduledAt).getTime() >= new Date(snapshotAt).getTime();
  const byFilter: Record<ViewingFilter, ViewingAppointmentItem[]> = {
    all: items,
    upcoming: items.filter(isUpcoming),
    pending: items.filter((item) => item.status === AppointmentStatus.PENDING),
    completed: items.filter((item) => item.status === AppointmentStatus.COMPLETED),
    cancelled: items.filter((item) => item.status === AppointmentStatus.CANCELLED),
  };
  const visible = byFilter[active];
  useEffect(() => {
    if (selectedId)
      document.getElementById(selectedId)?.scrollIntoView({ block: 'center', behavior: 'instant' });
  }, [selectedId, active]);
  function chooseFilter(filter: ViewingFilter) {
    window.history.replaceState(
      null,
      '',
      `${viewingAppointmentsHref()}${filter === 'all' ? '' : `?status=${filter}`}`,
    );
  }
  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="section-title">Lịch xem phòng</h1>
          <p className="mt-2 text-body text-muted">
            Theo dõi lịch hẹn và cập nhật từ người cho thuê.
          </p>
        </div>
        <Link href={contactMessagesHref()} className="button-outline shrink-0">
          <MessageSquare size={16} />
          Xem tin nhắn liên hệ
        </Link>
      </div>
      <div
        className="mt-6 flex gap-1 overflow-x-auto border-b border-border"
        role="group"
        aria-label="Lọc lịch xem phòng"
      >
        {filterOptions.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={active === option.value}
            onClick={() => chooseFilter(option.value)}
            className={`relative flex min-h-12 shrink-0 items-center gap-2 px-3 pb-3 text-sm transition-colors ${active === option.value ? 'font-medium text-navy after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:bg-gold' : 'text-muted hover:text-navy'}`}
          >
            {option.label}
            <span
              className={`rounded-md px-2 py-0.5 text-caption tabular-nums ${active === option.value ? 'bg-[#e9eef7] text-navy' : 'bg-white text-muted'}`}
            >
              {byFilter[option.value].length}
            </span>
          </button>
        ))}
      </div>
      <p role="status" className="sr-only">
        {visible.length} lịch trong bộ lọc{' '}
        {filterOptions.find((option) => option.value === active)?.label}
      </p>
      <div className="mt-5 space-y-5" aria-label="Danh sách lịch xem phòng">
        {visible.length ? (
          groupItems(visible).map(([label, group]) => (
            <section
              key={label}
              aria-label={label}
              className="overflow-hidden rounded-xl border border-border bg-white"
            >
              <div className="flex items-center justify-between gap-3 border-b border-border bg-surface/45 px-4 py-3 sm:px-5">
                <h2 className="text-sm font-semibold text-navy">{label}</h2>
                <span className="text-caption tabular-nums text-muted">{group.length} lịch</span>
              </div>
              {group.map((item) => (
                <ViewingAppointmentCard
                  key={item.id}
                  item={item}
                  selected={selectedId === item.id}
                />
              ))}
            </section>
          ))
        ) : (
          <ViewingsEmptyState filter={active} onReset={() => chooseFilter('all')} />
        )}
      </div>
      <p className="mt-5 flex items-start gap-2 text-sm leading-6 text-muted">
        <Info size={16} className="mt-1 shrink-0" />
        <span>
          Lịch do bạn hoặc người đăng đề xuất trong hội thoại. DWELL không tự xác nhận lịch thay hai
          bên.
        </span>
      </p>
      <p className="mt-3 text-caption text-muted">
        Bản dựng giao diện · Lịch hẹn mẫu, chưa được xác minh. Mốc dữ liệu: {formatDate(snapshotAt)}
        .
      </p>
    </>
  );
}
