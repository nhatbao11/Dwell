'use client';
import Link from 'next/link';
import { useRef, useState, type KeyboardEvent } from 'react';
import { ArrowLeft, Copy, Ellipsis, Plus } from '@/components/ui/icons';
import { UserRole } from '@dwell/types';
import { useToast } from '@/components/providers/ToastProvider';
import { EmptyState } from '@/components/ui/EmptyState';
import { useAdmin } from './components/AdminProvider';
import {
  AccountStatus,
  DataTable,
  DetailRows,
  Panel,
  VerificationBadge,
  type AdminColumn,
} from './components/AdminUI';
import { AddNote, UserActions } from './components/UserActions';
import { UserRentalActivity } from './components/UserRentalActivity';
import { UserLandlordActivity } from './components/UserLandlordActivity';
import { UserConversations } from './components/UserConversations';
import { adminDate, roleLabel } from './config';
import type { AdminAuditEntry } from './types';
const tabs = [
  ['general', 'Thông tin chung'],
  ['tenant', 'Hoạt động đi thuê'],
  ['landlord', 'Hoạt động cho thuê'],
  ['conversations', 'Hội thoại & lịch hẹn'],
  ['history', 'Lịch sử quản trị'],
] as const;
type Tab = (typeof tabs)[number][0];
export function AdminUserDetailView({ userId }: { userId: string }) {
  const { users, notes, audit } = useAdmin();
  const user = users.find((u) => u.id === userId);
  const { notify } = useToast();
  const [tab, setTab] = useState<Tab>('general');
  const [action, setAction] = useState(false);
  const [note, setNote] = useState(false);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  if (!user)
    return (
      <EmptyState
        title="Không tìm thấy người dùng"
        description="Quay lại danh sách để chọn một tài khoản mẫu khác."
      />
    );
  const userNotes = notes.filter((n) => n.userId === user.id);
  const history = audit.filter((e) => e.userId === user.id);
  function keyboard(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const key = event.key;
    const next =
      key === 'ArrowRight'
        ? (index + 1) % tabs.length
        : key === 'ArrowLeft'
          ? (index + tabs.length - 1) % tabs.length
          : key === 'Home'
            ? 0
            : key === 'End'
              ? tabs.length - 1
              : null;
    if (next !== null) {
      event.preventDefault();
      setTab(tabs[next][0]);
      tabRefs.current[next]?.focus();
    }
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(userId);
      notify({ message: 'Đã sao chép User ID.' });
    } catch {
      notify({ tone: 'warning', message: `Chưa thể sao chép tự động. User ID: ${userId}` });
    }
  }
  const auditColumns: AdminColumn<AdminAuditEntry>[] = [
    { key: 'time', label: 'Thời gian', render: (e) => adminDate(e.createdAt, true) },
    {
      key: 'action',
      label: 'Thao tác',
      render: (e) => <div className="font-medium">{e.action}</div>,
    },
    {
      key: 'detail',
      label: 'Nội dung / lý do',
      render: (e) => (
        <div className="max-w-lg break-words">
          {e.detail}
          {e.listingId && (
            <Link href={`/admin/moderation/${e.listingId}`} className="mt-1 block underline">
              {e.listingId}
            </Link>
          )}
        </div>
      ),
    },
    { key: 'author', label: 'Người thực hiện', render: (e) => e.author },
  ];
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
        <p className="text-muted">
          <Link href="/admin/users" className="hover:underline">
            Quản lý người dùng
          </Link>
          <span className="mx-2 text-border">/</span>
          <span className="font-medium text-navy">{user.id}</span>
        </p>
        <Link href="/admin/users" className="admin-link">
          <ArrowLeft size={14} />
          Quay lại danh sách
        </Link>
      </div>
      <section className="admin-panel p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-info-soft text-lg font-semibold text-info">
              {user.initials}
            </span>
            <div>
              <h1 className="text-xl font-semibold sm:text-2xl">{user.fullName}</h1>
              <div className="mt-1 flex items-center gap-2 text-sm text-muted">
                {user.id}
                <button
                  type="button"
                  onClick={copy}
                  className="admin-page"
                  aria-label="Sao chép User ID"
                >
                  <Copy size={15} />
                </button>
              </div>
            </div>
          </div>
          <button type="button" onClick={() => setAction(true)} className="admin-button">
            Thao tác
            <Ellipsis size={16} />
          </button>
        </div>
        <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-border pt-4 lg:grid-cols-4">
          <div>
            <dt className="text-xs text-muted">Vai trò</dt>
            <dd className="mt-1 text-sm font-medium">
              {user.roles.includes(UserRole.TENANT) && 'Bên đi thuê'}
              {user.roles.length === 2 && ' · '}
              {user.roles.includes(UserRole.LANDLORD) && 'Bên cho thuê'}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted">Trạng thái tài khoản</dt>
            <dd className="mt-1">
              <AccountStatus value={user.status} />
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted">Xác minh</dt>
            <dd className="mt-1">
              <VerificationBadge value={user.verification} />
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted">Ngày tham gia</dt>
            <dd className="mt-1 text-sm font-medium">{adminDate(user.joinedAt)}</dd>
          </div>
        </dl>
      </section>
      <div
        role="tablist"
        aria-label="Thông tin người dùng"
        className="flex overflow-x-auto border-b border-border"
      >
        {tabs.map(([value, label], i) => (
          <button
            type="button"
            key={value}
            id={`user-tab-${value}`}
            role="tab"
            aria-selected={tab === value}
            aria-controls="user-tab-panel"
            tabIndex={tab === value ? 0 : -1}
            ref={(element) => {
              tabRefs.current[i] = element;
            }}
            onKeyDown={(e) => keyboard(e, i)}
            onClick={() => setTab(value)}
            className={`min-h-12 shrink-0 border-b-2 px-3 text-sm ${tab === value ? 'border-gold font-semibold text-navy' : 'border-transparent text-muted hover:text-navy'}`}
          >
            {label}
          </button>
        ))}
      </div>
      <div id="user-tab-panel" role="tabpanel" aria-labelledby={`user-tab-${tab}`} tabIndex={0}>
        {tab === 'general' && (
          <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(290px,1fr)]">
            <Panel
              title="Thông tin tài khoản"
              footer="Email và số điện thoại hiển thị dạng rút gọn."
            >
              <DetailRows
                rows={[
                  ['User ID', user.id],
                  ['Họ và tên', user.fullName],
                  ['Email', user.email],
                  ['Số điện thoại', user.phone],
                  ['Ngày tạo tài khoản', adminDate(user.joinedAt, true)],
                  ['Hoạt động gần nhất', adminDate(user.lastActiveAt, true)],
                  [
                    'Vai trò đang sử dụng',
                    user.roles.includes(UserRole.TENANT) && user.roles.includes(UserRole.LANDLORD)
                      ? 'Bên đi thuê · Bên cho thuê'
                      : roleLabel(user.roles),
                  ],
                  ['Trạng thái tài khoản', <AccountStatus key="status" value={user.status} />],
                  [
                    'Trạng thái xác minh',
                    <div
                      key="verification"
                      className="flex flex-wrap items-center justify-end gap-2"
                    >
                      <VerificationBadge value={user.verification} />
                      {user.verifiedAt && (
                        <span className="text-muted">{adminDate(user.verifiedAt)}</span>
                      )}
                    </div>,
                  ],
                ]}
              />
            </Panel>
            <div className="space-y-4">
              <Panel
                title="Thông tin hồ sơ"
                footer="Chỉ gồm các trường người dùng đã khai báo khi đăng ký."
              >
                <DetailRows
                  rows={[
                    ['Tên hiển thị', user.displayName],
                    ['Số điện thoại liên hệ', user.phone],
                    [
                      'Thành phố',
                      user.city || (
                        <span key="city" className="font-normal text-muted">
                          Chưa cung cấp
                        </span>
                      ),
                    ],
                    [
                      'Giới thiệu',
                      user.introduction || (
                        <span key="intro" className="font-normal text-muted">
                          Chưa cung cấp
                        </span>
                      ),
                    ],
                  ]}
                />
              </Panel>
              <Panel
                title="Ghi chú hỗ trợ nội bộ"
                action={
                  <button
                    type="button"
                    className="admin-link !min-h-6 text-sm"
                    onClick={() => setNote(true)}
                  >
                    <Plus size={14} />
                    Thêm ghi chú
                  </button>
                }
                footer="Ghi chú chỉ hiển thị trong khu vực quản trị."
              >
                <div className="space-y-5 p-5">
                  {userNotes.length ? (
                    userNotes.map((n) => (
                      <article key={n.id}>
                        <p className="break-words text-sm leading-6">{n.body}</p>
                        <p className="mt-1 text-xs text-muted">
                          {n.author} · {adminDate(n.createdAt, true)}
                        </p>
                      </article>
                    ))
                  ) : (
                    <p className="text-sm text-muted">Chưa có ghi chú hỗ trợ cho tài khoản này.</p>
                  )}
                </div>
              </Panel>
            </div>
          </div>
        )}
        {tab === 'tenant' && <UserRentalActivity key={userId} user={user} />}
        {tab === 'landlord' && <UserLandlordActivity key={userId} user={user} />}
        {tab === 'conversations' && <UserConversations key={userId} user={user} />}
        {tab === 'history' && (
          <Panel
            title="Lịch sử quản trị"
            description="Các thay đổi và ghi chú được ghi nhận cho tài khoản trong bản mẫu."
          >
            <DataTable rows={history} columns={auditColumns} rowKey={(e) => e.id} />
          </Panel>
        )}
      </div>
      {action && <UserActions user={user} onClose={() => setAction(false)} />}{' '}
      {note && <AddNote userId={user.id} onClose={() => setNote(false)} />}
    </div>
  );
}
