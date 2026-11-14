'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import type { AccessUser, PaginationMeta } from '@dwell/types';
import { accessRequest, invalidateAccessCache } from '@/lib/auth-session';
import { Alert } from '@/components/ui/Alert';
import { DataTable, Panel } from '@/components/ui/WorkspaceUI';
import { CreateCollaboratorDialog } from '@/features/admin/components/CreateCollaboratorDialog';

export function AdminCollaboratorDirectory() {
  const [users, setUsers] = useState<AccessUser[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>();
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [creating, setCreating] = useState(false);
  const reload = useCallback(() => {
    invalidateAccessCache();
    setLoading(true);
    setPage(1);
    setAttempt((value) => value + 1);
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({
      role: 'COLLABORATOR',
      page: String(page),
      limit: '10',
      q: search,
    });
    accessRequest<AccessUser[]>(`?${params}`, 'GET', undefined, { signal: controller.signal })
      .then((result) => {
        if (controller.signal.aborted) return;
        setUsers(result.data || []);
        setMeta(result.meta);
        setError('');
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted)
          setError(cause instanceof Error ? cause.message : 'Không tải được tài khoản CTV.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [page, search, attempt]);

  return (
    <Panel
      title="Tài khoản cộng tác viên"
      description="Chỉ Admin tạo và cấp tài khoản CTV. Cộng tác viên dùng tài khoản được cấp để đăng nhập."
    >
      <div className="flex flex-wrap items-center justify-between gap-3 p-4">
        <form
          className="flex min-w-0 flex-wrap gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            setLoading(true);
            setPage(1);
            setSearch(query.trim());
            setAttempt((value) => value + 1);
          }}
        >
          <input
            className="ws-input sm:!w-72"
            aria-label="Tìm tài khoản CTV"
            placeholder="Tên, email hoặc số điện thoại"
            value={query}
            maxLength={100}
            onChange={(event) => setQuery(event.target.value)}
          />
          <button className="ws-button" type="submit">
            Tìm kiếm
          </button>
        </form>
        <button className="ws-button ws-button-primary" onClick={() => setCreating(true)}>
          Tạo tài khoản CTV
        </button>
      </div>
      {loading ? (
        <p role="status" className="p-5 text-sm text-muted">
          Đang tải tài khoản…
        </p>
      ) : error ? (
        <div className="space-y-3 p-5">
          <Alert tone="error">{error}</Alert>
          <button className="ws-button" onClick={reload}>
            Thử lại
          </button>
        </div>
      ) : (
        <>
          <DataTable
            rows={users}
            rowKey={(user) => user.id}
            columns={[
              {
                key: 'name',
                label: 'Cộng tác viên',
                render: (user) => (
                  <Link className="ws-link" href={`/admin/users/${user.id}`}>
                    {user.fullName}
                  </Link>
                ),
              },
              { key: 'email', label: 'Email đăng nhập', render: (user) => user.email },
              { key: 'phone', label: 'Số điện thoại', render: (user) => user.phone },
              {
                key: 'status',
                label: 'Trạng thái',
                render: (user) => (user.disabledAt ? 'Đã khóa' : 'Đang hoạt động'),
              },
              {
                key: 'action',
                label: 'Quản lý',
                render: (user) => (
                  <Link className="ws-link" href={`/admin/users/${user.id}`}>
                    Chi tiết tài khoản
                  </Link>
                ),
              },
            ]}
          />
          {!users.length && (
            <p className="p-5 text-center text-sm text-muted">Không có tài khoản CTV phù hợp.</p>
          )}
          <div className="flex items-center justify-between gap-3 p-4 text-sm">
            <span>
              {meta?.total || 0} tài khoản · Trang {page}/{Math.max(1, meta?.totalPages || 1)}
            </span>
            <div className="flex gap-2">
              <button
                className="ws-button"
                disabled={page <= 1}
                onClick={() => {
                  setLoading(true);
                  setPage(page - 1);
                }}
              >
                Trước
              </button>
              <button
                className="ws-button"
                disabled={page >= (meta?.totalPages || 1)}
                onClick={() => {
                  setLoading(true);
                  setPage(page + 1);
                }}
              >
                Sau
              </button>
            </div>
          </div>
        </>
      )}
      {creating && (
        <CreateCollaboratorDialog onClose={() => setCreating(false)} onCreated={reload} />
      )}
    </Panel>
  );
}
