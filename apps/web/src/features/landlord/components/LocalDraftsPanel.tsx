'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { STEPS } from '../wizard/model';
import { useSession } from '@/lib/auth-session';
import {
  listLocalDrafts,
  removeNamedLocalDraft,
  type LocalDraftSummary,
} from '../local-listing-draft';

export function LocalDraftsPanel() {
  const { session } = useSession();
  const [drafts, setDrafts] = useState<LocalDraftSummary[]>([]);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!session) return;
    const refresh = () => {
      try {
        setDrafts(listLocalDrafts(localStorage, session.id));
      } catch {
        setError('Không đọc được nháp trên thiết bị.');
      }
    };
    refresh();
    window.addEventListener('storage', refresh);
    return () => window.removeEventListener('storage', refresh);
  }, [session]);
  if (!drafts.length && !error) return null;
  return (
    <section
      className="mt-4 rounded-xl border border-border bg-white p-3.5 sm:mt-6 sm:p-4"
      aria-label="Nháp trên thiết bị"
    >
      <h2 className="text-sm font-semibold text-navy sm:text-base">
        Nháp trên thiết bị · {drafts.length}
      </h2>
      <p className="mt-2 hidden text-sm text-muted sm:block">
        Chỉ mở khi bạn chọn nháp bên dưới. Ảnh/video đã tải được giữ trong nháp; tệp chưa tải cần
        chọn lại.
      </p>
      {error && (
        <p role="alert" className="mt-2 text-sm text-error">
          {error}
        </p>
      )}
      <ul className="mt-2 divide-y divide-border sm:mt-3">
        {drafts.map((draft) => (
          <li
            key={draft.id}
            className="flex flex-row items-center justify-between gap-2.5 py-2.5 sm:gap-3 sm:py-3.5"
          >
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-navy">{draft.title}</p>
              <p className="mt-0.5 text-caption text-muted sm:mt-1">
                {draft.kind === 'commercial'
                  ? 'Mặt bằng kinh doanh · 1 bước'
                  : `Bước ${draft.step || 1}/${STEPS.length}`}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              <Link
                className="inline-flex min-h-9 items-center justify-center rounded-lg border border-border px-3 text-xs font-medium text-navy transition-colors hover:border-navy hover:bg-surface sm:min-h-10 sm:px-3.5 sm:text-sm"
                href={
                  draft.kind === 'commercial'
                    ? `/landlord/listings/new?kind=commercial&draft=${encodeURIComponent(draft.id)}`
                    : `/landlord/listings/new?draft=${encodeURIComponent(draft.id)}&step=${draft.step || 1}`
                }
              >
                Mở nháp
              </Link>
              <button
                type="button"
                className="inline-flex min-h-9 items-center justify-center rounded-lg border border-error-border/70 px-2.5 text-xs font-medium text-error transition-colors hover:bg-error-soft sm:min-h-10 sm:px-3 sm:text-sm"
                aria-label={`Xóa nháp ${draft.title}`}
                onClick={() => {
                  if (!session) return;
                  try {
                    removeNamedLocalDraft(localStorage, session.id, draft.id);
                    setDrafts(listLocalDrafts(localStorage, session.id));
                  } catch {
                    setError('Không xóa được nháp trên thiết bị.');
                  }
                }}
              >
                Xóa nháp
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
