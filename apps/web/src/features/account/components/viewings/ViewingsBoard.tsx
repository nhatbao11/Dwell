'use client';

import { useViewingRequests } from '../../hooks/useViewingRequests';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { AppointmentStatus } from '@dwell/types';
import type { ViewingAppointment } from '@dwell/types';
import { Info, MessageSquare } from '@/components/ui/icons';
import { contactMessagesHref, viewingAppointmentsHref } from '@/lib/routes';
import { formatDate } from '@/lib/format';
import type { ViewingAppointmentItem, ViewingAppointmentsData, ViewingFilter } from '../../types';
import { ViewingAppointmentCard } from './ViewingAppointmentCard';
import { ViewingsEmptyState } from './ViewingsEmptyState';
import { connectCommunications } from '../../data/communications.client';
import { useToast } from '@/components/providers/ToastProvider';
import { useSession } from '@/lib/auth-session';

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
      : item.status === AppointmentStatus.PENDING ||
          item.status === AppointmentStatus.RESCHEDULE_PROPOSED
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
      item.status === AppointmentStatus.RESCHEDULE_PROPOSED
        ? 'Đề xuất đổi lịch'
        : item.status === AppointmentStatus.PENDING
          ? 'Chờ xác nhận'
          : item.status === AppointmentStatus.COMPLETED
            ? 'Đã hoàn thành'
            : item.status === AppointmentStatus.CANCELLED ||
                item.status === AppointmentStatus.DECLINED
              ? 'Đã hủy / Từ chối'
              : `${new Intl.DateTimeFormat('vi-VN', { weekday: 'long', timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date(item.scheduledAt))}, ${formatDate(item.scheduledAt)}`;
    const group = groups.get(label) || [];
    group.push(item);
    groups.set(label, group);
  }
  return [...groups.entries()];
}

export function ViewingsBoard({ items: initialItems, snapshotAt }: ViewingAppointmentsData) {
  const { requests, refresh } = useViewingRequests();
  const { session } = useSession();
  const { notify } = useToast();
  const [liveUpdates, setLiveUpdates] = useState<Map<string, ViewingAppointment>>(new Map());
  const [nowMs, setNowMs] = useState(() => new Date(snapshotAt).getTime());

  useEffect(() => {
    queueMicrotask(() => {
      setNowMs(Date.now());
    });
  }, [requests]);

  // Merge live WS updates into items
  const items = [
    ...requests,
    ...initialItems.filter((item) => !requests.some((r) => r.id === item.id)),
  ].map((item) => {
    const live = liveUpdates.get(item.id);
    if (!live) return item;
    return {
      ...item,
      status: live.status as AppointmentStatus,
      scheduledAt: live.scheduledAt,
      version: live.version,
    };
  });

  // WebSocket realtime
  useEffect(() => {
    let active = true;
    let socket: Awaited<ReturnType<typeof connectCommunications>> | undefined;
    void connectCommunications()
      .then((connected) => {
        if (!active) return connected.disconnect();
        socket = connected;
        connected.on('message.created', () => void 0); // keep alive
        const handleUpdate = (appointment: ViewingAppointment) => {
          if (appointment.updatedById && appointment.updatedById !== session?.id) {
            notify({
              id: `apt-${appointment.id}-${appointment.version}`,
              message:
                appointment.status === 'CONFIRMED'
                  ? 'Chủ nhà đã xác nhận lịch xem phòng.'
                  : appointment.status === 'DECLINED'
                    ? 'Lịch hẹn đã bị từ chối.'
                    : appointment.status === 'CANCELLED'
                      ? 'Lịch xem phòng đã bị hủy.'
                      : appointment.status === 'RESCHEDULE_PROPOSED'
                        ? 'Chủ nhà đề xuất đổi giờ hẹn.'
                        : 'Lịch hẹn vừa được cập nhật.',
              tone: ['DECLINED', 'CANCELLED'].includes(appointment.status) ? 'warning' : 'info',
            });
          }
          setLiveUpdates((current) => new Map(current).set(appointment.id, appointment));
          if (refresh) void refresh().catch(() => undefined);
        };
        connected.on('appointment.created', handleUpdate);
        connected.on('appointment.updated', handleUpdate);
      })
      .catch(() => undefined);
    return () => {
      active = false;
      socket?.disconnect();
    };
  }, [session?.id, notify, refresh]);

  const params = useSearchParams();
  const requested = params.get('status');
  const active: ViewingFilter =
    filterOptions.find((option) => option.value === requested)?.value || 'all';
  const selectedId = params.get('viewing');
  const isUpcoming = (item: ViewingAppointmentItem) =>
    item.status === AppointmentStatus.CONFIRMED && new Date(item.scheduledAt).getTime() >= nowMs;
  const byFilter: Record<ViewingFilter, ViewingAppointmentItem[]> = {
    all: items,
    upcoming: items.filter(isUpcoming),
    pending: items.filter(
      (item) =>
        item.status === AppointmentStatus.PENDING ||
        item.status === AppointmentStatus.RESCHEDULE_PROPOSED,
    ),
    completed: items.filter((item) => item.status === AppointmentStatus.COMPLETED),
    cancelled: items.filter(
      (item) =>
        item.status === AppointmentStatus.CANCELLED || item.status === AppointmentStatus.DECLINED,
    ),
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
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
        <div>
          <h1 className="section-title">Lịch xem phòng</h1>
          <p className="mt-2 hidden text-body text-muted sm:block">
            Theo dõi lịch hẹn và cập nhật từ người cho thuê.
          </p>
        </div>
        <Link
          href={contactMessagesHref()}
          className="button-outline hidden w-full shrink-0 justify-center sm:inline-flex sm:w-auto"
        >
          <MessageSquare size={16} />
          Xem tin nhắn
        </Link>
      </div>
      <div
        className="quick-areas mt-3.5 flex gap-1 overflow-x-auto border-b border-border sm:mt-6"
        role="group"
        aria-label="Lọc lịch xem phòng"
      >
        {filterOptions.map((option) => {
          const count = byFilter[option.value].length;
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={active === option.value}
              onClick={() => chooseFilter(option.value)}
              className={`relative flex min-h-12 shrink-0 items-center gap-2 px-3 pb-3 text-sm transition-colors ${active === option.value ? 'font-medium text-navy after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:bg-gold' : 'text-muted hover:text-navy'}`}
            >
              {option.label}
              {count > 0 && (
                <span
                  className={`rounded-md px-2 py-0.5 text-caption tabular-nums ${active === option.value ? 'bg-[#e9eef7] text-navy' : 'bg-surface text-muted'}`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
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
      <p className="mt-5 hidden items-start gap-2 text-sm leading-6 text-muted sm:flex">
        <Info size={16} className="mt-1 shrink-0" />
        <span>
          Lịch do bạn hoặc người đăng đề xuất trong hội thoại. DWELL không tự xác nhận lịch thay hai
          bên.
        </span>
      </p>
    </>
  );
}
