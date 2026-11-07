'use client';

import { useState } from 'react';
import Link from 'next/link';
import { CalendarDays } from '@/components/ui/icons';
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
    status:
      updated.status === 'RESCHEDULE_PROPOSED'
        ? AppointmentStatus.PENDING
        : updated.status === 'DECLINED'
          ? AppointmentStatus.CANCELLED
          : (updated.status as AppointmentStatus),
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
  const communicationStatus = current.communicationStatus || current.status;
  const isOwnProposal = current.proposedById === session?.id;
  const isPending = ['PENDING', 'RESCHEDULE_PROPOSED'].includes(communicationStatus);
  const isConfirmed = communicationStatus === 'CONFIRMED';
  const counterpartLabel = audience === 'landlord' ? 'người thuê' : 'chủ nhà';
  const note = isConfirmed
    ? 'Hai bên đã xác nhận thời gian này.'
    : communicationStatus === 'COMPLETED'
      ? 'Buổi xem phòng đã hoàn thành.'
      : ['CANCELLED', 'DECLINED'].includes(communicationStatus)
        ? communicationStatus === 'DECLINED'
          ? 'Đề xuất đã bị từ chối.'
          : 'Lịch xem phòng đã hủy.'
        : isOwnProposal
          ? `Đang chờ ${counterpartLabel} xác nhận.`
          : `${counterpartLabel === 'chủ nhà' ? 'Chủ nhà' : 'Người thuê'} đề xuất thời gian này và đang chờ bạn xác nhận.`;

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
    <div className="mt-4 max-w-[420px] rounded-xl border border-border bg-white p-3.5">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <CalendarDays size={17} className="text-navy" />
        <span className="font-medium">Lịch xem phòng</span>
        <span className={`ml-auto rounded-md px-2 py-0.5 text-caption ${status.className}`}>
          {status.label}
        </span>
      </div>
      <p className="mt-3 text-sm font-medium text-navy">{current.timeLabel}</p>
      <p className="mt-1 text-caption text-muted">{note}</p>
      {current.note && (
        <p className="mt-2 rounded-lg bg-surface px-3 py-2 text-caption text-muted">
          Ghi chú: {current.note}
        </p>
      )}
      {current.version && (isPending || isConfirmed) && (
        <div className="mt-3 flex flex-wrap gap-2">
          {isPending && !isOwnProposal && (
            <>
              <button
                type="button"
                disabled={submitting}
                onClick={() => void act('CONFIRM')}
                className="button-primary"
              >
                Xác nhận lịch
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => void act('DECLINE')}
                className="button-outline"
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
              className="button-primary"
            >
              Đánh dấu hoàn thành
            </button>
          )}
          {(isConfirmed || (isPending && isOwnProposal)) && (
            <button
              type="button"
              disabled={submitting}
              onClick={() => void act('CANCEL')}
              className="button-outline text-error"
            >
              Hủy lịch
            </button>
          )}
        </div>
      )}
      <Link
        href={viewingAppointmentsHref(current.id)}
        className="text-link mt-2 text-sm font-medium text-navy"
      >
        Xem lịch hẹn
      </Link>
      {feedback && <Alert className="mt-3">{feedback}</Alert>}
    </div>
  );
}
