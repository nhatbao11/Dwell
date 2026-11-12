'use client';
import { useCallback, useEffect, useState } from 'react';
import { useSavedRentals } from '@/features/rentals/components/state/SavedDataProvider';
import { useSession } from '@/lib/auth-session';
import Link from 'next/link';
import { Search, ArrowRight, CalendarDays, MessageSquare } from '@/components/ui/icons';
import type { ConversationSummary, ViewingAppointment } from '@dwell/types';
import type { AccountActivityData, OverviewActivity } from './types';
import { OverviewStats } from './components/OverviewStats';
import { AttentionSection } from './components/AttentionSection';
import { OverviewListingCard } from './components/OverviewListingCard';
import {
  connectCommunications,
  getAppointments,
  getConversations,
} from './data/communications.client';
import { appointmentEventPreview } from './components/messages/appointment-event-preview';

function formatShortDateTime(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(date);
}

function buildLiveActivity(
  conversations: ConversationSummary[],
  appointments: ViewingAppointment[],
  currentUserId?: string,
): AccountActivityData {
  const now = Date.now();
  const snapshotLabel = formatShortDateTime(new Date().toISOString());
  const conversationMap = new Map(conversations.map((item) => [item.id, item]));

  const unreadConversations = conversations.filter((item) => item.unreadCount > 0);
  const unreadConversationIds = unreadConversations.map((item) => item.id);
  const awaitingReplyCount = conversations.filter((item) =>
    Boolean(item.lastMessage && item.lastMessage.senderId !== currentUserId),
  ).length;

  const upcomingAppointments = appointments
    .filter((item) => {
      const scheduledTime = new Date(item.scheduledAt).getTime();
      return Number.isFinite(scheduledTime) && scheduledTime >= now;
    })
    .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime());

  const confirmedAppointments = upcomingAppointments.filter((item) => item.status === 'CONFIRMED');
  const pendingAppointments = upcomingAppointments.filter(
    (item) => item.status === 'PENDING' || item.status === 'RESCHEDULE_PROPOSED',
  );

  const conversationAttention: OverviewActivity[] = unreadConversations.map((item) => {
    const isReschedule =
      item.latestAppointment?.status === 'RESCHEDULE_PROPOSED' &&
      item.latestAppointment.proposedById !== currentUserId;
    return {
      id: item.id,
      kind: isReschedule ? 'reschedule' : 'message',
      ownerName: item.counterpart.fullName,
      statusLabel: isReschedule ? 'Đề xuất đổi lịch' : 'Tin nhắn mới',
      timeLabel: item.lastMessage
        ? formatShortDateTime(item.lastMessage.createdAt)
        : 'Hội thoại mới',
      roomId: item.listingId,
      roomTitle: item.listing.title,
      roomNote: item.listing.locationLabel || undefined,
      content: appointmentEventPreview(item.lastMessage, currentUserId, item.counterpart.fullName),
    };
  });

  const viewingAttention: OverviewActivity[] = upcomingAppointments
    .filter(
      (item) =>
        item.status === 'CONFIRMED' ||
        (item.status === 'RESCHEDULE_PROPOSED' && item.proposedById !== currentUserId),
    )
    .slice(0, 3)
    .map((item) => {
      const conversation = conversationMap.get(item.conversationId);
      const isReschedule = item.status === 'RESCHEDULE_PROPOSED';
      return {
        id: item.id,
        kind: 'viewing',
        ownerName: conversation?.counterpart.fullName ?? 'Chủ nhà',
        statusLabel: isReschedule ? 'Đề xuất đổi lịch' : 'Lịch đã xác nhận',
        timeLabel: formatShortDateTime(item.scheduledAt),
        roomId: item.listingId,
        roomTitle: conversation?.listing.title ?? 'Tin đăng phòng trọ',
        roomNote: conversation?.listing.locationLabel || undefined,
        content:
          item.note ||
          (isReschedule
            ? 'Chủ nhà đề xuất thời gian xem phòng mới, đang chờ bạn xác nhận.'
            : 'Lịch hẹn xem phòng đã được xác nhận.'),
      };
    });

  return {
    snapshotLabel,
    unreadCount: unreadConversationIds.length,
    unreadConversationIds,
    awaitingReplyCount,
    confirmedCount: confirmedAppointments.length,
    pendingCount: pendingAppointments.length,
    attention: [...conversationAttention, ...viewingAttention],
    conversations: conversationAttention,
    viewings: viewingAttention,
  };
}

export function AccountOverviewView({
  activity: initialActivity,
}: {
  activity: AccountActivityData;
}) {
  const { items: saved, savedTotal } = useSavedRentals();
  const { session } = useSession();
  const [liveActivity, setLiveActivity] = useState<AccountActivityData>(initialActivity);
  const recent = saved.slice(0, 3);

  const refreshActivity = useCallback(async () => {
    const [conversations, appointments] = await Promise.all([
      getConversations(),
      getAppointments(),
    ]);
    setLiveActivity(buildLiveActivity(conversations, appointments, session?.id));
  }, [session?.id]);

  useEffect(() => {
    queueMicrotask(() => {
      void refreshActivity().catch(() => undefined);
    });
  }, [refreshActivity]);

  useEffect(() => {
    let active = true;
    let socket: Awaited<ReturnType<typeof connectCommunications>> | undefined;
    void connectCommunications()
      .then((connected) => {
        if (!active) return connected.disconnect();
        socket = connected;
        const sync = () => {
          void refreshActivity().catch(() => undefined);
        };
        connected.on('message.created', sync);
        connected.on('appointment.created', sync);
        connected.on('appointment.updated', sync);
      })
      .catch(() => undefined);
    return () => {
      active = false;
      socket?.disconnect();
    };
  }, [refreshActivity]);

  return (
    <>
      <div className="flex flex-col justify-between gap-3.5 sm:flex-row sm:items-start sm:gap-4">
        <div className="min-w-0">
          <h1 className="section-title">Tổng quan</h1>
          <p className="mt-1.5 hidden text-body text-muted sm:mt-2 sm:block">
            Theo dõi những căn nhà bạn quan tâm, cuộc trò chuyện và lịch xem phòng.
          </p>
        </div>
        <Link
          href="/search"
          className="button-primary hidden w-full shrink-0 sm:inline-flex sm:w-auto sm:self-start"
        >
          <Search size={17} />
          Tiếp tục tìm nhà
        </Link>
      </div>
      <OverviewStats
        savedCount={savedTotal}
        changedPriceCount={
          saved.filter((item) => item.changeAlert?.type === 'price_increased').length
        }
        activity={liveActivity}
      />

      {/* Mobile quick-action bar for Tenant workspace */}
      <div className="mt-3 grid grid-cols-3 gap-2 sm:hidden">
        <Link
          href="/search"
          className="flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-navy px-2.5 py-2 text-xs font-semibold text-white shadow-2xs transition-colors active:bg-navy/90"
        >
          <Search size={14} className="shrink-0 text-gold" />
          <span className="truncate">Tìm phòng</span>
        </Link>
        <Link
          href="/account/viewings"
          className="flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-border bg-white px-2.5 py-2 text-xs font-medium text-navy transition-colors active:bg-surface"
        >
          <CalendarDays size={14} className="shrink-0 text-navy" />
          <span className="truncate">Lịch xem ({liveActivity.confirmedCount})</span>
        </Link>
        <Link
          href="/account/feedback"
          className="flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-border bg-white px-2.5 py-2 text-xs font-medium text-navy transition-colors active:bg-surface"
        >
          <MessageSquare size={14} className="shrink-0 text-navy" />
          <span className="truncate">Phản hồi</span>
        </Link>
      </div>

      <AttentionSection items={liveActivity.attention} />
      <section className="mt-6 sm:mt-8" aria-labelledby="interested-heading">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2
              id="interested-heading"
              className="text-[15.5px] font-semibold text-navy sm:text-lg"
            >
              Những căn bạn đang quan tâm
            </h2>
            <p className="mt-1 hidden text-sm leading-6 text-muted sm:block">
              {recent.length} tin bạn lưu gần nhất. Giá và phí có thể đã thay đổi kể từ lần lưu.
            </p>
          </div>
          <Link href="/saved" className="text-link text-[13px] font-medium text-navy sm:text-sm">
            Xem tất cả <ArrowRight size={15} />
          </Link>
        </div>
        {recent.length ? (
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 xl:grid-cols-3">
            {recent.map((item, index) => (
              <OverviewListingCard key={item.id} item={item} priority={index === 0} />
            ))}
          </div>
        ) : (
          <div className="mt-4 rounded-xl border border-dashed border-border bg-white p-8 text-center">
            <p className="text-body text-muted">Chưa có căn nhà nào được lưu.</p>
            <Link href="/search" className="text-link mt-3 text-sm font-medium text-navy">
              Tìm một nơi ở phù hợp <ArrowRight size={15} />
            </Link>
          </div>
        )}
      </section>
    </>
  );
}
