'use client';

import { useViewingRequests } from '../../hooks/useViewingRequests';
import type { OverviewViewing } from '../../types';
import { Alert } from '@/components/ui/Alert';

import { useId, useState, type FormEvent } from 'react';
import { CalendarDays, Send, X } from '@/components/ui/icons';
import { DialogSurface } from '@/components/ui/DialogSurface';
import { useToast } from '@/components/providers/ToastProvider';

const QUICK_TIMES = ['09:00', '10:30', '14:00', '16:00', '18:30', '19:30'] as const;

export function ViewingRequestAction({
  roomTitle,
  ownerName,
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
    const tomorrowDate = new Date();
    tomorrowDate.setDate(tomorrowDate.getDate() + 1);
    const tomorrow = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Ho_Chi_Minh',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(tomorrowDate);
    setFeedback('');
    setFeedbackTone('info');
    setDate(tomorrow);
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
          message: 'Đã gửi đề xuất lịch xem.',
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
        className="flex min-h-8 shrink-0 items-center gap-1 rounded-lg bg-navy px-2.5 py-1.5 text-[11.5px] font-semibold text-white transition-colors hover:bg-primary-hover sm:min-h-9 sm:gap-1.5 sm:px-3 sm:py-1.5 sm:text-xs"
      >
        <CalendarDays size={13} className="shrink-0 sm:size-3.5" />
        <span className="sm:hidden">{hasActiveAppointment ? 'Đổi lịch' : 'Hẹn xem'}</span>
        <span className="hidden sm:inline">
          {hasActiveAppointment ? 'Đổi lịch hẹn' : 'Hẹn xem phòng'}
        </span>
      </button>
      <DialogSurface open={open} onClose={() => setOpen(false)} labelledBy={`${id}-title`}>
        <header className="flex items-start justify-between gap-3 border-b border-border px-4 py-3.5 sm:px-5 sm:py-4">
          <div className="min-w-0">
            <h2 id={`${id}-title`} className="text-base font-bold text-navy sm:text-lg">
              {hasActiveAppointment ? 'Đề xuất lịch hẹn mới' : 'Hẹn xem phòng'}
            </h2>
            <p className="mt-0.5 truncate text-xs text-muted sm:text-sm">
              {roomTitle} · {ownerName}
            </p>
          </div>
          <button
            type="button"
            aria-label="Đóng hẹn xem phòng"
            onClick={() => setOpen(false)}
            className="icon-button shrink-0"
          >
            <X size={19} />
          </button>
        </header>
        <form onSubmit={submit} className="space-y-3.5 p-4 sm:p-5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor={`${id}-date`} className="auth-label text-xs sm:text-sm">
                Ngày xem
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
                className="auth-input mt-1 h-10 text-sm"
              />
            </div>
            <div>
              <label htmlFor={`${id}-time`} className="auth-label text-xs sm:text-sm">
                Giờ hẹn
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
                className="auth-input mt-1 h-10 text-sm"
              />
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-muted">Chọn nhanh khung giờ:</p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {QUICK_TIMES.map((slot) => (
                <button
                  key={slot}
                  type="button"
                  onClick={() => {
                    setTime(slot);
                    setFeedback('');
                  }}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-semibold tabular-nums transition-colors ${
                    time === slot
                      ? 'border-navy bg-navy text-white'
                      : 'border-border bg-surface/60 text-ink hover:border-navy/40'
                  }`}
                >
                  {slot}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor={`${id}-note`} className="auth-label text-xs sm:text-sm">
              Lời nhắn kèm theo (tùy chọn)
            </label>
            <textarea
              id={`${id}-note`}
              rows={2}
              maxLength={500}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ví dụ: Mình đi 2 người, đến nơi mình gọi trước 10 phút nhé."
              className="auth-input mt-1 py-2 text-sm"
            />
          </div>

          {feedback && (
            <Alert tone={feedbackTone} className="mt-2">
              {feedback}
            </Alert>
          )}
          <div className="flex items-center justify-end gap-2 border-t border-border pt-3.5">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="button-outline min-h-10 flex-1 sm:flex-initial"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="button-primary min-h-10 flex-1 disabled:cursor-not-allowed disabled:opacity-60 sm:flex-initial"
            >
              <Send size={15} />
              {submitting ? 'Đang gửi...' : hasActiveAppointment ? 'Gửi lịch mới' : 'Gửi lịch hẹn'}
            </button>
          </div>
        </form>
      </DialogSurface>
    </>
  );
}
