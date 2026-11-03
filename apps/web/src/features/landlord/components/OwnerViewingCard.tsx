'use client';

import { Alert } from '@/components/ui/Alert';
import { useState } from 'react';
import { AppointmentStatus } from '@dwell/types';
import { CalendarDays } from '@/components/ui/icons';
import { DialogAction } from '@/components/ui/DialogAction';
import { formatDate } from '@/lib/format';
import { useLandlord } from './LandlordProvider';
import type { LandlordThread } from '../types';
export function OwnerViewingCard({ thread }: { thread: LandlordThread }) {
  const { setThreads } = useLandlord();
  const [message, setMessage] = useState('');
  const viewing = thread.viewing;
  if (!viewing) return null;
  const cancelled = viewing.status === AppointmentStatus.CANCELLED;
  return (
    <section className="mx-auto my-5 max-w-md rounded-xl border border-border bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex gap-2 text-sm font-semibold text-navy">
          <CalendarDays size={17} />
          Đề xuất xem phòng
        </h3>
        <span
          className={`rounded-md px-2 py-1 text-caption ${cancelled ? 'bg-surface text-muted' : 'bg-warning-soft text-warning'}`}
        >
          {cancelled ? 'Đã hủy trong bản xem trước' : 'Chờ xác nhận'}
        </span>
      </div>
      <p className="mt-3 text-sm font-medium text-navy">
        {formatDate(viewing.scheduledAt)} ·{' '}
        {new Intl.DateTimeFormat('vi-VN', {
          hour: '2-digit',
          minute: '2-digit',
          timeZone: 'Asia/Ho_Chi_Minh',
        }).format(new Date(viewing.scheduledAt))}
      </p>
      <p className="mt-2 text-caption text-muted">
        Bạn đề xuất, người thuê chưa xác nhận. DWELL không xác nhận lịch cho hai bên. Lịch này là dữ
        liệu mẫu.
      </p>
      {!cancelled && (
        <DialogAction
          label="Hủy đề xuất"
          title="Hủy đề xuất trong bản xem trước?"
          className="text-link mt-3 text-sm text-error"
        >
          <p className="text-sm text-muted">
            Thay đổi chỉ áp dụng vào lịch mẫu trong phiên này, chưa thông báo đến người thuê.
          </p>
          <button
            type="button"
            className="button-solid mt-4"
            onClick={() => {
              setThreads((old) =>
                old.map((t) =>
                  t.id === thread.id
                    ? { ...t, viewing: { ...viewing, status: AppointmentStatus.CANCELLED } }
                    : t,
                ),
              );
              setMessage('Đã hủy lịch mẫu, chưa gửi thông báo thật.');
            }}
          >
            Xác nhận hủy lịch mẫu
          </button>
          {message && (
            <Alert tone="info" className="mt-3">
              {message}
            </Alert>
          )}
        </DialogAction>
      )}
    </section>
  );
}
