'use client';
import Link from 'next/link';
import { useState } from 'react';
import {
  Users,
  House,
  KeyRound,
  CircleAlert,
  Search,
  RotateCcw,
  Download,
  Ellipsis,
} from '@/components/ui/icons';
import { UserRole } from '@dwell/types';
import { useToast } from '@/components/providers/ToastProvider';
import { useAdmin } from './components/AdminProvider';
import {
  AccountStatus,
  DataTable,
  Pagination,
  StatCard,
  VerificationBadge,
  usePage,
  type AdminColumn,
} from './components/AdminUI';
import { UserActions } from './components/UserActions';
import { adminDate, normalizeSearch, roleLabel } from './config';
import type { AdminUser } from './types';

export function AdminUsersView() {
  const { users } = useAdmin();
  const { notify } = useToast();
  const [query, setQuery] = useState('');
  const [role, setRole] = useState('all');
  const [status, setStatus] = useState('all');
  const [verification, setVerification] = useState('all');
  const [sort, setSort] = useState('newest');
  const [actionUser, setActionUser] = useState<string | null>(null);
  const filtered = users
    .filter(
      (u) =>
        normalizeSearch([u.id, u.fullName, u.email, u.phone].join(' ')).includes(
          normalizeSearch(query),
        ) &&
        (role === 'all' ||
          (role === 'both' &&
            u.roles.includes(UserRole.TENANT) &&
            u.roles.includes(UserRole.LANDLORD)) ||
          u.roles.includes(role as UserRole)) &&
        (status === 'all' || u.status === status) &&
        (verification === 'all' ||
          (verification === 'needs_review' && u.verification !== 'verified') ||
          u.verification === verification),
    )
    .sort((a, b) =>
      sort === 'oldest'
        ? a.joinedAt.localeCompare(b.joinedAt)
        : sort === 'active'
          ? (b.lastActiveAt || '').localeCompare(a.lastActiveAt || '')
          : b.joinedAt.localeCompare(a.joinedAt),
    );
  const pagination = usePage(filtered, 6);
  const resetPage = () => pagination.setPage(1);
  const selected = users.find((u) => u.id === actionUser);
  function reset() {
    setQuery('');
    setRole('all');
    setStatus('all');
    setVerification('all');
    setSort('newest');
    resetPage();
  }
  function exportCsv() {
    const escape = (s: string) => `"${(/^[=+@-]/.test(s) ? "'" : '') + s.replace(/"/g, '""')}"`;
    const rows = [
      ['User ID', 'Họ tên', 'Vai trò', 'Email rút gọn', 'Điện thoại rút gọn', 'Trạng thái'],
      ...filtered.map((u) => [
        u.id,
        u.fullName,
        roleLabel(u.roles),
        u.email,
        u.phone,
        u.status === 'active' ? 'Đang hoạt động' : 'Tạm khóa',
      ]),
    ];
    const blob = new Blob(['\uFEFF' + rows.map((r) => r.map(escape).join(',')).join('\r\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'dwell-nguoi-dung-mau.csv';
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify({ message: `Đã xuất ${filtered.length} tài khoản mẫu theo bộ lọc hiện tại.` });
  }
  const columns: AdminColumn<AdminUser>[] = [
    {
      key: 'user',
      label: 'Người dùng',
      className: 'w-[28%]',
      render: (u) => (
        <Link href={`/admin/users/${u.id}`} className="flex items-center gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-info-soft text-xs font-semibold text-info">
            {u.initials}
          </span>
          <span>
            <span className="block font-semibold">{u.fullName}</span>
            <span className="block text-muted">{u.id}</span>
          </span>
        </Link>
      ),
    },
    { key: 'role', label: 'Vai trò', render: (u) => roleLabel(u.roles) },
    { key: 'joined', label: 'Tham gia', render: (u) => adminDate(u.joinedAt) },
    {
      key: 'activity',
      label: 'Hoạt động gần nhất',
      render: (u) => (
        <span className={u.lastActiveAt ? '' : 'text-muted'}>
          {adminDate(u.lastActiveAt, true)}
        </span>
      ),
    },
    {
      key: 'status',
      label: 'Trạng thái tài khoản',
      render: (u) => <AccountStatus value={u.status} />,
    },
    {
      key: 'verification',
      label: 'Xác minh',
      render: (u) => <VerificationBadge value={u.verification} />,
    },
    {
      key: 'actions',
      label: 'Thao tác',
      className: 'whitespace-nowrap text-right',
      render: (u) => (
        <div className="flex items-center justify-end gap-2">
          <Link href={`/admin/users/${u.id}`} className="admin-button !min-h-8 !px-2 !py-1">
            Xem hồ sơ
          </Link>
          <button
            type="button"
            aria-label={`Thao tác với ${u.fullName}`}
            className="admin-page"
            onClick={() => setActionUser(u.id)}
          >
            <Ellipsis size={17} />
          </button>
        </div>
      ),
    },
  ];
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-[28px]">
            Quản lý người dùng
          </h1>
          <p className="mt-1 text-sm text-muted">
            Theo dõi tài khoản và hoạt động của người dùng trên DWELL.
          </p>
        </div>
        <button type="button" onClick={exportCsv} className="admin-button">
          <Download size={15} />
          Xuất danh sách
        </button>
      </div>
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard
          label="Tổng tài khoản"
          value={users.length}
          note="User ID duy nhất"
          icon={Users}
          onClick={reset}
        />
        <StatCard
          label="Có vai trò đi thuê"
          value={users.filter((u) => u.roles.includes(UserRole.TENANT)).length}
          note="Bao gồm tài khoản có cả hai vai trò"
          icon={House}
          active={role === UserRole.TENANT}
          onClick={() => {
            setRole(UserRole.TENANT);
            resetPage();
          }}
        />
        <StatCard
          label="Có vai trò cho thuê"
          value={users.filter((u) => u.roles.includes(UserRole.LANDLORD)).length}
          note="Bao gồm tài khoản có cả hai vai trò"
          icon={KeyRound}
          active={role === UserRole.LANDLORD}
          onClick={() => {
            setRole(UserRole.LANDLORD);
            resetPage();
          }}
        />
        <StatCard
          label="Tài khoản cần xem xét"
          value={users.filter((u) => u.verification !== 'verified').length}
          note="Chờ xác minh hoặc chưa xác minh"
          icon={CircleAlert}
          active={verification === 'needs_review'}
          onClick={() => {
            setVerification('needs_review');
            resetPage();
          }}
        />
      </div>
      <section aria-label="Bộ lọc người dùng" className="admin-panel space-y-3 p-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search size={17} className="absolute top-3.5 left-3 text-muted" />
            <input
              aria-label="Tìm người dùng"
              className="admin-input !pl-9"
              placeholder="Tìm theo User ID, tên, email hoặc số điện thoại…"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                resetPage();
              }}
            />
          </div>
          <select
            aria-label="Sắp xếp người dùng"
            className="admin-input sm:!w-60"
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              resetPage();
            }}
          >
            <option value="newest">Mới tham gia gần đây</option>
            <option value="oldest">Tham gia lâu nhất</option>
            <option value="active">Hoạt động gần nhất</option>
          </select>
        </div>
        <div className="flex flex-wrap gap-3">
          <select
            aria-label="Lọc vai trò"
            className="admin-input sm:!w-48"
            value={role}
            onChange={(e) => {
              setRole(e.target.value);
              resetPage();
            }}
          >
            <option value="all">Tất cả vai trò</option>
            <option value={UserRole.TENANT}>Đi thuê</option>
            <option value={UserRole.LANDLORD}>Cho thuê</option>
            <option value="both">Cả hai vai trò</option>
          </select>
          <select
            aria-label="Lọc trạng thái tài khoản"
            className="admin-input sm:!w-52"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              resetPage();
            }}
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="active">Đang hoạt động</option>
            <option value="suspended">Tạm khóa</option>
          </select>
          <select
            aria-label="Lọc xác minh"
            className="admin-input sm:!w-48"
            value={verification}
            onChange={(e) => {
              setVerification(e.target.value);
              resetPage();
            }}
          >
            <option value="all">Tất cả xác minh</option>
            <option value="verified">Đã xác minh</option>
            <option value="pending">Chờ xác minh</option>
            <option value="unverified">Chưa xác minh</option>
            <option value="needs_review">Cần xem xét</option>
          </select>
          <button type="button" className="admin-link ml-auto text-sm" onClick={reset}>
            <RotateCcw size={14} />
            Xóa bộ lọc
          </button>
        </div>
      </section>
      <section aria-label="Danh sách người dùng" className="admin-panel">
        <DataTable
          rows={pagination.rows}
          columns={columns}
          rowKey={(u) => u.id}
          minWidth="min-w-[1000px]"
          emptyTitle="Không tìm thấy người dùng"
        />
        <Pagination {...pagination} onChange={pagination.setPage} noun="tài khoản" />
      </section>

      {selected && (
        <UserActions key={selected.id} user={selected} onClose={() => setActionUser(null)} />
      )}
    </div>
  );
}
