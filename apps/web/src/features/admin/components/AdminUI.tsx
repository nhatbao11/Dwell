'use client';
import { useId, useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight, X, type LucideIcon } from '@/components/ui/icons';
import { DialogSurface } from '@/components/ui/DialogSurface';
import { EmptyState } from '@/components/ui/EmptyState';
import { VERIFICATION_LABELS, MODERATION_LABELS } from '../config';
import type { ModerationState, VerificationState } from '../types';

import { StatusBadge } from '@/components/ui/StatusBadge';

export function Badge({
  children,
  tone = 'neutral',
}: {
  children: ReactNode;
  tone?: 'success' | 'warning' | 'danger' | 'info' | 'neutral';
}) {
  return (
    <StatusBadge tone={tone} className="admin-badge">
      {children}
    </StatusBadge>
  );
}
export function VerificationBadge({ value }: { value: VerificationState }) {
  return (
    <Badge tone={value === 'verified' ? 'success' : value === 'pending' ? 'warning' : 'neutral'}>
      {VERIFICATION_LABELS[value]}
    </Badge>
  );
}
export function ListingBadge({
  value,
  published = false,
}: {
  value: ModerationState;
  published?: boolean;
}) {
  return (
    <Badge
      tone={
        value === 'approved'
          ? 'success'
          : value === 'pending'
            ? 'info'
            : value === 'changes_requested'
              ? 'warning'
              : value === 'rejected'
                ? 'danger'
                : 'neutral'
      }
    >
      {value === 'approved' && published ? 'Đang hiển thị' : MODERATION_LABELS[value]}
    </Badge>
  );
}
export function AccountStatus({ value }: { value: 'active' | 'suspended' }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap text-sm ${value === 'active' ? 'text-success' : 'text-error'}`}
    >
      <span className="size-1.5 rounded-full bg-current" />
      {value === 'active' ? 'Đang hoạt động' : 'Tạm khóa'}
    </span>
  );
}
export function StatCard({
  label,
  value,
  note,
  icon: Icon,
  onClick,
  active = false,
}: {
  label: string;
  value: number | string;
  note?: string;
  icon: LucideIcon;
  onClick?: () => void;
  active?: boolean;
}) {
  const content = (
    <>
      <span className="flex items-center gap-2 text-sm text-muted">
        <Icon size={14} />
        {label}
      </span>
      <strong className="mt-2 block break-words text-[clamp(20px,2vw,26px)] font-semibold leading-none text-navy">
        {value}
      </strong>
      {note && <span className="mt-2 block text-xs text-muted">{note}</span>}
    </>
  );
  return onClick ? (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`admin-stat text-left ${active ? 'border-navy/40 bg-info-soft/40' : ''}`}
    >
      {content}
    </button>
  ) : (
    <div className="admin-stat">{content}</div>
  );
}
export function Panel({
  title,
  description,
  action,
  children,
  footer,
  id,
}: {
  title?: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  id?: string;
}) {
  return (
    <section id={id} className="admin-panel scroll-mt-6">
      {title && (
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border px-4 py-3.5 sm:px-5 sm:py-4">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-navy">{title}</h2>
            {description && <p className="mt-1 text-sm text-muted">{description}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
      {footer && (
        <div className="border-t border-border bg-slate-50/60 px-4 py-3 text-xs text-muted sm:px-5">
          {footer}
        </div>
      )}
    </section>
  );
}
export interface AdminColumn<T> {
  key: string;
  label: ReactNode;
  render: (row: T) => ReactNode;
  className?: string;
}
const FULL_WIDTH_MOBILE_KEYS = new Set([
  'subject',
  'detail',
  'benefits',
  'issue',
  'listing',
  'package',
]);
export function DataTable<T>({
  rows,
  columns,
  rowKey,
  emptyTitle = 'Chưa có dữ liệu phù hợp',
  minWidth = 'min-w-[760px]',
}: {
  rows: T[];
  columns: AdminColumn<T>[];
  rowKey: (row: T) => string;
  emptyTitle?: string;
  minWidth?: string;
}) {
  if (!rows.length)
    return (
      <div className="p-4">
        <EmptyState
          title={emptyTitle}
          description="Thử thay đổi bộ lọc hoặc quay lại khi có hoạt động mới."
        />
      </div>
    );
  const primaryCol = columns[0];
  const actionCol = columns.find((c) => c.key === 'action' || c.key === 'actions');
  const detailCols = columns.slice(1).filter((c) => c !== actionCol);
  return (
    <div>
      {/* Mobile stacked cards (<768px) */}
      <div className="divide-y divide-border md:hidden">
        {rows.map((row) => (
          <article key={rowKey(row)} className="space-y-3 p-4">
            <div className="min-w-0 text-sm">{primaryCol.render(row)}</div>
            {detailCols.length > 0 && (
              <dl className="grid grid-cols-2 gap-x-3 gap-y-2.5 text-xs sm:grid-cols-3">
                {detailCols.map((c) => (
                  <div
                    key={c.key}
                    className={`min-w-0 ${FULL_WIDTH_MOBILE_KEYS.has(c.key) ? 'col-span-2 sm:col-span-1' : ''}`}
                  >
                    <dt className="text-[11px] font-medium text-muted">{c.label}</dt>
                    <dd className="mt-0.5 break-words text-[13px] text-navy">{c.render(row)}</dd>
                  </div>
                ))}
              </dl>
            )}
            {actionCol && (
              <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border/60 pt-2.5 text-sm">
                {actionCol.render(row)}
              </div>
            )}
          </article>
        ))}
      </div>
      {/* Tablet & Desktop full data table (>=768px) */}
      <div
        className="hidden overflow-x-auto md:block"
        tabIndex={0}
        role="region"
        aria-label="Bảng dữ liệu có thể cuộn ngang"
      >
        <table className={`admin-table ${minWidth}`}>
          <thead>
            <tr>
              {columns.map((c) => (
                <th key={c.key} scope="col" className={c.className}>
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={rowKey(row)}>
                {columns.map((c) => (
                  <td key={c.key} className={c.className}>
                    {c.render(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
export function usePage<T>(items: T[], size: number) {
  const [page, setPage] = useState(1);
  const pages = Math.max(1, Math.ceil(items.length / size));
  const current = Math.min(page, pages);
  return {
    page: current,
    setPage,
    pages,
    rows: items.slice((current - 1) * size, current * size),
    total: items.length,
    size,
  };
}
export function Pagination({
  page,
  pages,
  total,
  size,
  onChange,
  noun = 'mục',
}: {
  page: number;
  pages: number;
  total: number;
  size: number;
  onChange: (page: number) => void;
  noun?: string;
}) {
  const visiblePages = Array.from(
    new Set([
      1,
      ...Array.from({ length: 5 }, (_, index) => page - 2 + index).filter(
        (value) => value > 1 && value < pages,
      ),
      pages,
    ]),
  ).sort((a, b) => a - b);
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3 text-sm">
      <p className="text-muted">
        {total ? `${(page - 1) * size + 1}–${Math.min(page * size, total)}` : '0'} trong {total}{' '}
        {noun}
      </p>
      <nav aria-label={`Phân trang ${noun}`} className="flex items-center gap-1">
        <button
          type="button"
          className="admin-page"
          aria-label="Trang trước"
          disabled={page === 1}
          onClick={() => onChange(page - 1)}
        >
          <ChevronLeft size={16} />
        </button>
        {visiblePages.map((p, index) => (
          <span key={p} className="flex items-center gap-1">
            {index > 0 && p > visiblePages[index - 1] + 1 && (
              <span aria-hidden="true" className="px-1 text-muted">
                …
              </span>
            )}
            <button
              type="button"
              key={p}
              aria-label={`Trang ${p}`}
              aria-current={page === p ? 'page' : undefined}
              className={`admin-page ${page === p ? 'bg-info-soft font-semibold' : ''}`}
              onClick={() => {
                if (p !== page) onChange(p);
              }}
            >
              {p}
            </button>
          </span>
        ))}
        <button
          type="button"
          className="admin-page"
          aria-label="Trang sau"
          disabled={page === pages}
          onClick={() => onChange(page + 1)}
        >
          <ChevronRight size={16} />
        </button>
      </nav>
    </div>
  );
}
export function AdminDialog({
  open,
  onClose,
  title,
  children,
  wide = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  wide?: boolean;
}) {
  const id = useId();
  return (
    <DialogSurface open={open} onClose={onClose} labelledBy={id} wide={wide}>
      <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-border bg-white px-4 py-3.5 sm:px-5 sm:py-4">
        <h2 id={id} className="min-w-0 truncate text-base font-semibold text-navy sm:text-lg">
          {title}
        </h2>
        <button type="button" onClick={onClose} className="icon-button shrink-0" aria-label="Đóng">
          <X size={20} />
        </button>
      </div>
      <div className="p-4 sm:p-5">{children}</div>
    </DialogSurface>
  );
}
export function DetailRows({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="divide-y divide-border/70 px-4 sm:px-5">
      {rows.map(([label, value]) => (
        <div
          key={label}
          className="flex flex-col gap-1 py-3 text-sm sm:flex-row sm:items-baseline sm:justify-between sm:gap-x-5"
        >
          <dt className="shrink-0 text-xs text-muted sm:text-sm">{label}</dt>
          <dd className="max-w-full break-words font-medium text-navy sm:text-right">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
