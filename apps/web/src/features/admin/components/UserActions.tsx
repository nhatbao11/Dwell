'use client';
import { useId, useState, type FormEvent } from 'react';
import { FieldError } from '@/components/ui/FieldError';
import { Alert } from '@/components/ui/Alert';
import { useToast } from '@/components/providers/ToastProvider';
import type { AdminUser } from '../types';
import { AdminDialog } from './AdminUI';
import { useAdmin } from './AdminProvider';

type Action = 'suspend' | 'activate' | 'verify' | 'reset_verification';
export function UserActions({ user, onClose }: { user: AdminUser; onClose: () => void }) {
  const id = useId();
  const { updateUser } = useAdmin();
  const { notify } = useToast();
  const [action, setAction] = useState<Action>(user.status === 'active' ? 'suspend' : 'activate');
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  function submit(event: FormEvent) {
    event.preventDefault();
    if (reason.trim().length < 10) {
      setError('Nhập lý do có ít nhất 10 ký tự để lưu vào lịch sử quản trị.');
      return;
    }
    updateUser(user.id, action, reason.trim());
    onClose();
    notify({ message: 'Đã cập nhật tài khoản trong bản mẫu.' });
  }
  return (
    <AdminDialog open onClose={onClose} title={`Thao tác với ${user.fullName}`}>
      <form onSubmit={submit} className="space-y-4">
        <Alert>Thay đổi chỉ áp dụng cho tài khoản mẫu và được ghi vào lịch sử quản trị.</Alert>
        <div>
          <label htmlFor={`${id}-action`} className="mb-1.5 block text-sm font-medium">
            Thao tác
          </label>
          <select
            id={`${id}-action`}
            value={action}
            onChange={(e) => setAction(e.target.value as Action)}
            className="admin-input"
          >
            <option value={user.status === 'active' ? 'suspend' : 'activate'}>
              {user.status === 'active' ? 'Tạm khóa tài khoản' : 'Mở khóa tài khoản'}
            </option>
            <option value={user.verification === 'verified' ? 'reset_verification' : 'verify'}>
              {user.verification === 'verified' ? 'Yêu cầu xác minh lại' : 'Đánh dấu đã xác minh'}
            </option>
          </select>
        </div>
        <div>
          <label htmlFor={`${id}-reason`} className="mb-1.5 block text-sm font-medium">
            Lý do thao tác <span className="text-red-700">*</span>
          </label>
          <textarea
            id={`${id}-reason`}
            rows={4}
            maxLength={1000}
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
              setError('');
            }}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? `${id}-error` : undefined}
            className="admin-input"
            placeholder="Ghi rõ lý do để các quản trị viên có thể theo dõi."
          />
          <FieldError id={`${id}-error`} message={error} />
        </div>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="admin-button">
            Hủy
          </button>
          <button type="submit" className="admin-button admin-button-primary">
            Xác nhận thay đổi
          </button>
        </div>
      </form>
    </AdminDialog>
  );
}
export function AddNote({ userId, onClose }: { userId: string; onClose: () => void }) {
  const id = useId();
  const { addNote } = useAdmin();
  const { notify } = useToast();
  const [body, setBody] = useState('');
  const [error, setError] = useState('');
  function submit(e: FormEvent) {
    e.preventDefault();
    if (body.trim().length < 10) {
      setError('Ghi chú cần ít nhất 10 ký tự.');
      return;
    }
    addNote(userId, body.trim());
    onClose();
    notify({ message: 'Đã thêm ghi chú nội bộ trong bản mẫu.' });
  }
  return (
    <AdminDialog open onClose={onClose} title="Thêm ghi chú hỗ trợ nội bộ">
      <form onSubmit={submit} className="space-y-4">
        <p className="text-sm text-muted">
          Ghi chú chỉ hiển thị trong khu vực quản trị. Không nhập mật khẩu hoặc thông tin thanh
          toán.
        </p>
        <label htmlFor={id} className="block text-sm font-medium">
          Nội dung ghi chú
        </label>
        <textarea
          id={id}
          rows={5}
          className="admin-input"
          maxLength={1000}
          value={body}
          onChange={(e) => {
            setBody(e.target.value);
            setError('');
          }}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
        />
        <FieldError id={`${id}-error`} message={error} />
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="admin-button">
            Hủy
          </button>
          <button type="submit" className="admin-button admin-button-primary">
            Lưu ghi chú
          </button>
        </div>
      </form>
    </AdminDialog>
  );
}
