import Link from 'next/link';
import { House, SearchX, TriangleAlert } from 'lucide-react';
import type { ReactNode } from 'react';

/** Independent of session/data providers so error boundaries can always render it. */
export function PageState({
  title,
  description,
  kind = 'not-found',
  label,
  actions,
}: {
  title: string;
  description: string;
  kind?: 'not-found' | 'error';
  label?: string;
  actions?: ReactNode;
}) {
  const Icon = kind === 'error' ? TriangleAlert : SearchX;
  return (
    <main
      id="noi-dung"
      className="page-container flex min-h-[70svh] flex-col items-center justify-center py-16 text-center"
    >
      <Link href="/" className="mb-10 text-2xl font-semibold tracking-widest text-navy">
        DWELL<span className="text-gold">.</span>
      </Link>
      <div className="flex size-20 items-center justify-center rounded-2xl bg-surface text-navy">
        <Icon size={38} strokeWidth={1.5} aria-hidden="true" />
      </div>
      <p className="mt-6 text-label font-medium text-muted">
        {label || (kind === 'error' ? 'Có lỗi xảy ra' : '404 · Không tìm thấy trang')}
      </p>
      <h1 className="mt-3 text-2xl font-semibold text-navy sm:text-3xl">{title}</h1>
      <p className="mt-4 max-w-lg text-body text-muted">{description}</p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        {actions}
        <Link href="/" className="button-outline">
          <House size={18} aria-hidden="true" />
          Về trang chủ
        </Link>
      </div>
    </main>
  );
}
