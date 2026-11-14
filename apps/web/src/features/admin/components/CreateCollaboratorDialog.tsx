'use client';

import { useState } from 'react';
import type { AccessUser, CreateCollaboratorRequest } from '@dwell/types';
import { accessRequest } from '@/lib/auth-session';
import { Alert } from '@/components/ui/Alert';
import { DialogSurface } from '@/components/ui/DialogSurface';
import { useToast } from '@/components/providers/ToastProvider';

export function CreateCollaboratorDialog({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: () => void;
}) {
  const { notify } = useToast();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [input, setInput] = useState<CreateCollaboratorRequest>({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    currentPassword: '',
    reason: '',
  });
  const close = () => {
    if (!pending) onClose();
  };
  return (
    <DialogSurface open onClose={close} labelledBy="create-collaborator-title">
      <form
        className="space-y-4 p-5 sm:p-6"
        onSubmit={async (event) => {
          event.preventDefault();
          if (pending) return;
          setPending(true);
          setError('');
          try {
            await accessRequest<AccessUser>('/collaborators', 'POST', input);
            notify({
              tone: 'success',
              message: 'Đã tạo tài khoản CTV. Hãy bàn giao thông tin đăng nhập cho cộng tác viên.',
            });
            onCreated();
            onClose();
          } catch (cause) {
            setError(cause instanceof Error ? cause.message : 'Không tạo được tài khoản CTV.');
          } finally {
            setPending(false);
          }
        }}
      >
        <h2 id="create-collaborator-title" className="text-lg font-semibold">
          Tạo tài khoản CTV
        </h2>
        <p className="text-sm leading-6 text-muted">
          Tài khoản được cấp quyền CTV ngay khi tạo. Bàn giao email và mật khẩu ban đầu qua kênh
          riêng; đề nghị CTV đổi mật khẩu sau khi đăng nhập.
        </p>
        <fieldset disabled={pending} className="space-y-4">
          {(
            [
              ['fullName', 'Họ và tên', 'text'],
              ['email', 'Email đăng nhập', 'email'],
              ['phone', 'Số điện thoại', 'tel'],
              ['password', 'Mật khẩu ban đầu cho CTV', 'password'],
              ['reason', 'Lý do cấp tài khoản', 'text'],
              ['currentPassword', 'Mật khẩu hiện tại của Admin', 'password'],
            ] as const
          ).map(([key, label, type]) => (
            <label key={key} className="block space-y-2 text-sm font-medium">
              <span>{label}</span>
              <input
                className="admin-input"
                aria-label={label}
                type={type}
                name={key}
                required
                value={input[key]}
                minLength={key === 'password' ? 15 : key === 'reason' ? 10 : 1}
                maxLength={
                  key === 'fullName'
                    ? 100
                    : key === 'email'
                      ? 254
                      : key === 'reason'
                        ? 500
                        : key === 'phone'
                          ? 10
                          : 128
                }
                pattern={key === 'phone' ? '0[0-9]{9}' : undefined}
                autoComplete={
                  key === 'password'
                    ? 'new-password'
                    : key === 'currentPassword'
                      ? 'current-password'
                      : 'off'
                }
                onChange={(event) =>
                  setInput((previous) => ({ ...previous, [key]: event.target.value }))
                }
              />
              {key === 'password' && (
                <span className="block text-xs font-normal text-muted">Từ 15 đến 128 ký tự.</span>
              )}
            </label>
          ))}
        </fieldset>
        {error && <Alert tone="error">{error}</Alert>}
        <div className="flex justify-end gap-2">
          <button type="button" className="admin-button" disabled={pending} onClick={close}>
            Hủy
          </button>
          <button type="submit" className="button-primary" disabled={pending}>
            {pending ? 'Đang tạo…' : 'Tạo và cấp tài khoản'}
          </button>
        </div>
      </form>
    </DialogSurface>
  );
}
