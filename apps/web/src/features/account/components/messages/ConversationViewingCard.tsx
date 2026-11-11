'use client';

import { useState } from 'react';
import Link from 'next/link';
import { CalendarCheck, CalendarDays, CalendarX } from '@/components/ui/icons';
import { Alert } from '@/components/ui/Alert';
import { AppointmentStatus, type ViewingAppointment } from '@dwell/types';
import { viewingAppointmentsHref } from '@/lib/routes';
import { useSession } from '@/lib/auth-session';
import { updateAppointment } from '../../data/communications.client';
import { getViewingStatus } from '../../config/viewing-status';
import type { OverviewViewing } from '../../types';

function mergeViewing(current: OverviewViewing, updated: ViewingAppointment): OverviewViewing {
  return {
    ...current,
    scheduledAt: updated.scheduledAt,
    proposedById: updated.proposedById,
    version: updated.version,
    communicationStatus: updated.status,
    status: updated.status as AppointmentStatus,
    timeLabel: new Intl.DateTimeFormat('vi-VN', {
      timeZone: 'Asia/Ho_Chi_Minh',
      dateStyle: 'full',
      timeStyle: 'short',
    }).format(new Date(updated.scheduledAt)),
    proposedChange:
      updated.status === 'RESCHEDULE_PROPOSED'
        ? { originalTimeLabel: '', proposedTimeLabel: current.timeLabel }
        : undefined,
  };
}

export function ConversationViewingCard({
  viewing,
  audience = 'tenant',
}: {
  viewing: OverviewViewing;
  audience?: 'tenant' | 'landlord';
}) {
  const { session } = useSession();
  const [localUpdate, setLocalUpdate] = useState<OverviewViewing>();
  const [feedback, setFeedback] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const current =
    localUpdate?.id === viewing.id && (localUpdate.version || 0) >= (viewing.version || 0)
      ? localUpdate
      : viewing;

  const status = getViewingStatus(current);
  const communicationStatus = (current.communicationStatus ?? current.status) as string;
  const isOwnProposal = current.proposedById === session?.id;
  const isPending = ['PENDING', 'RESCHEDULE_PROPOSED'].includes(communicationStatus);
  const isRescheduled = communicationStatus === 'RESCHEDULE_PROPOSED';
  const isConfirmed = communicationStatus === 'CONFIRMED';
  const isDone = ['COMPLETED', 'CANCELLED', 'DECLINED'].includes(communicationStatus);
  const counterpartLabel = audience === 'landlord' ? 'người thuê' : 'chủ nhà';
  const StatusIcon = isConfirmed ? CalendarCheck : isDone ? CalendarX : CalendarDays;

  const note = isConfirmed
    ? 'Hai bên đã xác nhận thời gian này.'
    : communicationStatus === 'COMPLETED'
      ? 'Buổi xem phòng đã hoàn thành.'
      : communicationStatus === 'DECLINED'
        ? 'Đề xuất đã bị từ chối.'
        : communicationStatus === 'CANCELLED'
          ? 'Lịch xem phòng đã hủy.'
          : isOwnProposal
            ? `Đang chờ ${counterpartLabel} xác nhận.`
            : `${counterpartLabel === 'chủ nhà' ? 'Chủ nhà' : 'Người thuê'} đề xuất thời gian này, đang chờ bạn xác nhận.`;

  async function act(action: 'CONFIRM' | 'DECLINE' | 'CANCEL' | 'COMPLETE') {
    if (!current.version) return;
    setSubmitting(true);
    setFeedback('');
    try {
      const updated = await updateAppointment(current.id, {
        action,
        version: current.version,
      });
      setLocalUpdate(mergeViewing(current, updated));
      setFeedback(`Đã cập nhật lịch hẹn và thông báo cho ${counterpartLabel}.`);
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : 'Không thể cập nhật lịch hẹn.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className={`my-3 w-full max-w-[420px] overflow-hidden rounded-xl border border-border bg-white shadow-2xs ${isOwnProposal ? 'ml-auto' : 'mr-auto'}`}
    >
      {/* Header */}
      <div className="flex items-center gap-2 border-b border-border bg-surface/50 px-3.5 py-2.5">
        <StatusIcon
          size={15}
          className={isConfirmed ? 'text-navy' : isDone ? 'text-muted' : 'text-[#a07820]'}
        />
        <span className="text-sm font-medium text-navy">Lịch xem phòng</span>
        <span className={`ml-auto rounded-md px-2 py-0.5 text-caption ${status.className}`}>
          {status.label}
        </span>
      </div>

      {/* Body */}
      <div className="p-3.5">
        {isRescheduled && current.proposedChange && (
          <p className="mb-2 rounded-lg bg-warning-soft px-3 py-2 text-caption text-[#795b10]">
            Đề xuất giờ mới · trước đó: {current.proposedChange.originalTimeLabel || 'không rõ'}
          </p>
        )}
        <p className="text-sm font-semibold text-navy">{current.timeLabel}</p>
        <p className="mt-1 text-caption text-muted">{note}</p>
        {current.note && (
          <p className="mt-2 rounded-lg bg-surface px-3 py-2 text-caption text-muted">
            💬 {current.note}
          </p>
        )}

        {/* Actions */}
        {current.version && (isPending || isConfirmed) && (
          <div className="mt-3 flex flex-wrap gap-2">
            {isPending && !isOwnProposal && (
              <>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void act('CONFIRM')}
                  className="button-primary min-h-10 flex-1 px-3.5 py-2 text-sm sm:flex-initial"
                >
                  Xác nhận lịch
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void act('DECLINE')}
                  className="button-outline min-h-10 flex-1 px-3.5 py-2 text-sm sm:flex-initial"
                >
                  Từ chối
                </button>
              </>
            )}
            {audience === 'landlord' && isConfirmed && (
              <button
                type="button"
                disabled={submitting}
                onClick={() => void act('COMPLETE')}
                className="button-primary min-h-10 flex-1 px-3.5 py-2 text-sm sm:flex-initial"
              >
                Đánh dấu hoàn thành
              </button>
            )}
            {(isConfirmed || (isPending && isOwnProposal)) && (
              <button
                type="button"
                disabled={submitting}
                onClick={() => void act('CANCEL')}
                className="button-outline min-h-10 px-3.5 py-2 text-sm text-error"
              >
                Hủy lịch
              </button>
            )}
          </div>
        )}

        <Link
          href={
            audience === 'landlord'
              ? '/landlord#lich-xem-phong'
              : viewingAppointmentsHref(current.id)
          }
          className="text-link mt-2.5 inline-flex min-h-9 items-center text-xs font-medium text-navy sm:text-sm"
        >
          {audience === 'landlord' ? 'Xem tổng quan lịch hẹn →' : 'Xem tất cả lịch →'}
        </Link>
        {feedback && <Alert className="mt-3">{feedback}</Alert>}
      </div>
    </div>
  );
}
