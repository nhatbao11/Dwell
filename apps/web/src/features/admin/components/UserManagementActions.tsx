'use client';
import { getErrorMessage } from '@/lib/errors';
import { useId, useRef, useState, type FormEvent } from 'react';
import type {
  AccessUser,
  ChangeRoleRequest,
  ChangeRoleResult,
  PaginationMeta,
  RoleAuditEntry,
} from '@dwell/types';
import { accessRequest, refreshSession, useSession } from '@/lib/auth-session';
import { ROLE_LABELS } from '@/lib/auth-navigation';
import { RoleBadges } from '@/components/session/RoleBadges';
import { Alert } from '@/components/ui/Alert';
import { useToast } from '@/components/providers/ToastProvider';
import {
  Ellipsis,
  ShieldCheck,
  LockKeyhole,
  LogOut,
  History,
  ChevronRight,
} from '@/components/ui/icons';
import { AdminDialog, Badge, Pagination } from './AdminUI';
const staff = (user: AccessUser) =>
  user.roles.some((role) => ['ADMIN', 'COLLABORATOR'].includes(role));
const date = (value?: string | null) =>
  value ? new Date(value).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' }) : 'Chưa có';
const auditLabels = {
  GRANT: 'Cấp vai trò',
  REVOKE: 'Thu hồi vai trò',
  BOOTSTRAP_ADMIN: 'Khởi tạo Admin',
  LOCK: 'Khóa tài khoản',
  UNLOCK: 'Mở khóa tài khoản',
  REVOKE_SESSIONS: 'Thu hồi phiên đăng nhập',
};
type Action = 'role' | 'status' | 'sessions';

export function UserManagementActions({
  user,
  onChanged,
  label = false,
}: {
  user: AccessUser;
  onChanged: () => void | Promise<void>;
  label?: boolean;
}) {
  const formId = useId();
  const { session } = useSession();
  const { notify } = useToast();
  const [menu, setMenu] = useState(false);
  const [selected, setSelected] = useState<AccessUser>();
  const [action, setAction] = useState<Action>('role');
  const [role, setRole] = useState<'ADMIN' | 'COLLABORATOR'>('COLLABORATOR');
  const [reason, setReason] = useState('');
  const [password, setPassword] = useState('');
  const [email, setEmail] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [pending, setPending] = useState(false);
  const [history, setHistory] = useState<{
    user: AccessUser;
    entries: RoleAuditEntry[];
    meta?: PaginationMeta;
  }>();
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState('');
  const historyId = useRef(0);
  function choose(user: AccessUser, kind: Action) {
    setSelected(user);
    setAction(kind);
    setRole(user.roles.includes('ADMIN') ? 'ADMIN' : 'COLLABORATOR');
    setReason('');
    setPassword('');
    setEmail('');
    setConfirmed(false);
  }
  function close() {
    if (!pending) {
      setSelected(undefined);
      setPassword('');
    }
  }
  async function showHistory(user: AccessUser, page = 1) {
    const id = ++historyId.current;
    setHistory({ user, entries: [] });
    setHistoryLoading(true);
    setHistoryError('');
    try {
      const result = await accessRequest<RoleAuditEntry[]>(
        `/${user.id}/history?page=${page}&limit=10`,
      );
      if (id === historyId.current)
        setHistory({ user, entries: result.data || [], meta: result.meta });
    } catch (error) {
      if (id === historyId.current)
        setHistoryError(error instanceof Error ? error.message : 'Không tải được lịch sử.');
    } finally {
      if (id === historyId.current) setHistoryLoading(false);
    }
  }
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!selected || pending) return;
    setPending(true);
    try {
      const body: ChangeRoleRequest = {
        reason: reason.trim(),
        currentPassword: password,
        ...(action === 'role' && !staff(selected) ? { confirmEmail: email.trim() } : {}),
      };
      if (action === 'role') {
        const res = await accessRequest<ChangeRoleResult>(
          `/${selected.id}/roles/${role}`,
          'PUT',
          body,
        );
        if (
          res.data?.id &&
          res.data.id !== selected.id &&
          typeof window !== 'undefined' &&
          window.location.pathname === `/admin/users/${selected.id}`
        ) {
          window.location.replace(`/admin/users/${res.data.id}`);
          return;
        }
      } else if (action === 'status')
        await accessRequest(`/${selected.id}/status`, 'PATCH', {
          ...body,
          disabled: !selected.disabledAt,
        });
      else await accessRequest(`/${selected.id}/revoke-sessions`, 'POST', body);
      setSelected(undefined);
      notify({
        tone: 'success',
        message:
          action === 'role'
            ? 'Đã đổi vai trò. Cần đăng nhập lại.'
            : action === 'status'
              ? selected.disabledAt
                ? 'Đã mở khóa tài khoản.'
                : 'Đã khóa tài khoản và các phiên.'
              : 'Đã thu hồi phiên đăng nhập.',
      });
      await onChanged();
      await refreshSession();
    } catch (error) {
      notify({
        tone: 'error',
        message: getErrorMessage(error, 'Không thực hiện được thao tác.'),
      });
    } finally {
      setPassword('');
      setPending(false);
    }
  }
  const blocked =
    Boolean(selected && session && selected.id === session.id) &&
    ((action === 'status' && !selected?.disabledAt) || (action === 'role' && role !== 'ADMIN'));
  const unchanged = action === 'role' && selected?.roles.length === 1 && selected.roles[0] === role;
  return (
    <>
      <button
        type="button"
        className={label ? 'admin-button' : 'admin-page !size-10'}
        aria-label={`Thao tác với ${user.fullName}`}
        aria-haspopup="dialog"
        title="Mở các thao tác quản lý tài khoản"
        onClick={() => setMenu(true)}
      >
        {label && 'Thao tác'}
        <Ellipsis size={17} />
      </button>
      <AdminDialog open={menu} onClose={() => setMenu(false)} title={`Thao tác · ${user.fullName}`}>
        <div className="grid gap-2">
          {(
            [
              [
                'role',
                'Quản lý vai trò',
                ShieldCheck,
                staff(user)
                  ? 'Đổi vai trò Admin hoặc cộng tác viên'
                  : 'Chuyển tài khoản khách hàng sang nhân sự nội bộ',
              ],
              [
                'status',
                user.disabledAt ? 'Mở khóa tài khoản' : 'Khóa tài khoản',
                LockKeyhole,
                user.disabledAt
                  ? 'Cho phép tài khoản đăng nhập trở lại'
                  : 'Ngừng truy cập và đăng xuất khỏi mọi thiết bị',
              ],
              [
                'sessions',
                'Thu hồi phiên đăng nhập',
                LogOut,
                'Đăng xuất khỏi mọi thiết bị, vẫn giữ tài khoản hoạt động',
              ],
            ] as const
          ).map(([kind, title, Icon, description]) => (
            <button
              key={kind}
              type="button"
              className="admin-button !h-auto !justify-start !gap-3 !px-4 !py-3 text-left"
              aria-label={title}
              onClick={() => {
                setMenu(false);
                choose(user, kind);
              }}
            >
              <Icon
                size={18}
                className={
                  kind === 'status' && !user.disabledAt
                    ? 'shrink-0 text-error'
                    : 'shrink-0 text-muted'
                }
              />
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{title}</span>
                <span className="mt-1 block text-xs font-normal leading-5 text-muted">
                  {description}
                </span>
              </span>
              <ChevronRight size={16} className="shrink-0 text-muted" />
            </button>
          ))}
          <button
            type="button"
            className="admin-button justify-start"
            onClick={() => {
              setMenu(false);
              void showHistory(user);
            }}
          >
            <History size={18} className="text-muted" />
            Lịch sử quản trị
          </button>
        </div>
      </AdminDialog>
      <AdminDialog
        open={Boolean(selected)}
        onClose={close}
        title={
          action === 'role'
            ? 'Quản lý vai trò'
            : action === 'status'
              ? selected?.disabledAt
                ? 'Mở khóa tài khoản'
                : 'Khóa tài khoản'
              : 'Thu hồi phiên đăng nhập'
        }
      >
        {selected && (
          <form onSubmit={submit} className="space-y-4">
            <div className="rounded-lg border border-border bg-surface p-4">
              <p className="font-semibold">{selected.fullName}</p>
              <p className="my-2 break-words text-sm text-muted">{selected.email}</p>
              <RoleBadges roles={selected.roles} />
            </div>
            {action === 'role' && (
              <>
                <label className="block text-sm font-medium" htmlFor={`${formId}-managed-role`}>
                  Vai trò nội bộ
                </label>
                <select
                  id={`${formId}-managed-role`}
                  className="admin-input"
                  value={role}
                  onChange={(event) => {
                    setRole(event.target.value as 'ADMIN' | 'COLLABORATOR');
                    setPassword('');
                    setConfirmed(false);
                  }}
                  disabled={pending}
                >
                  <option value="ADMIN">Admin</option>
                  <option value="COLLABORATOR">Cộng tác viên</option>
                </select>
                <Alert tone={staff(selected) ? 'info' : 'warning'}>
                  {staff(selected)
                    ? 'Thay đổi vai trò nội bộ sẽ cập nhật quyền hạn và thu hồi mọi phiên đăng nhập.'
                    : 'Chuyển sang tài khoản nội bộ sẽ thu hồi quyền thuê/cho thuê và đăng xuất khỏi mọi thiết bị.'}
                </Alert>
                {!staff(selected) && (
                  <div>
                    <label
                      className="mb-2 block text-sm font-medium"
                      htmlFor={`${formId}-confirm-email`}
                    >
                      Nhập lại email tài khoản để xác nhận chuyển sang nội bộ
                    </label>
                    <input
                      id={`${formId}-confirm-email`}
                      type="email"
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      required
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      className="admin-input"
                      disabled={pending}
                    />
                  </div>
                )}
              </>
            )}
            {action === 'status' && (
              <Alert tone="info">
                {selected.disabledAt
                  ? 'Mở khóa cho phép tài khoản đăng nhập trở lại.'
                  : 'Khóa tài khoản sẽ chặn đăng nhập và đăng xuất khỏi mọi thiết bị.'}
              </Alert>
            )}
            {action === 'sessions' && (
              <Alert tone="info">
                Người dùng sẽ bị đăng xuất khỏi mọi thiết bị và cần đăng nhập lại.
              </Alert>
            )}
            {unchanged && (
              <Alert tone="info">
                Tài khoản đã có vai trò này. Chọn vai trò khác nếu cần thay đổi.
              </Alert>
            )}
            {blocked && (
              <Alert tone="warning">Không thể tự khóa hoặc tự hạ vai trò Admin của mình.</Alert>
            )}
            <div>
              <label htmlFor={`${formId}-action-reason`} className="mb-2 block text-sm font-medium">
                Lý do thay đổi (10–500 ký tự)
              </label>
              <textarea
                id={`${formId}-action-reason`}
                minLength={10}
                maxLength={500}
                required
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                className="admin-input min-h-24"
                disabled={pending}
              />
            </div>
            <div>
              <label
                htmlFor={`${formId}-action-password`}
                className="mb-2 block text-sm font-medium"
              >
                Mật khẩu hiện tại của bạn
              </label>
              <input
                id={`${formId}-action-password`}
                type="password"
                autoComplete="current-password"
                maxLength={128}
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="admin-input"
                disabled={pending}
              />
            </div>
            <label className="flex items-start gap-2 text-sm">
              <input
                type="checkbox"
                className="mt-1 shrink-0"
                checked={confirmed}
                onChange={(event) => setConfirmed(event.target.checked)}
                disabled={pending}
              />
              <span>Tôi xác nhận thao tác với tài khoản này.</span>
            </label>
            <div className="flex justify-end gap-2 border-t border-border pt-4">
              <button type="button" className="admin-button" disabled={pending} onClick={close}>
                Hủy
              </button>
              <button
                type="submit"
                className="admin-button admin-button-primary"
                disabled={
                  pending ||
                  blocked ||
                  unchanged ||
                  !confirmed ||
                  !password ||
                  reason.trim().length < 10 ||
                  (action === 'role' &&
                    !staff(selected) &&
                    email.trim().toLowerCase() !== selected.email.toLowerCase())
                }
              >
                {pending ? 'Đang lưu…' : 'Xác nhận thay đổi'}
              </button>
            </div>
          </form>
        )}
      </AdminDialog>
      <AdminDialog
        open={Boolean(history)}
        onClose={() => {
          historyId.current++;
          setHistory(undefined);
        }}
        title={`Lịch sử quản trị${history ? ' · ' + history.user.fullName : ''}`}
      >
        {historyError && <Alert tone="error">{historyError}</Alert>}
        {historyLoading ? (
          <p role="status" className="py-6 text-sm text-muted">
            Đang tải lịch sử…
          </p>
        ) : (
          history && (
            <>
              <ul className="divide-y divide-border">
                {history.entries.map((entry) => (
                  <li key={entry.id} className="space-y-2 py-4 text-sm">
                    <div className="flex flex-wrap gap-2">
                      <Badge
                        tone={['LOCK', 'REVOKE'].includes(entry.action) ? 'warning' : 'success'}
                      >
                        {auditLabels[entry.action]}
                      </Badge>
                      {entry.roleCode && (
                        <span className="font-medium">
                          {ROLE_LABELS[entry.roleCode] || entry.roleCode}
                        </span>
                      )}
                    </div>
                    <p className="break-words">{entry.reason}</p>
                    <p className="text-xs text-muted">
                      {entry.actor?.fullName || 'Hệ thống / lệnh nội bộ'} · {date(entry.createdAt)}
                    </p>
                  </li>
                ))}
              </ul>
              {!history.entries.length && (
                <p className="py-6 text-sm text-muted">Chưa có lịch sử quản trị.</p>
              )}
              <Pagination
                page={history.meta?.page || 1}
                pages={Math.max(1, history.meta?.totalPages || 0)}
                total={history.meta?.total || 0}
                size={10}
                onChange={(page) => void showHistory(history.user, page)}
                noun="thay đổi"
              />
            </>
          )
        )}
      </AdminDialog>
    </>
  );
}
