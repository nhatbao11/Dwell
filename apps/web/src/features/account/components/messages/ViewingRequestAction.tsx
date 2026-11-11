'use client';

import { useViewingRequests } from '../../hooks/useViewingRequests';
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
  onConversationsRefresh,
  onAppointmentProposed,
}: {
  roomTitle: string;
  ownerName: string;
  audience?: 'tenant' | 'landlord';
  roomId?: string;
  conversationId?: string;
  appointment?: OverviewViewing;
  onConversationsRefresh?: () => Promise<void>;
  onAppointmentProposed?: (appointment: import('@dwell/types').ViewingAppointment) => void;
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
    setDate('');
    setTime('15:00');
    setNote('');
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
    if (roomId && conversationId) {
      setSubmitting(true);
      try {
        const result = await propose(
          roomId,
          ownerName,
          conversationId,
          new Date(proposedAt).toISOString(),
          note,
        );
        setOpen(false);
        if (result && typeof result === 'object' && 'appointment' in result) {
          onAppointmentProposed?.(result.appointment);
        }
        void onConversationsRefresh?.().catch(() => undefined);
        notify({
          message: `Đã tạo lịch hẹn xem phòng mới và gửi cho ${audience === 'landlord' ? 'người thuê' : 'chủ nhà'}.`,
        });
      } catch (error) {
        setFeedbackTone('error');
        setFeedback(error instanceof Error ? error.message : 'Chưa thể tạo lịch hẹn.');
      } finally {
        setSubmitting(false);
      }
      return;
    }
    setFeedbackTone('error');
    setFeedback('Chưa xác định được hội thoại liên kết để gửi đề xuất lịch hẹn.');
  }
  return (
    <>
      <button
        type="button"
        onClick={openDialog}
        className="flex min-h-8 shrink-0 items-center gap-1 rounded-lg bg-navy px-2.5 py-1.5 text-[11.5px] font-semibold text-white transition-colors hover:bg-primary-hover sm:min-h-10 sm:gap-1.5 sm:px-3 sm:py-2 sm:text-[12.5px]"
      >
        <CalendarDays size={14} className="shrink-0 sm:size-4" />
        <span className="sm:hidden">{hasActiveAppointment ? 'Đổi lịch' : 'Hẹn xem'}</span>
        <span className="hidden sm:inline">
          {hasActiveAppointment ? 'Tạo lịch hẹn mới' : 'Hẹn xem phòng'}
        </span>
      </button>
      <DialogSurface open={open} onClose={() => setOpen(false)} labelledBy={`${id}-title`}>
        <header className="flex items-start justify-between gap-3 border-b border-border p-4 sm:px-6">
          <div>
            <h2 id={`${id}-title`} className="text-lg font-semibold text-navy">
              {hasActiveAppointment ? 'Tạo lịch hẹn xem phòng mới' : 'Hẹn xem phòng'}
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
          <p className="flex gap-2 rounded-lg bg-surface p-3 text-xs text-muted">
            <Info size={16} className="mt-0.5 shrink-0" />
            {hasActiveAppointment
              ? `Lịch hẹn trước vẫn được giữ nguyên. ${audience === 'landlord' ? 'Người thuê' : 'Chủ trọ'} cần xác nhận riêng lịch mới này.`
              : `${audience === 'landlord' ? 'Người thuê' : 'Chủ trọ'} sẽ nhận đề xuất và cần xác nhận để hoàn tất lịch hẹn.`}
          </p>
          {feedback && (
            <Alert tone={feedbackTone} className="mt-3">
              {feedback}
            </Alert>
          )}
          <div className="flex flex-col-reverse gap-2.5 border-t border-border pt-4 sm:flex-row sm:flex-wrap sm:justify-end">
            <button type="button" onClick={() => setOpen(false)} className="button-outline">
              Hủy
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
                  ? 'Tạo lịch hẹn mới'
                  : roomId && conversationId
                    ? 'Gửi lịch hẹn'
                    : 'Gửi đề xuất'}
            </button>
          </div>
        </form>
      </DialogSurface>
    </>
  );
}
