'use client';

import Link from 'next/link';
import { viewingAppointmentsHref } from '@/lib/routes';
import { useViewingRequests } from '../../hooks/useViewingRequests';
import { Alert } from '@/components/ui/Alert';

import { useId, useState, type FormEvent } from 'react';
import { CalendarDays, Info, Send, X } from '@/components/ui/icons';
import { DialogSurface } from '@/components/ui/DialogSurface';

export function ViewingRequestAction({
  roomTitle,
  ownerName,
  audience = 'tenant',
  roomId,
  conversationId,
}: {
  roomTitle: string;
  ownerName: string;
  audience?: 'tenant' | 'landlord';
  roomId?: string;
  conversationId?: string;
}) {
  const { propose } = useViewingRequests();
  const [createdId, setCreatedId] = useState('');
  const [open, setOpen] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [feedbackTone, setFeedbackTone] = useState<'info' | 'error'>('info');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('15:00');
  const [note, setNote] = useState('');
  const id = useId();
  // Local calendar date in Vietnam, including when the device uses another timezone.
  const today = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const proposedAt = new Date(`${date}T${time}:00+07:00`).getTime();
    if (!Number.isFinite(proposedAt) || proposedAt <= Date.now()) {
      setFeedbackTone('error');
      setFeedback('Chọn thời gian trong tương lai để đề xuất lịch xem phòng.');
      return;
    }
    if (audience === 'tenant' && roomId && conversationId) {
      const id = propose(
        roomId,
        ownerName,
        conversationId,
        new Date(proposedAt).toISOString(),
        note,
      );
      if (!id) {
        setFeedbackTone('error');
        setFeedback('Chưa thể tạo lịch mẫu. Vui lòng thử lại.');
        return;
      }
      setCreatedId(id);
      setFeedbackTone('info');
      setFeedback(
        'Đã lưu lịch xem mẫu ở trạng thái chờ xác nhận. Bạn có thể theo dõi trong Lịch xem phòng; chưa gửi đến chủ nhà.',
      );
      return;
    }
    setFeedbackTone('info');
    setFeedback(
      `Đề xuất đã sẵn sàng để xem trước. Bản dựng chưa gửi đến ${audience === 'landlord' ? 'người thuê' : 'người đăng'}; ngày, giờ và ghi chú của bạn được giữ nguyên.`,
    );
  }
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-link min-h-11 text-sm font-medium text-navy"
      >
        <CalendarDays size={16} />
        Hẹn xem phòng
      </button>
      <DialogSurface open={open} onClose={() => setOpen(false)} labelledBy={`${id}-title`}>
        <header className="flex items-start justify-between gap-3 border-b border-border p-4 sm:px-6">
          <div>
            <h2 id={`${id}-title`} className="text-lg font-semibold text-navy">
              Hẹn xem phòng
            </h2>
            <p className="mt-1 text-sm text-muted">
              {roomTitle} · {ownerName}
            </p>
          </div>
          <button
            type="button"
            aria-label="Đóng hẹn xem phòng"
            onClick={() => setOpen(false)}
            className="icon-button shrink-0"
          >
            <X size={20} />
          </button>
        </header>
        <form onSubmit={submit} className="space-y-4 p-4 sm:p-6">
          <div>
            <label htmlFor={`${id}-date`} className="auth-label">
              Ngày muốn xem
            </label>
            <input
              id={`${id}-date`}
              type="date"
              required
              min={today}
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                setFeedback('');
              }}
              className="auth-input mt-1"
            />
            <p className="mt-1 text-caption text-muted">Chọn ngày từ hôm nay, theo giờ Việt Nam.</p>
          </div>
          <div>
            <label htmlFor={`${id}-time`} className="auth-label">
              Giờ đề xuất
            </label>
            <input
              id={`${id}-time`}
              type="time"
              required
              value={time}
              onChange={(e) => {
                setTime(e.target.value);
                setFeedback('');
              }}
              className="auth-input mt-1"
            />
            <p className="mt-1 text-caption text-muted">Giờ Việt Nam (UTC+7).</p>
          </div>
          <div>
            <label htmlFor={`${id}-note`} className="auth-label">
              Ghi chú (không bắt buộc)
            </label>
            <textarea
              id={`${id}-note`}
              rows={3}
              maxLength={1000}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ví dụ: mình muốn xem thêm khu vực bếp và chỗ để xe."
              className="auth-input mt-1 py-3"
            />
          </div>
          <p className="flex gap-2 rounded-lg bg-surface p-3 text-sm text-muted">
            <Info size={18} className="mt-1 shrink-0" />
            {audience === 'landlord' ? 'Người thuê' : 'Người đăng'} sẽ xem đề xuất trong hội thoại
            và tự xác nhận. DWELL không xác nhận lịch thay hai bên.
          </p>
          {feedback && (
            <Alert tone={feedbackTone} className="mt-3">
              {feedback}
            </Alert>
          )}
          {createdId && (
            <Link
              href={viewingAppointmentsHref(createdId)}
              onClick={() => setOpen(false)}
              className="button-primary w-full"
            >
              Xem lịch vừa đề xuất →
            </Link>
          )}
          <div className="flex flex-wrap justify-end gap-3 border-t border-border pt-4">
            <button type="button" onClick={() => setOpen(false)} className="button-outline">
              Hủy
            </button>
            <button type="submit" className="button-primary">
              <Send size={16} />
              {audience === 'tenant' && roomId ? 'Gửi đề xuất mẫu' : 'Xem trước đề xuất'}
            </button>
          </div>
          <p className="text-caption text-muted">Bản dựng giao diện · Chưa gửi đề xuất thật.</p>
        </form>
      </DialogSurface>
    </>
  );
}
