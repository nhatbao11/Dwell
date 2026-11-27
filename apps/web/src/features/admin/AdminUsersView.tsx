'use client';
import { getErrorMessage } from '@/lib/errors';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { AccessUser, AccountSummary, PaginationMeta } from '@dwell/types';
import { accessRequest, invalidateAccessCache, useSession } from '@/lib/auth-session';
import { initials, ROLE_LABELS } from '@/lib/auth-navigation';
import { RoleBadges } from '@/components/session/RoleBadges';
import { Alert } from '@/components/ui/Alert';
import { useToast } from '@/components/providers/ToastProvider';
import {
  Search,
  RotateCcw,
  Users,
  House,
  KeyRound,
  CircleAlert,
  Download,
  X,
} from '@/components/ui/icons';
import {
  AccountStatus,
  DataTable,
  Pagination,
  StatCard,
  type AdminColumn,
} from './components/AdminUI';
import { UserManagementActions } from './components/UserManagementActions';
import { CreateCollaboratorDialog } from './components/CreateCollaboratorDialog';
import { ContactVerification } from './components/ContactVerification';
import { adminDate } from './config';
export function AdminUsersView() {
  const { session } = useSession();
  const { notify } = useToast();
  const [query, setQuery] = useState('');
  const [creatingCollaborator, setCreatingCollaborator] = useState(false);
  const [filter, setFilter] = useState({
    q: '',
    group: '',
    role: '',
    status: '',
    verification: '',
    sort: 'newest',
    page: 1,
  });
  const [users, setUsers] = useState<AccessUser[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>();
  const [summary, setSummary] = useState<AccountSummary>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const listAbort = useRef<AbortController | null>(null);
  const fetchList = useCallback(
    (signal?: AbortSignal) =>
      accessRequest<AccessUser[]>(
        `?${new URLSearchParams({ page: String(filter.page), limit: '6', ...(filter.q ? { q: filter.q } : {}), ...(filter.group ? { group: filter.group } : {}), ...(filter.role ? { role: filter.role } : {}), ...(filter.status ? { status: filter.status } : {}), ...(filter.verification ? { verification: filter.verification } : {}), sort: filter.sort })}`,
        'GET',
        undefined,
        signal ? { signal } : undefined,
      ),
    [filter],
  );
  const fetchSummary = useCallback(() => accessRequest<AccountSummary>('/summary'), []);
  const reload = useCallback(async () => {
    listAbort.current?.abort();
    const controller = new AbortController();
    listAbort.current = controller;
    invalidateAccessCache();
    fetchSummary()
      .then((res) => setSummary(res.data))
      .catch(() => undefined);
    try {
      const result = await fetchList(controller.signal);
      if (!controller.signal.aborted) {
        setUsers(result.data || []);
        setMeta(result.meta);
        setError('');
      }
    } catch (error) {
      if (!controller.signal.aborted)
        setError(error instanceof Error ? error.message : 'Không tải được tài khoản.');
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, [fetchList, fetchSummary]);
  useEffect(() => {
    let active = true;
    fetchSummary()
      .then((res) => {
        if (active) setSummary(res.data);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [fetchSummary]);
  useEffect(() => {
    listAbort.current?.abort();
    const controller = new AbortController();
    listAbort.current = controller;
    fetchList(controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) {
          setUsers(result.data || []);
          setMeta(result.meta);
          setError('');
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted)
          setError(error instanceof Error ? error.message : 'Không tải được tài khoản.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => {
      controller.abort();
    };
  }, [fetchList]);
  function updateFilter(change: Partial<typeof filter>) {
    setLoading(true);
    setFilter((current) => ({ ...current, ...change, page: change.page || 1 }));
  }
  const [exporting, setExporting] = useState(false);
  function reset() {
    setQuery('');
    updateFilter({ q: '', group: '', role: '', status: '', verification: '', sort: 'newest' });
  }
  async function exportCsv() {
    setExporting(true);
    try {
      const rows: AccessUser[] = [];
      let page = 1;
      let pages = 1;
      do {
        const params = new URLSearchParams({ page: String(page), limit: '50', sort: filter.sort });
        for (const key of ['q', 'group', 'role', 'status', 'verification'] as const)
          if (filter[key]) params.set(key, filter[key]);
        const result = await accessRequest<AccessUser[]>(`?${params}`);
        if ((result.meta?.total || 0) > 5000)
          throw new Error('Hãy thu hẹp bộ lọc còn tối đa 5.000 tài khoản để xuất.');
        rows.push(...(result.data || []));
        pages = result.meta?.totalPages || 1;
        page++;
      } while (page <= pages && rows.length <= 5000);
      const escape = (value: string) =>
        '"' + (/^[=+@-]/.test(value) ? "'" : '') + value.replace(/"/g, '""') + '"';
      const csv = [
        [
          'User ID',
          'Họ tên',
          'Email',
          'Điện thoại',
          'Vai trò',
          'Ngày tham gia',
          'Đăng nhập gần nhất',
          'Trạng thái',
        ],
        ...rows.map((u) => [
          u.id,
          u.fullName,
          u.email,
          u.phone,
          u.roles.map((r) => ROLE_LABELS[r] || r).join(' · '),
          adminDate(u.createdAt),
          adminDate(u.lastLoginAt, true),
          u.disabledAt ? 'Tạm khóa' : 'Đang hoạt động',
        ]),
      ];
      const url = URL.createObjectURL(
        new Blob(['\uFEFF' + csv.map((row) => row.map(escape).join(',')).join('\r\n')], {
          type: 'text/csv;charset=utf-8;',
        }),
      );
      const link = document.createElement('a');
      link.href = url;
      link.download = 'dwell-nguoi-dung.csv';
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      notify({
        tone: 'success',
        message: 'Đã xuất danh sách tài khoản.',
      });
    } catch (error) {
      notify({
        tone: 'error',
        message: getErrorMessage(error, 'Không xuất được danh sách.'),
      });
    } finally {
      setExporting(false);
    }
  }
  const columns: AdminColumn<AccessUser>[] = [
    {
      key: 'user',
      label: 'Người dùng',
      className: 'w-[28%]',
      render: (u) => (
        <Link href={`/admin/users/${u.id}`} className="flex items-center gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-info-soft text-xs font-semibold text-info">
            {initials(u.fullName)}
          </span>
          <span className="min-w-0">
            <span className="flex flex-wrap items-center gap-1.5 font-semibold">
              <span>{u.fullName}</span>
              <span className="rounded bg-surface px-1.5 py-0.5 font-mono text-[11px] font-medium text-navy">
                {u.id}
              </span>
              {u.id === session?.id && <span className="text-xs text-muted">(Bạn)</span>}
            </span>
            <span title={u.email} className="block max-w-48 truncate text-muted">
              {u.email}
            </span>
          </span>
        </Link>
      ),
    },
    { key: 'roles', label: 'Vai trò', render: (u) => <RoleBadges roles={u.roles} /> },
    { key: 'joined', label: 'Tham gia', render: (u) => adminDate(u.createdAt) },
    {
      key: 'activity',
      label: (
        <span title="Hiện ghi nhận lần đăng nhập gần nhất, chưa theo dõi mọi hoạt động">
          Hoạt động gần nhất
        </span>
      ),
      render: (u) => (
        <span>
          {adminDate(u.lastLoginAt, true)}
          <span className="block text-xs text-muted">
            {u.lastLoginAt ? 'Đăng nhập' : 'Chưa đăng nhập'}
          </span>
        </span>
      ),
    },
    {
      key: 'status',
      label: 'Trạng thái tài khoản',
      render: (u) => <AccountStatus value={u.disabledAt ? 'suspended' : 'active'} />,
    },
    { key: 'verification', label: 'Xác minh', render: (u) => <ContactVerification user={u} /> },
    {
      key: 'actions',
      label: 'Thao tác',
      className: 'whitespace-nowrap text-right',
      render: (u) => (
        <div className="flex items-center justify-end gap-2">
          <Link href={`/admin/users/${u.id}`} className="admin-button !min-h-8 !px-2 !py-1">
            Xem hồ sơ
          </Link>
          <UserManagementActions user={u} onChanged={reload} />
        </div>
      ),
    },
  ];
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3 sm:gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-[28px]">
            Quản lý người dùng
          </h1>
          <p className="mt-1 text-sm text-muted">
            Theo dõi tài khoản và hoạt động của người dùng trên DWELL.
          </p>
        </div>
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <button
            type="button"
            className="button-primary"
            onClick={() => setCreatingCollaborator(true)}
          >
            Tạo tài khoản CTV
          </button>
          <button
            type="button"
            className="admin-button admin-icon-button"
            disabled={loading}
            aria-label="Làm mới"
            title="Làm mới"
            onClick={() => {
              setLoading(true);
              void reload();
            }}
          >
            <RotateCcw size={15} className={loading ? 'animate-spin' : ''} />
          </button>
          <button
            type="button"
            onClick={() => void exportCsv()}
            disabled={exporting || loading}
            className="admin-button flex-1 sm:flex-initial"
          >
            <Download size={15} />
            {exporting ? 'Đang xuất…' : 'Xuất danh sách'}
          </button>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard
          label="Tổng tài khoản"
          value={summary?.total ?? '—'}
          note="User ID theo định dạng vai trò"
          icon={Users}
          onClick={reset}
        />
        <StatCard
          label="Bên đi thuê (TEN)"
          value={summary?.tenants ?? '—'}
          note="Mã định danh TEN001, TEN002…"
          icon={House}
          active={filter.role === 'TENANT'}
          onClick={() => {
            updateFilter({ role: 'TENANT' });
          }}
        />
        <StatCard
          label="Bên cho thuê (LOR)"
          value={summary?.landlords ?? '—'}
          note="Mã định danh LOR001, LOR002…"
          icon={KeyRound}
          active={filter.role === 'LANDLORD'}
          onClick={() => {
            updateFilter({ role: 'LANDLORD' });
          }}
        />
        <StatCard
          label="Tài khoản cần xem xét"
          value={summary?.needsReview ?? '—'}
          note="Chưa xác minh đủ email và điện thoại"
          icon={CircleAlert}
          active={filter.verification === 'needs_review'}
          onClick={() => {
            updateFilter({ verification: 'needs_review' });
          }}
        />
      </div>
      <section aria-label="Bộ lọc người dùng" className="admin-panel space-y-3 p-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative w-full flex-1 sm:self-end">
            <Search size={17} className="pointer-events-none absolute top-3.5 left-3 text-muted" />
            <input
              maxLength={100}
              aria-label="Tìm tài khoản"
              className="admin-input !pr-10 !pl-9"
              placeholder="Tìm theo User ID, tên, email hoặc số điện thoại…"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                updateFilter({ q: e.target.value.trim() });
              }}
            />
            {query && (
              <button
                type="button"
                aria-label="Xóa từ khóa tìm kiếm"
                className="absolute top-1/2 right-2 flex size-8 -translate-y-1/2 items-center justify-center rounded text-muted hover:bg-surface"
                onClick={() => {
                  setQuery('');
                  updateFilter({ q: '' });
                }}
              >
                <X size={16} />
              </button>
            )}
          </div>
          <label className="block min-w-0 text-xs font-medium text-muted sm:w-60 sm:shrink-0">
            Sắp xếp
            <span className="mt-1.5 block">
              {' '}
              <select
                aria-label="Sắp xếp người dùng"
                className="admin-input"
                value={filter.sort}
                onChange={(e) => {
                  updateFilter({ sort: e.target.value });
                }}
              >
                <option value="newest">Mới tham gia gần đây</option>
                <option value="oldest">Tham gia lâu nhất</option>
                <option value="active" disabled>
                  Hoạt động gần nhất (chưa hỗ trợ)
                </option>
              </select>
            </span>
          </label>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[1fr_1.1fr_1.1fr_1fr_auto]">
          <label className="block min-w-0 text-xs font-medium text-muted">
            Vai trò
            <span className="mt-1.5 block">
              {' '}
              <select
                aria-label="Lọc vai trò"
                className="admin-input"
                value={filter.role}
                onChange={(e) => {
                  updateFilter({ role: e.target.value });
                }}
              >
                <option value="">Tất cả vai trò</option>
                <option value={'TENANT'}>Đi thuê (TEN)</option>
                <option value={'LANDLORD'}>Cho thuê (LOR)</option>
                <option value="ADMIN">Nhân viên / Admin (EMP)</option>
                <option value="COLLABORATOR">Cộng tác viên (CTV)</option>
              </select>
            </span>
          </label>
          <label className="block min-w-0 text-xs font-medium text-muted">
            Trạng thái tài khoản
            <span className="mt-1.5 block">
              {' '}
              <select
                aria-label="Lọc trạng thái tài khoản"
                className="admin-input"
                value={filter.status}
                onChange={(e) => {
                  updateFilter({ status: e.target.value });
                }}
              >
                <option value="">Tất cả trạng thái</option>
                <option value="active">Đang hoạt động</option>
                <option value="disabled">Tạm khóa</option>
              </select>
            </span>
          </label>
          <label className="block min-w-0 text-xs font-medium text-muted">
            Xác minh liên hệ
            <span className="mt-1.5 block">
              {' '}
              <select
                aria-label="Lọc xác minh"
                className="admin-input"
                value={filter.verification}
                onChange={(e) => {
                  updateFilter({ verification: e.target.value });
                }}
              >
                <option value="">Tất cả xác minh</option>
                <option value="verified">Đã xác minh</option>
                <option value="partial">Xác minh một phần</option>
                <option value="unverified">Chưa xác minh</option>
                <option value="needs_review">Cần xem xét</option>
              </select>
            </span>
          </label>
          <label className="block min-w-0 text-xs font-medium text-muted">
            Nhóm tài khoản
            <span className="mt-1.5 block">
              {' '}
              <select
                aria-label="Lọc nhóm tài khoản"
                className="admin-input"
                value={filter.group}
                onChange={(e) => updateFilter({ group: e.target.value })}
              >
                <option value="">Tất cả nhóm</option>
                <option value="customer">Khách hàng</option>
                <option value="staff">Nội bộ</option>
              </select>
            </span>
          </label>
          <button
            type="button"
            className="admin-link self-end justify-self-start text-sm xl:justify-self-end"
            disabled={
              !query &&
              !filter.group &&
              !filter.role &&
              !filter.status &&
              !filter.verification &&
              filter.sort === 'newest'
            }
            onClick={reset}
          >
            <RotateCcw size={14} />
            Xóa bộ lọc
          </button>
        </div>
      </section>
      {error && (
        <Alert tone="error">
          <span className="inline-flex flex-wrap items-center gap-2">
            <span>{error}</span>
            <button
              type="button"
              onClick={() => void reload()}
              aria-label="Tải lại"
              title="Tải lại"
              className="inline-flex size-7 items-center justify-center rounded-md border border-current/25 bg-white/80 transition-colors hover:bg-white"
            >
              <RotateCcw size={13} />
            </button>
          </span>
        </Alert>
      )}
      <section aria-label="Danh sách người dùng" aria-busy={loading} className="admin-panel">
        <div className="flex min-h-12 flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3 text-sm">
          <span className="font-semibold">
            Danh sách người dùng{' '}
            <span className="font-normal text-muted">({meta?.total ?? '—'})</span>
          </span>
          <span role="status" aria-live="polite" className="text-xs text-muted">
            {loading ? 'Đang cập nhật…' : 'Chọn Xem hồ sơ hoặc dấu ⋯ để quản lý'}
          </span>
        </div>
        {loading && !meta ? (
          <p role="status" className="p-6 text-sm text-muted">
            Đang tải tài khoản…
          </p>
        ) : (
          !error && (
            <div className={loading ? 'pointer-events-none opacity-60' : ''} inert={loading}>
              <DataTable
                rows={users}
                columns={columns}
                rowKey={(u) => u.id}
                minWidth="min-w-[1000px]"
                emptyTitle="Không tìm thấy người dùng"
              />
              <Pagination
                page={filter.page}
                pages={Math.max(1, meta?.totalPages || 0)}
                total={meta?.total || 0}
                size={6}
                onChange={(page) => updateFilter({ page })}
                noun="tài khoản"
              />
            </div>
          )
        )}
      </section>
      {creatingCollaborator && (
        <CreateCollaboratorDialog
          onClose={() => setCreatingCollaborator(false)}
          onCreated={() => void reload()}
        />
      )}
    </div>
  );
}
