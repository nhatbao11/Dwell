import { Plus, Info } from '@/components/ui/icons';
import { PostListingLink } from '@/components/session/PostListingLink';
import type { ReactNode } from 'react';
import type { ListingState } from '../types';
export const STATE_LABELS: Record<ListingState, string> = {
  published: 'Đang hiển thị',
  pending: 'Chờ duyệt',
  approved: 'Đã duyệt · Chờ công khai',
  uploading: 'Chưa tải đủ tệp',
  processing: 'Đang xử lý ảnh/video',
  draft: 'Bản nháp',
  hidden: 'Đã ẩn',
  expired: 'Hết hạn',
};
export function StateBadge({ state }: { state: ListingState }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-caption font-medium ${['published', 'approved'].includes(state) ? 'bg-success-soft text-success' : state === 'pending' ? 'bg-warning-soft text-warning' : state === 'expired' ? 'bg-error-soft text-error' : 'bg-surface text-muted'}`}
    >
      <span className="size-1.5 rounded-full bg-current" />
      {STATE_LABELS[state]}
    </span>
  );
}
export function PageHeading({
  title,
  description,
  action = false,
}: {
  title: string;
  description: string;
  action?: boolean;
}) {
  return (
    <div className="flex flex-col justify-between gap-3.5 sm:flex-row sm:items-start sm:gap-4">
      <div className="min-w-0">
        <h1 className="section-title">{title}</h1>
        <p className="mt-1.5 hidden text-body text-muted sm:mt-2 sm:block">{description}</p>
      </div>
      {action && (
        <PostListingLink className="button-solid hidden shrink-0 sm:inline-flex sm:w-auto">
          <Plus size={17} />
          Đăng tin mới
        </PostListingLink>
      )}
    </div>
  );
}
export function Panel({
  title,
  description,
  children,
  action,
  note,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  action?: ReactNode;
  note?: string;
}) {
  return (
    <section className="overflow-hidden rounded-xl border border-border bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-border px-3.5 py-3 sm:gap-3 sm:px-5 sm:py-4">
        <div className="min-w-0">
          <h2 className="text-[14.5px] font-semibold text-navy sm:text-base">{title}</h2>
          {description && (
            <p className="mt-0.5 text-[12.5px] text-muted sm:mt-1 sm:text-sm">{description}</p>
          )}
        </div>
        {action}
      </div>
      {children}
      {note && (
        <p className="flex gap-2 border-t border-border bg-surface/40 px-4 py-3 text-caption text-muted sm:px-5">
          <Info size={14} className="mt-1 shrink-0" />
          {note}
        </p>
      )}
    </section>
  );
}
