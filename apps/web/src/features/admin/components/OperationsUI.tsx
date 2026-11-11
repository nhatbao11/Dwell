'use client';
import { RefreshCw, Search } from '@/components/ui/icons';
import { useState, type KeyboardEvent, type ReactNode } from 'react';
import { useAdmin } from './AdminProvider';
import { AdminDialog, Badge } from './AdminUI';
import { adminDate } from '../config';
import type { OperationEvent } from '../operations-types';
export function OperationHeader({
  title,
  description,
  action,
  onRefresh,
  refreshing = false,
}: {
  title: string;
  description: string;
  action?: ReactNode;
  onRefresh?: () => void;
  refreshing?: boolean;
}) {
  const { snapshot } = useAdmin();
  const [refreshOpen, setRefreshOpen] = useState(false);
  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 text-sm">
        <p className="text-muted">
          Quản trị / <span className="text-navy">{title}</span>
        </p>
        <button
          type="button"
          disabled={refreshing}
          aria-label="Làm mới dữ liệu"
          title="Làm mới dữ liệu"
          className="admin-icon-button"
          onClick={() => {
            if (onRefresh) onRefresh();
            else setRefreshOpen(true);
          }}
        >
          <RefreshCw size={15} className={refreshing ? 'animate-spin' : ''} />
        </button>
      </div>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">{title}</h1>
          <p className="mt-1 text-sm text-muted">{description}</p>
        </div>
        {action}
      </div>
      <AdminDialog
        open={refreshOpen}
        onClose={() => setRefreshOpen(false)}
        title="Khôi phục dữ liệu mẫu?"
      >
        <p className="text-sm leading-6">
          Làm mới sẽ tải lại bộ dữ liệu mẫu lúc {adminDate(snapshot, true)} và bỏ các thay đổi trong
          phiên Admin hiện tại.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <button className="admin-button" onClick={() => setRefreshOpen(false)}>
            Giữ thay đổi
          </button>
          <button
            className="admin-button admin-button-primary"
            onClick={() => window.location.reload()}
          >
            Khôi phục và tải lại
          </button>
        </div>
      </AdminDialog>
    </>
  );
}
export function FilterSelect({
  label,
  value,
  onChange,
  options,
  all = 'Tất cả',
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: Record<string, string>;
  all?: string;
}) {
  return (
    <select
      className="admin-input sm:!w-auto"
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      <option value="all">{all}</option>
      {Object.entries(options).map(([k, v]) => (
        <option key={k} value={k}>
          {v}
        </option>
      ))}
    </select>
  );
}
export function SearchBox({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
}) {
  return (
    <div className="relative w-full min-w-0 sm:w-auto sm:min-w-56 sm:flex-1">
      <Search size={16} className="pointer-events-none absolute top-3.5 left-3 text-muted" />
      <input
        className="admin-input !pl-9"
        aria-label={placeholder}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}
export function StateBadge({ value, labels }: { value: string; labels: Record<string, string> }) {
  return (
    <Badge
      tone={
        ['active', 'paid', 'issued', 'resolved', 'success', 'COMPLETED'].includes(value)
          ? 'success'
          : ['error', 'reconcile', 'urgent', 'high', 'unsuccessful'].includes(value)
            ? 'danger'
            : ['pending', 'scheduled', 'waiting_for_user'].includes(value)
              ? 'warning'
              : ['verifying', 'processing', 'sending', 'waiting', 'in_progress'].includes(value)
                ? 'info'
                : 'neutral'
      }
    >
      {labels[value] ?? value}
    </Badge>
  );
}
export function EventList({ events }: { events: OperationEvent[] }) {
  return (
    <div className="divide-y divide-border">
      {events.length ? (
        events.map((e) => (
          <article key={e.id} className="py-3">
            <p className="text-xs text-muted">
              {e.author} · {adminDate(e.at, true)} ·{' '}
              {e.kind === 'reply'
                ? 'Phản hồi người dùng'
                : e.kind === 'note'
                  ? 'Ghi chú chăm sóc / nội bộ'
                  : 'Thay đổi trạng thái'}
            </p>
            <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-6">{e.body}</p>
          </article>
        ))
      ) : (
        <p className="py-4 text-sm text-muted">Chưa có thao tác mới.</p>
      )}
    </div>
  );
}
export function Bars({
  rows,
  format = (n) => String(n),
}: {
  rows: { label: string; value: number }[];
  format?: (n: number) => string;
}) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <div className="space-y-4 p-5">
      {rows.map((r, i) => (
        <div key={`${r.label}-${i}`}>
          <div className="mb-1.5 flex justify-between gap-3 text-xs">
            <span>{r.label}</span>
            <strong>{format(r.value)}</strong>
          </div>
          <progress className="admin-progress" aria-label={r.label} max={max} value={r.value} />
        </div>
      ))}
    </div>
  );
}

export function handleTabKey(
  event: KeyboardEvent<HTMLButtonElement>,
  index: number,
  count: number,
  select: (index: number) => void,
) {
  const next =
    event.key === 'ArrowRight'
      ? (index + 1) % count
      : event.key === 'ArrowLeft'
        ? (index + count - 1) % count
        : event.key === 'Home'
          ? 0
          : event.key === 'End'
            ? count - 1
            : null;
  if (next === null) return;
  event.preventDefault();
  select(next);
  event.currentTarget.parentElement
    ?.querySelectorAll<HTMLButtonElement>('[role="tab"]')
    [next]?.focus();
}
