'use client';

import { useState } from 'react';
import { CalendarCheck, CalendarDays, CalendarX } from '@/components/ui/icons';
import { Alert } from '@/components/ui/Alert';
import { AppointmentStatus, type ViewingAppointment } from '@dwell/types';
import { useToast } from '@/components/providers/ToastProvider';
import { useSession } from '@/lib/auth-session';
import { updateAppointment } from '../../data/communications.client';
import { formatViewingDateTime, getViewingStatus } from '../../config/viewing-status';
import type { OverviewViewing } from '../../types';

function mergeViewing(current: OverviewViewing, updated: ViewingAppointment): OverviewViewing {
  return {
    ...current,
    scheduledAt: updated.scheduledAt,
    proposedById: updated.proposedById,
    version: updated.version,
    communicationStatus: updated.status,
    status: updated.status as AppointmentStatus,
    timeLabel: formatViewingDateTime(updated.scheduledAt),
  };
}

export function ConversationViewingCard({
  viewing,
  audience = 'tenant',
  isSuperseded = false,
  onConversationsRefresh,
}: {
  viewing: OverviewViewing;
  audience?: 'tenant' | 'landlord';
  isSuperseded?: boolean;
  onConversationsRefresh?: () => Promise<void>;
}) {
  const { session } = useSession();
  const { notify } = useToast();
  const [localUpdate, setLocalUpdate] = useState<OverviewViewing>();
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const current =
    localUpdate?.id === viewing.id && (localUpdate.version || 0) >= (viewing.version || 0)
      ? localUpdate
      : viewing;

  const status = getViewingStatus(current, session?.id);
  const communicationStatus = (current.communicationStatus ?? current.status) as string;
  const isOwnProposal = current.proposedById === session?.id;
  const isPending = ['PENDING', 'RESCHEDULE_PROPOSED'].includes(communicationStatus);
  const isConfirmed = communicationStatus === 'CONFIRMED';
  const isDone = ['COMPLETED', 'CANCELLED', 'DECLINED'].includes(communicationStatus);
  const counterpartLabel = audience === 'landlord' ? 'người thuê' : 'chủ nhà';
  const StatusIcon = isConfirmed ? CalendarCheck : isDone ? CalendarX : CalendarDays;
  const displayTime = formatViewingDateTime(current.scheduledAt) || current.timeLabel;

  // Compact 1-line pill for older finished/cancelled appointments when a newer appointment exists
  if (isDone && isSuperseded) {
    return (
      <div className="my-2 flex justify-center">
        <div className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-border bg-white px-3 py-1 text-xs text-muted shadow-2xs">
          <CalendarX size={13} className="shrink-0 text-muted" />
          <span className="truncate">Lịch hẹn {displayTime}</span>
          <span aria-hidden="true">·</span>
          <span className="shrink-0 font-medium">{status.shortLabel}</span>
        </div>
      </div>
    );
  }

  async function act(action: 'CONFIRM' | 'DECLINE' | 'CANCEL' | 'COMPLETE') {
    if (!current.version) return;
    setSubmitting(true);
    setErrorMsg('');
    try {
      const updated = await updateAppointment(current.id, {
        action,
        version: current.version,
      });
      setLocalUpdate(mergeViewing(current, updated));
      void onConversationsRefresh?.().catch(() => undefined);
      const actionMessage =
        action === 'CONFIRM'
          ? 'Đã xác nhận lịch xem.'
          : action === 'DECLINE'
            ? 'Đã từ chối lịch.'
            : action === 'COMPLETE'
              ? 'Đã hoàn thành buổi xem.'
              : 'Đã hủy lịch xem.';
      notify({ message: actionMessage });
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'Không thể cập nhật lịch hẹn.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className={`my-2.5 w-full max-w-[360px] overflow-hidden rounded-xl border bg-white shadow-2xs transition-colors sm:max-w-[390px] ${
        status.needsAction
          ? 'border-[#F59E0B]/45 ring-1 ring-[#F59E0B]/15'
          : isConfirmed
            ? 'border-success/30'
            : 'border-border'
      } ${isOwnProposal ? 'ml-auto' : 'mr-auto'}`}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 border-b border-border/80 bg-surface/50 px-3 py-2">
        <div className="flex items-center gap-1.5">
          <StatusIcon
            size={14}
            className={
              isConfirmed
                ? 'text-success'
                : isDone
                  ? 'text-muted'
                  : status.needsAction
                    ? 'text-[#D97706]'
                    : 'text-navy'
            }
          />
          <span className="text-xs font-semibold text-navy sm:text-[13px]">Lịch xem phòng</span>
        </div>
        <span className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${status.className}`}>
          {status.label}
        </span>
      </div>

      {/* Body */}
      <div className="p-3">
        <p className="text-[14px] font-bold tabular-nums text-navy sm:text-[15px]">{displayTime}</p>

        {isPending && (
          <p className="mt-0.5 text-xs text-muted">
            {isOwnProposal
              ? `Bạn đã đề xuất · Đang chờ ${counterpartLabel} xác nhận`
              : `${audience === 'landlord' ? 'Người thuê' : 'Chủ nhà'} đề xuất · Vui lòng phản hồi`}
          </p>
        )}

        {current.note && (
          <p className="mt-2 rounded-lg bg-surface/80 px-2.5 py-1.5 text-xs text-ink/85">
            Ghi chú: “{current.note}”
          </p>
        )}

        {/* Actions */}
        {current.version && (isPending || isConfirmed) && (
          <div className="mt-2.5 flex flex-wrap items-center gap-2 border-t border-border/60 pt-2.5">
            {isPending && !isOwnProposal && (
              <>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void act('CONFIRM')}
                  className="button-primary min-h-9 flex-1 px-3 py-1.5 text-xs font-semibold sm:text-[13px]"
                >
                  Xác nhận
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void act('DECLINE')}
                  className="button-outline min-h-9 flex-1 px-3 py-1.5 text-xs font-medium sm:text-[13px]"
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
                className="button-primary min-h-9 flex-1 px-3 py-1.5 text-xs font-semibold sm:text-[13px]"
              >
                Hoàn thành
              </button>
            )}
            {(isConfirmed || (isPending && isOwnProposal)) && (
              <button
                type="button"
                disabled={submitting}
                onClick={() => void act('CANCEL')}
                className={`button-outline min-h-9 px-3 py-1.5 text-xs font-medium text-error ${
                  isPending && isOwnProposal ? 'w-full sm:w-auto' : 'flex-1 sm:flex-initial'
                }`}
              >
                {isPending && isOwnProposal ? 'Hủy đề xuất' : 'Hủy lịch'}
              </button>
            )}
          </div>
        )}

        {errorMsg && (
          <Alert tone="error" className="mt-2.5">
            {errorMsg}
          </Alert>
        )}
      </div>
    </div>
  );
}
