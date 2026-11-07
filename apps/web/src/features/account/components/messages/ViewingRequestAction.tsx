'use client';

import { useViewingRequests } from '../../hooks/useViewingRequests';
import { updateAppointment } from '../../data/communications.client';
import type { OverviewViewing } from '../../types';
import { Alert } from '@/components/ui/Alert';

import { useId, useState, type FormEvent } from 'react';
import { CalendarDays, Info, Send, X } from '@/components/ui/icons';
import { DialogSurface } from '@/components/ui/DialogSurface';
import { useToast } from '@/components/providers/ToastProvider';

export function ViewingRequestAction({
  roomTitle,
  ownerName,
  audience = 'tenant',
  roomId,
  conversationId,
  appointment,
}: {
  roomTitle: string;
  ownerName: string;
  audience?: 'tenant' | 'landlord';
  roomId?: string;
  conversationId?: string;
  appointment?: OverviewViewing;
}) {
  const { propose } = useViewingRequests();
  const { notify } = useToast();
  const [open, setOpen] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [feedbackTone, setFeedbackTone] = useState<'info' | 'error'>('info');
  const [submitting, setSubmitting] = useState(false);
  const [date, setDate] = useState('');
  const [time, setTime] = useState('15:00');
  const [note, setNote] = useState('');
  const id = useId();
  const hasActiveAppointment = Boolean(
    appointment?.version &&
    !['DECLINED', 'CANCELLED', 'COMPLETED'].includes(
      appointment.communicationStatus || appointment.status,
    ),
  );
  // Local calendar date in Vietnam, including when the device uses another timezone.
  const today = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
  function openDialog() {
    setFeedback('');
    setFeedbackTone('info');
    if (hasActiveAppointment && appointment) {
      const scheduled = new Date(appointment.scheduledAt);
      setDate(
        new Intl.DateTimeFormat('en-CA', {
          timeZone: 'Asia/Ho_Chi_Minh',
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
        }).format(scheduled),
      );
      setTime(
        new Intl.DateTimeFormat('en-GB', {
          timeZone: 'Asia/Ho_Chi_Minh',
          hour: '2-digit',
          minute: '2-digit',
          hourCycle: 'h23',
        }).format(scheduled),
      );
      setNote(appointment.note || '');
    } else {
      setDate('');
      setTime('15:00');
      setNote('');
    }
    setOpen(true);
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const proposedAt = new Date(`${date}T${time}:00+07:00`).getTime();
    if (!Number.isFinite(proposedAt) || proposedAt <= Date.now()) {
      setFeedbackTone('error');
      setFeedback('Chọn thời gian trong tương lai để đề xuất lịch xem phòng.');
      return;
    }
    if (hasActiveAppointment && appointment?.version) {
      setSubmitting(true);
      try {
        await updateAppointment(appointment.id, {
          action: 'RESCHEDULE',
          version: appointment.version,
          scheduledAt: new Date(proposedAt).toISOString(),
          note: note.trim() || undefined,
        });
        setOpen(false);
        notify({
          message: `Đã gửi giờ mới. ${audience === 'landlord' ? 'Người thuê' : 'Chủ nhà'} cần xác nhận lại.`,
        });
      } catch (error) {
        setFeedbackTone('error');
        setFeedback(error instanceof Error ? error.message : 'Chưa thể đổi giờ hẹn.');
      } finally {
        setSubmitting(false);
      }
      return;
    }
    if (roomId && conversationId) {
      setSubmitting(true);
      try {
        await propose(roomId, ownerName, conversationId, new Date(proposedAt).toISOString(), note);
        setOpen(false);
        notify({
          message: `Đã gửi đề xuất lịch xem cho ${audience === 'landlord' ? 'người thuê' : 'chủ nhà'}.`,
        });
      } catch (error) {
        setFeedbackTone('error');
        setFeedback(error instanceof Error ? error.message : 'Chưa thể tạo lịch hẹn.');
      } finally {
        setSubmitting(false);
      }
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
        onClick={openDialog}
        className="flex min-h-10 items-center gap-1.5 rounded-lg bg-navy px-3 py-2 text-[12.5px] font-semibold text-white transition-colors hover:bg-primary-hover"
      >
        <CalendarDays size={16} />
        {hasActiveAppointment ? 'Đổi giờ hẹn' : 'Hẹn xem phòng'}
      </button>
      <DialogSurface open={open} onClose={() => setOpen(false)} labelledBy={`${id}-title`}>
        <header className="flex items-start justify-between gap-3 border-b border-border p-4 sm:px-6">
          <div>
            <h2 id={`${id}-title`} className="text-lg font-semibold text-navy">
              {hasActiveAppointment ? 'Đề xuất giờ khác' : 'Hẹn xem phòng'}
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
            {hasActiveAppointment
              ? `Giờ mới sẽ thay đề xuất hiện tại. ${audience === 'landlord' ? 'Người thuê' : 'Chủ nhà'} cần xác nhận lại trước khi lịch có hiệu lực.`
              : `${audience === 'landlord' ? 'Người thuê' : 'Chủ nhà'} sẽ nhận đề xuất trong hội thoại và cần xác nhận. DWELL không xác nhận lịch thay hai bên.`}
          </p>
          {feedback && (
            <Alert tone={feedbackTone} className="mt-3">
              {feedback}
            </Alert>
          )}
          <div className="flex flex-wrap justify-end gap-3 border-t border-border pt-4">
            <button type="button" onClick={() => setOpen(false)} className="button-outline">
              Đóng
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="button-primary disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Send size={16} />
              {submitting
                ? 'Đang gửi...'
                : hasActiveAppointment
                  ? 'Gửi giờ đề xuất mới'
                  : roomId && conversationId
                    ? 'Gửi đề xuất lịch'
                    : 'Xem trước đề xuất'}
            </button>
          </div>
        </form>
      </DialogSurface>
    </>
  );
}
