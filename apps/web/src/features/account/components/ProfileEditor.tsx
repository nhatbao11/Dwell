'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Pencil } from '@/components/ui/icons';
import { DialogAction } from '@/components/ui/DialogAction';
import { Alert } from '@/components/ui/Alert';
import { useToast } from '@/components/providers/ToastProvider';
import { updateProfile } from '@/lib/auth-session';
import { isValidPhone, normalizePhone } from '@/features/auth/utils/validation';

export function ProfileEditor({
  initialName,
  initialPhone,
  email,
}: {
  initialName: string;
  initialPhone: string;
  email?: string;
}) {
  const { notify } = useToast();
  const [nameDraft, setNameDraft] = useState<string | null>(null);
  const [phoneDraft, setPhoneDraft] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [complete, setComplete] = useState(false);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, []);

  const fullName = nameDraft ?? initialName;
  const phone = phoneDraft ?? initialPhone;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const dialog = event.currentTarget.closest('dialog');
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    setComplete(false);

    const trimmedName = fullName.trim();
    if (trimmedName.length < 2) {
      setError('Nhập họ và tên, tối thiểu 2 ký tự.');
      return;
    }
    if (trimmedName.length > 100) {
      setError('Họ và tên không quá 100 ký tự.');
      return;
    }
    if (!isValidPhone(phone)) {
      setError('Nhập số điện thoại hợp lệ gồm 10 chữ số, ví dụ 0912 345 678.');
      return;
    }

    const normalizedPhone = normalizePhone(phone);
    if (trimmedName === initialName && normalizedPhone === normalizePhone(initialPhone)) {
      setError('Thông tin chưa có thay đổi.');
      return;
    }

    setError('');
    setPending(true);
    try {
      await updateProfile({
        fullName: trimmedName,
        phone: normalizedPhone,
      });
      setNameDraft(null);
      setPhoneDraft(null);
      setComplete(true);
      notify({
        id: 'profile-updated',
        tone: 'success',
        message: 'Đã cập nhật thông tin cá nhân.',
      });
      closeTimerRef.current = setTimeout(() => {
        setComplete(false);
        dialog?.close();
      }, 1200);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể cập nhật thông tin cá nhân.');
    } finally {
      setPending(false);
    }
  }

  return (
    <DialogAction
      title="Chỉnh sửa thông tin cá nhân"
      label={
        <>
          <Pencil size={15} />
          Chỉnh sửa
        </>
      }
      className="button-outline text-sm"
    >
      <form
        method="post"
        action="#"
        noValidate
        onSubmit={submit}
        onChange={() => {
          if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
          setError('');
          setComplete(false);
        }}
        className="space-y-4"
        aria-label="Chỉnh sửa thông tin cá nhân"
      >
        <div>
          <label htmlFor="account-full-name" className="block text-sm font-medium text-navy">
            Họ và tên
          </label>
          <input
            id="account-full-name"
            name="fullName"
            type="text"
            value={fullName}
            onChange={(e) => setNameDraft(e.target.value)}
            autoComplete="name"
            required
            maxLength={100}
            disabled={pending}
            className="auth-input mt-1.5"
            placeholder="Nguyễn Quốc Bảo"
          />
        </div>
        <div>
          <label htmlFor="account-phone" className="block text-sm font-medium text-navy">
            Số điện thoại
          </label>
          <input
            id="account-phone"
            name="phone"
            type="tel"
            inputMode="tel"
            value={phone}
            onChange={(e) => setPhoneDraft(e.target.value)}
            autoComplete="tel"
            required
            maxLength={15}
            disabled={pending}
            className="auth-input mt-1.5"
            placeholder="0912 345 678"
          />
          <p className="mt-1 text-caption text-muted">
            Số điện thoại dùng để liên hệ trên Dwell (10 chữ số bắt đầu bằng 0).
          </p>
        </div>
        {email && (
          <div>
            <label htmlFor="account-email-readonly" className="block text-sm font-medium text-navy">
              Email đăng nhập
            </label>
            <input
              id="account-email-readonly"
              type="email"
              value={email}
              disabled
              readOnly
              className="auth-input mt-1.5 cursor-not-allowed bg-surface text-muted"
            />
            <p className="mt-1 text-caption text-muted">
              Email dùng làm định danh đăng nhập cố định của tài khoản.
            </p>
          </div>
        )}
        {error && <Alert tone="error">{error}</Alert>}
        {complete && <Alert tone="success">Thông tin cá nhân đã được lưu thành công.</Alert>}
        <button type="submit" disabled={pending || complete} className="auth-submit">
          {pending ? 'Đang lưu thay đổi…' : 'Lưu thay đổi'}
        </button>
      </form>
    </DialogAction>
  );
}
