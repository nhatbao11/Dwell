'use client';
import { useId, cloneElement, type ReactElement, type ReactNode } from 'react';
import { CheckCircle2, AlertCircle, Search } from '@/components/ui/icons';
import { EmptyState } from '@/components/ui/EmptyState';
import { Badge } from '@/components/ui/WorkspaceUI';
import { useCollaboration } from './CollaborationProvider';
import { formatDate } from '../config';
export function Status({ value, labels }: { value: string; labels: Record<string, string> }) {
  return (
    <Badge
      tone={
        ['approved', 'completed', 'verified', 'CONFIRMED', 'COMPLETED', 'ready'].includes(value)
          ? 'success'
          : ['rejected', 'suspended', 'cancelled', 'CANCELLED'].includes(value)
            ? 'danger'
            : ['pending_acceptance', 'pending', 'changes', 'paused'].includes(value)
              ? 'warning'
              : 'info'
      }
    >
      {labels[value] ?? value}
    </Badge>
  );
}
export function Field({
  label,
  children,
  hint,
}: {
  label: string;
  children: ReactElement<{ id?: string; 'aria-describedby'?: string }>;
  hint?: string;
}) {
  const id = useId();
  return (
    <div className="min-w-0 space-y-2">
      <label htmlFor={id} className="block text-sm font-medium">
        {label}
      </label>
      {cloneElement(children, { id, 'aria-describedby': hint ? `${id}-hint` : undefined })}
      {hint && (
        <p id={`${id}-hint`} className="text-xs leading-5 text-muted">
          {hint}
        </p>
      )}
    </div>
  );
}
export function Filter({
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
      aria-label={label}
      className="ws-input sm:!w-auto"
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
export function SearchInput({
  value,
  onChange,
  placeholder = 'Tìm Assignment ID, khu vực, Listing ID',
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <div className="relative min-w-0 flex-1 sm:min-w-56">
      <Search size={16} className="absolute top-3.5 left-3 text-muted" />
      <input
        aria-label={placeholder}
        className="ws-input !pl-9"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
    </div>
  );
}
export function PageHeading({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <>
      <p className="mb-2 text-xs text-muted">
        Khu vực cộng tác viên <span className="mx-2">›</span>
        <span className="font-medium text-navy">{title}</span>
      </p>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">{title}</h1>
          <p className="mt-1.5 text-sm text-muted">{description}</p>
        </div>
        {action}
      </div>
    </>
  );
}
export function PreviewGate({ children }: { children: ReactNode }) {
  const { mode, setMode } = useCollaboration();
  if (mode === 'data') return children;
  if (mode === 'loading')
    return (
      <div role="status" aria-label="Đang tải dữ liệu" className="space-y-4">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-36 animate-pulse rounded-xl border border-border bg-white motion-reduce:animate-none"
          />
        ))}
        <p className="text-sm text-muted">Đang tải dữ liệu mẫu. Chọn “Đầy đủ” để xem nội dung.</p>
      </div>
    );
  return (
    <EmptyState
      title={mode === 'error' ? 'Không tải được dữ liệu' : 'Chưa có dữ liệu cộng tác viên'}
      description={
        mode === 'error'
          ? 'Thử lại để khôi phục bộ dữ liệu mẫu.'
          : 'Chọn chế độ Đầy đủ để xem công việc và trải nghiệm thao tác.'
      }
      actions={
        <button className="ws-button" onClick={() => setMode('data')}>
          {mode === 'error' ? 'Thử lại' : 'Xem dữ liệu mẫu'}
        </button>
      }
    />
  );
}
export function ConfirmationLine({ label, confirmed }: { label: string; confirmed: boolean }) {
  const Icon = confirmed ? CheckCircle2 : AlertCircle;
  return (
    <span
      className={`inline-flex items-center gap-1 text-xs ${confirmed ? 'text-success' : 'text-warning'}`}
    >
      <Icon size={13} />
      {label}: {confirmed ? 'Đã xác nhận' : 'Chưa xác nhận'}
    </span>
  );
}
export function Timeline({ entityId }: { entityId: string }) {
  const { events } = useCollaboration();
  const list = events
    .filter((e) => e.entityId === entityId)
    .slice()
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  return (
    <ol className="divide-y divide-border px-5">
      {list.length ? (
        list.map((e) => (
          <li key={e.id} className="py-4">
            <p className="text-sm font-medium">{e.title}</p>
            <p className="mt-1 text-xs text-muted">
              {formatDate(e.at, true)} · {e.actor}
            </p>
            {e.note && (
              <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-muted">
                {e.note}
              </p>
            )}
          </li>
        ))
      ) : (
        <li className="py-5 text-sm text-muted">Chưa có thao tác mới.</li>
      )}
    </ol>
  );
}
export function TabStrip({
  labels,
  value,
  onChange,
  label,
}: {
  labels: string[];
  value: number;
  onChange: (n: number) => void;
  label: string;
}) {
  const id = useId();
  return (
    <div
      role="tablist"
      aria-label={label}
      className="flex gap-1 overflow-x-auto border-b border-border"
    >
      {labels.map((text, i) => (
        <button
          key={text}
          id={`${id}-${i}`}
          role="tab"
          aria-selected={value === i}
          tabIndex={value === i ? 0 : -1}
          className={`shrink-0 border-b-2 px-3 py-3 text-sm ${value === i ? 'border-gold font-semibold' : 'border-transparent text-muted'}`}
          onClick={() => onChange(i)}
          onKeyDown={(e) => {
            const next =
              e.key === 'ArrowRight'
                ? (i + 1) % labels.length
                : e.key === 'ArrowLeft'
                  ? (i + labels.length - 1) % labels.length
                  : e.key === 'Home'
                    ? 0
                    : e.key === 'End'
                      ? labels.length - 1
                      : null;
            if (next === null) return;
            e.preventDefault();
            onChange(next);
            e.currentTarget.parentElement
              ?.querySelectorAll<HTMLButtonElement>('button')
              [next]?.focus();
          }}
        >
          {text}
        </button>
      ))}
    </div>
  );
}
