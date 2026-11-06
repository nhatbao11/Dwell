'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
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
      className="mt-6 rounded-xl border border-border bg-white p-4"
      aria-label="Nháp trên thiết bị"
    >
      <h2 className="font-semibold text-navy">Nháp trên thiết bị · {drafts.length}</h2>
      <p className="mt-2 text-sm text-muted">
        Chỉ mở khi bạn chọn nháp bên dưới. Ảnh/video chưa gửi cần chọn lại.
      </p>
      {error && (
        <p role="alert" className="mt-2 text-sm text-error">
          {error}
        </p>
      )}
      <ul className="mt-3 divide-y divide-border">
        {drafts.map((draft) => (
          <li key={draft.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div>
              <p className="text-sm font-medium text-navy">{draft.title}</p>
              <p className="mt-1 text-caption text-muted">Đã lưu đến bước {draft.step || 1}/7</p>
            </div>
            <div className="flex gap-4">
              <Link
                className="text-link text-sm"
                href={`/landlord/listings/new?draft=${encodeURIComponent(draft.id)}&step=${draft.step || 1}`}
              >
                Mở nháp
              </Link>
              <button
                type="button"
                className="text-sm text-error"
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
