'use client';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { ArrowLeft, Copy, Plus } from '@/components/ui/icons';
import type { ManagedUserDetail, RoleAuditEntry, PaginationMeta } from '@dwell/types';
import { accessRequest } from '@/lib/auth-session';
import { initials } from '@/lib/auth-navigation';
import { RoleBadges } from '@/components/session/RoleBadges';
import { Alert } from '@/components/ui/Alert';
import { useToast } from '@/components/providers/ToastProvider';
import { UserManagementActions } from './components/UserManagementActions';
import { ContactVerification } from './components/ContactVerification';
import { UnconnectedUserActivity } from './components/UnconnectedUserActivity';
import {
  AccountStatus,
  DataTable,
  DetailRows,
  Panel,
  Pagination,
  type AdminColumn,
} from './components/AdminUI';

import { adminDate } from './config';

const tabs = [
  ['general', 'Thông tin chung'],
  ['tenant', 'Hoạt động đi thuê'],
  ['landlord', 'Hoạt động cho thuê'],
  ['conversations', 'Hội thoại & lịch hẹn'],
  ['history', 'Lịch sử quản trị'],
] as const;
type Tab = (typeof tabs)[number][0];
export function ManagedUserDetailView({ userId }: { userId: string }) {
  const [user, setUser] = useState<ManagedUserDetail>();
  const [error, setError] = useState('');
  const [history, setHistory] = useState<RoleAuditEntry[]>([]);
  const [historyMeta, setHistoryMeta] = useState<PaginationMeta>();
  const [historyError, setHistoryError] = useState('');
  const [historyLoading, setHistoryLoading] = useState(true);
  const [page, setPage] = useState(1);
  const reload = useCallback(async () => {
    const result = await accessRequest<ManagedUserDetail>(`/${userId}`);
    setUser(result.data);
  }, [userId]);
  useEffect(() => {
    let active = true;
    accessRequest<ManagedUserDetail>(`/${userId}`)
      .then((r) => {
        if (active) {
          setUser(r.data);
          setError('');
        }
      })
      .catch((e) => {
        if (active) setError(e instanceof Error ? e.message : 'Không tải được tài khoản.');
      });
    return () => {
      active = false;
    };
  }, [userId]);
  const { notify } = useToast();
  const [tab, setTab] = useState<Tab>('general');
  useEffect(() => {
    if (tab !== 'history') return;
    let active = true;
    accessRequest<RoleAuditEntry[]>(`/${userId}/history?page=${page}&limit=10`)
      .then((r) => {
        if (active) {
          setHistory(r.data || []);
          setHistoryMeta(r.meta);
        }
      })
      .catch((e) => {
        if (active) setHistoryError(e instanceof Error ? e.message : 'Không tải được lịch sử.');
      })
      .finally(() => {
        if (active) setHistoryLoading(false);
      });
    return () => {
      active = false;
    };
  }, [userId, tab, page]);
  function selectTab(value: Tab) {
    if (value === 'history' && tab !== 'history') {
      setHistoryLoading(true);
      setHistoryError('');
    }
    setTab(value);
  }
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  if (error)
    return (
      <Alert tone="error">
        {error}
        <Link href="/admin/users" className="ml-3 underline">
          Quay lại danh sách
        </Link>
      </Alert>
    );
  if (!user)
    return (
      <p role="status" className="py-6 text-muted">
        Đang tải tài khoản…
      </p>
    );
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
      selectTab(tabs[next][0]);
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
  const auditColumns: AdminColumn<RoleAuditEntry>[] = [
    { key: 'time', label: 'Thời gian', render: (e) => adminDate(e.createdAt, true) },
    {
      key: 'action',
      label: 'Thao tác',
      render: (e) => (
        <div className="font-medium">
          {
            {
              GRANT: 'Cấp vai trò',
              REVOKE: 'Thu hồi vai trò',
              BOOTSTRAP_ADMIN: 'Khởi tạo Admin',
              LOCK: 'Khóa tài khoản',
              UNLOCK: 'Mở khóa tài khoản',
              REVOKE_SESSIONS: 'Thu hồi phiên',
            }[e.action]
          }
        </div>
      ),
    },
    {
      key: 'detail',
      label: 'Nội dung / lý do',
      render: (e) => (
        <div className="max-w-lg break-words">
          {e.reason}
          {e.roleCode && <span className="mt-1 block text-muted">{e.roleCode}</span>}
        </div>
      ),
    },
    {
      key: 'author',
      label: 'Người thực hiện',
      render: (e) => e.actor?.fullName || 'Hệ thống / lệnh nội bộ',
    },
  ];
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm sm:gap-3">
        <p className="min-w-0 text-muted">
          <Link href="/admin/users" className="hover:underline">
            Quản lý người dùng
          </Link>
          <span className="mx-2 text-border">/</span>
          <span className="inline-block max-w-[180px] truncate align-bottom font-medium text-navy sm:max-w-none">
            {user.id}
          </span>
        </p>
        <Link href="/admin/users" className="admin-link shrink-0">
          <ArrowLeft size={14} />
          Quay lại danh sách
        </Link>
      </div>
      <section className="admin-panel p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3.5 sm:gap-4">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-info-soft text-base font-semibold text-info sm:size-14 sm:text-lg">
              {initials(user.fullName)}
            </span>
            <div className="min-w-0">
              <h1 className="text-lg font-semibold sm:text-2xl">{user.fullName}</h1>
              <div className="mt-1 flex items-center gap-1.5 break-all text-xs text-muted sm:gap-2 sm:text-sm">
                <span>{user.id}</span>
                <button
                  type="button"
                  onClick={copy}
                  className="admin-page shrink-0"
                  aria-label="Sao chép User ID"
                >
                  <Copy size={15} />
                </button>
              </div>
            </div>
          </div>
          <UserManagementActions user={user} onChanged={reload} label />
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-3.5 border-t border-border pt-4 sm:mt-5 sm:gap-4 lg:grid-cols-4">
          <div>
            <dt className="text-xs text-muted">Vai trò</dt>
            <dd className="mt-1 text-sm font-medium">
              <RoleBadges roles={user.roles} />
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted">Trạng thái tài khoản</dt>
            <dd className="mt-1">
              <AccountStatus value={user.disabledAt ? 'suspended' : 'active'} />
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted">Xác minh</dt>
            <dd className="mt-1">
              <ContactVerification user={user} />
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted">Ngày tham gia</dt>
            <dd className="mt-1 text-sm font-medium">{adminDate(user.createdAt)}</dd>
          </div>
        </dl>
      </section>
      <div
        role="tablist"
        aria-label="Thông tin người dùng"
        className="quick-areas flex overflow-x-auto border-b border-border"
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
            onClick={() => selectTab(value)}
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
              footer="Hoạt động gần nhất hiện lấy lần đăng nhập; chưa theo dõi toàn bộ hoạt động."
            >
              <DetailRows
                rows={[
                  ['User ID', user.id],
                  ['Họ và tên', user.fullName],
                  ['Email', user.email],
                  ['Số điện thoại', user.phone],
                  ['Ngày tạo tài khoản', adminDate(user.createdAt, true)],
                  ['Hoạt động gần nhất (đăng nhập)', adminDate(user.lastLoginAt, true)],
                  ['Phiên còn hiệu lực', String(user.activeSessions)],
                  [
                    'Xác minh email',
                    user.emailVerifiedAt ? adminDate(user.emailVerifiedAt, true) : 'Chưa xác minh',
                  ],
                  [
                    'Xác minh điện thoại',
                    user.phoneVerifiedAt ? adminDate(user.phoneVerifiedAt, true) : 'Chưa xác minh',
                  ],
                  ['Vai trò đang sử dụng', <RoleBadges key="roles" roles={user.roles} />],
                  [
                    'Trạng thái tài khoản',
                    <AccountStatus key="status" value={user.disabledAt ? 'suspended' : 'active'} />,
                  ],
                  [
                    'Trạng thái xác minh',
                    <div
                      key="verification"
                      className="flex flex-wrap items-center justify-end gap-2"
                    >
                      <ContactVerification user={user} />
                      {(user.emailVerifiedAt || user.phoneVerifiedAt) && (
                        <span className="text-muted">
                          {adminDate(user.emailVerifiedAt || user.phoneVerifiedAt)}
                        </span>
                      )}
                    </div>,
                  ],
                ]}
              />
            </Panel>
            <div className="space-y-4">
              <Panel
                title="Thông tin hồ sơ"
                footer="Số điện thoại lấy từ đăng ký. Hồ sơ mở rộng chưa khả dụng."
              >
                <DetailRows
                  rows={[
                    ['Tên hiển thị', 'Chưa khả dụng'],
                    ['Số điện thoại liên hệ', user.phone],
                    [
                      'Thành phố',
                      <span key="city" className="font-normal text-muted">
                        Chưa khả dụng
                      </span>,
                    ],
                    [
                      'Giới thiệu',
                      <span key="intro" className="font-normal text-muted">
                        Chưa khả dụng
                      </span>,
                    ],
                  ]}
                />
              </Panel>
              <Panel
                title="Ghi chú hỗ trợ nội bộ"
                action={
                  <button
                    type="button"
                    className="admin-link !min-h-6 text-sm disabled:cursor-not-allowed disabled:opacity-50"
                    disabled
                    title="Chức năng ghi chú nội bộ chưa khả dụng"
                  >
                    <Plus size={14} />
                    Thêm ghi chú
                  </button>
                }
                footer="Ghi chú chỉ hiển thị trong khu vực quản trị."
              >
                <div className="space-y-5 p-5">
                  <p className="text-sm text-muted">
                    Chức năng ghi chú hỗ trợ nội bộ chưa khả dụng.
                  </p>
                </div>
              </Panel>
            </div>
          </div>
        )}
        {tab === 'tenant' && <UnconnectedUserActivity kind="tenant" />}
        {tab === 'landlord' && <UnconnectedUserActivity kind="landlord" />}
        {tab === 'conversations' && <UnconnectedUserActivity kind="conversations" />}
        {tab === 'history' && (
          <Panel
            title="Lịch sử quản trị"
            description="Thay đổi vai trò, trạng thái và thu hồi phiên được ghi nhận từ API."
          >
            {historyError ? (
              <Alert tone="error">{historyError}</Alert>
            ) : historyLoading ? (
              <p role="status" className="p-5 text-sm text-muted">
                Đang tải lịch sử…
              </p>
            ) : (
              <>
                <DataTable rows={history} columns={auditColumns} rowKey={(e) => e.id} />
                <Pagination
                  page={page}
                  pages={Math.max(1, historyMeta?.totalPages || 0)}
                  size={10}
                  total={historyMeta?.total || 0}
                  onChange={(value) => {
                    if (value === page) return;
                    setHistoryLoading(true);
                    setHistoryError('');
                    setPage(value);
                  }}
                  noun="thay đổi"
                />
              </>
            )}
          </Panel>
        )}
      </div>
    </div>
  );
}
