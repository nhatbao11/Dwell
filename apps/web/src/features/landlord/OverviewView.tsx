'use client';
import { LANDLORD_PLANS_ENABLED } from '@/config/features';
import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  Home,
  MessageCircle,
  CalendarDays,
  Gift,
  ArrowUpRight,
  ArrowRight,
  CalendarCheck,
  CalendarClock,
  MapPin,
  Plus,
  Settings,
} from '@/components/ui/icons';
import { useSession } from '@/lib/auth-session';
import { formatMoney } from '@/lib/format';
import { publicAreaLabel } from '@/lib/location-label';
import { roomDetailsHref } from '@/lib/routes';
import { useLandlord } from './components/LandlordProvider';
import { PageHeading, Panel, StateBadge } from './components/DashboardUI';
import { PostListingLink } from '@/components/session/PostListingLink';
import { RecentContacts } from './components/RecentContacts';
import styles from './OverviewView.module.css';

function formatAppointmentTime(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function OverviewView() {
  const { listings, loading, threads, appointments, listingMeta, accountSummary } = useLandlord();
  const { session } = useSession();
  const [nowMs, setNowMs] = useState(0);

  useEffect(() => {
    queueMicrotask(() => {
      setNowMs(Date.now());
    });
  }, [appointments, listings, threads]);

  const counts = listingMeta?.counts;
  const publishedCount =
    counts?.published ?? listings.filter((item) => item.state === 'published').length;
  const pendingModerationCount =
    counts?.pending ?? listings.filter((item) => item.state === 'pending').length;
  const totalListingsCount = counts?.all ?? listings.length;

  const unreadThreads = threads.filter((thread) => thread.unread);
  const awaitingReplyCount = threads.filter((thread) => thread.needsReply).length;

  const threadById = new Map(threads.map((thread) => [thread.id, thread]));
  const upcomingAppointments = appointments
    .filter((apt) => {
      if (['CANCELLED', 'DECLINED', 'COMPLETED'].includes(apt.status)) return false;
      const time = new Date(apt.scheduledAt).getTime();
      return Number.isFinite(time) && time >= nowMs;
    })
    .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime());

  const confirmedAppointments = upcomingAppointments.filter((apt) => apt.status === 'CONFIRMED');
  const pendingAppointments = upcomingAppointments.filter(
    (apt) => apt.status === 'PENDING' || apt.status === 'RESCHEDULE_PROPOSED',
  );
  const listingIssues = listings.filter((listing) =>
    ['changes_requested', 'rejected'].includes(listing.server?.moderationStatus ?? ''),
  );
  const totalActionsCount = listingIssues.length;

  const stats = [
    {
      label: 'Tin đang hiển thị',
      value: publishedCount,
      detail: `trên ${totalListingsCount} tin đã tạo · ${pendingModerationCount} chờ duyệt`,
      icon: Home,
      href: '/landlord/listings?status=published',
    },
    {
      label: 'Tin nhắn chưa đọc',
      value: unreadThreads.reduce((total, thread) => total + (thread.unreadCount ?? 1), 0),
      detail: `${awaitingReplyCount} hội thoại chờ phản hồi`,
      icon: MessageCircle,
      href: '/landlord/messages?status=unread',
    },
    {
      label: 'Lịch hẹn sắp tới',
      value: confirmedAppointments.length,
      detail: `${pendingAppointments.length} đề xuất lịch đang chờ xác nhận`,
      icon: CalendarDays,
      href: '#lich-xem-phong',
    },
    {
      label: 'Lượt đăng miễn phí',
      value: 'Không giới hạn',
      detail: accountSummary
        ? `Đã đăng công khai ${accountSummary.usedCredits} lượt miễn phí`
        : 'Đăng tin miễn phí không giới hạn số lượng',
      icon: Gift,
      href: '/landlord/plans',
    },
  ].filter((item) => LANDLORD_PLANS_ENABLED || item.href !== '/landlord/plans');

  const recentListings = listings.slice(0, 3);

  return (
    <div className={styles.overview}>
      <PageHeading
        title="Tổng quan"
        description="Theo dõi hiệu quả tin đăng, lịch hẹn xem phòng và liên hệ thực tế từ người thuê."
        action
      />

      <div
        className={`${styles.stats} mt-4 grid grid-cols-2 gap-2.5 sm:mt-7 sm:gap-4 ${LANDLORD_PLANS_ENABLED ? 'xl:grid-cols-4' : 'xl:grid-cols-3'}`}
      >
        {stats.map(({ label, value, detail, icon: Icon, href }) => (
          <Link
            href={href}
            key={label}
            className={`${styles.stat} flex min-w-0 flex-col rounded-xl border border-border bg-white p-3 transition-colors hover:border-navy/30 sm:p-4`}
          >
            <div
              className={`${styles.statLabel} flex items-start gap-1.5 text-xs font-medium text-navy sm:items-center sm:gap-2 sm:text-sm`}
            >
              <Icon size={15} className="mt-0.5 shrink-0 sm:mt-0 sm:size-[17px]" />
              <span className="line-clamp-2 min-w-0 flex-1 leading-snug">{label}</span>
              <ArrowUpRight size={13} className="ml-auto shrink-0 text-muted sm:size-[15px]" />
            </div>
            <p
              className={`${styles.statValue} mt-2 text-xl font-semibold tabular-nums text-navy sm:mt-3 sm:text-3xl`}
            >
              {value}
            </p>
            <p
              className={`${styles.statDetail} mt-1 line-clamp-2 text-[11.5px] leading-4 text-muted sm:text-sm sm:leading-5`}
            >
              {detail}
            </p>
          </Link>
        ))}
      </div>

      {/* Mobile quick-action bar for Landlord workspace */}
      <div
        className={`${styles.quickActions} mt-3 grid gap-2 sm:hidden ${LANDLORD_PLANS_ENABLED ? 'grid-cols-3' : 'grid-cols-2'}`}
      >
        <PostListingLink className="flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-navy px-2.5 py-2 text-xs font-semibold text-white shadow-2xs transition-colors active:bg-navy/90">
          <Plus size={14} className="shrink-0 text-gold" />
          <span className="truncate">Đăng tin</span>
        </PostListingLink>
        {LANDLORD_PLANS_ENABLED && (
          <Link
            href="/landlord/plans"
            className="flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-border bg-white px-2.5 py-2 text-xs font-medium text-navy transition-colors active:bg-surface"
          >
            <Gift size={14} className="shrink-0 text-navy" />
            <span className="truncate">Gói tin (Không giới hạn)</span>
          </Link>
        )}
        <Link
          href="/landlord/settings"
          className="flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-border bg-white px-2.5 py-2 text-xs font-medium text-navy transition-colors active:bg-surface"
        >
          <Settings size={14} className="shrink-0 text-navy" />
          <span className="truncate">Tài khoản</span>
        </Link>
      </div>

      {totalActionsCount > 0 && (
        <div id="can-xu-ly" className={`${styles.panel} mt-7 scroll-mt-28 sm:mt-8`}>
          <Panel
            title="Việc cần xử lý"
            description="Tin bị từ chối hoặc cần chỉnh sửa theo phản hồi của quản trị viên."
            action={
              <span className="shrink-0 rounded-md bg-warning-soft px-2.5 py-1 text-caption font-medium tabular-nums text-warning">
                {totalActionsCount} việc
              </span>
            }
          >
            <div className="divide-y divide-border">
              {listingIssues.map((listing) => (
                <div
                  key={listing.id}
                  className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5 sm:py-4"
                >
                  <div className="min-w-0">
                    <span className="mb-1 inline-flex rounded-md bg-warning-soft px-2 py-0.5 text-caption font-medium text-warning">
                      {listing.server?.moderationStatus === 'rejected'
                        ? 'Bị từ chối'
                        : 'Yêu cầu chỉnh sửa'}
                    </span>
                    <h3 className="text-body font-medium text-ink">{listing.room.title}</h3>
                    <p className="mt-1 text-sm text-muted">
                      {listing.server?.reason || 'Tin cần chỉnh sửa theo kết quả kiểm duyệt.'}
                    </p>
                  </div>
                  <Link
                    href={`/landlord/listings/new?edit=${listing.id}&step=5`}
                    className="button-outline w-full shrink-0 text-sm sm:w-auto"
                  >
                    Chỉnh sửa tin
                  </Link>
                </div>
              ))}
            </div>
          </Panel>
        </div>
      )}

      <div id="lich-xem-phong" className={`${styles.panel} mt-7 scroll-mt-28 sm:mt-8`}>
        <Panel
          title="Lịch xem phòng sắp tới"
          description="Các buổi hẹn xem phòng đã xác nhận hoặc đang chờ hai bên thống nhất."
          action={
            <Link href="/landlord/messages" className="text-link text-sm font-medium text-navy">
              <span className="sm:hidden">Tin nhắn →</span>
              <span className="hidden sm:inline">Quản lý trong Tin nhắn →</span>
            </Link>
          }
        >
          {upcomingAppointments.length > 0 ? (
            <div className="divide-y divide-border">
              {upcomingAppointments.slice(0, 4).map((apt) => {
                const thread = threadById.get(apt.conversationId);
                const listingTitle =
                  thread?.listing?.title ??
                  listings.find((l) => l.id === apt.listingId)?.room.title ??
                  'Tin đăng phòng trọ';
                const confirmed = apt.status === 'CONFIRMED';
                const waitingForLandlord = !confirmed && apt.proposedById !== session?.id;
                const Icon = confirmed ? CalendarCheck : CalendarClock;

                return (
                  <div
                    key={apt.id}
                    className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5 sm:py-4"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-surface text-navy">
                        <Icon size={18} />
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                          <h3 className="text-sm font-semibold text-ink">
                            {thread?.name ?? 'Người thuê'}
                          </h3>
                          <span
                            className={`rounded-md px-2 py-0.5 text-caption font-medium ${confirmed ? 'bg-success-soft text-success' : waitingForLandlord ? 'bg-warning-soft text-warning' : 'bg-info-soft text-navy'}`}
                          >
                            {confirmed
                              ? 'Đã xác nhận'
                              : waitingForLandlord
                                ? 'Chờ bạn xác nhận'
                                : 'Chờ người thuê xác nhận'}
                          </span>
                        </div>
                        <p className="mt-1 truncate text-sm text-ink">{listingTitle}</p>
                        <p className="mt-0.5 text-caption text-muted">
                          Thời gian hẹn: {formatAppointmentTime(apt.scheduledAt)}
                          {apt.note ? ` · Ghi chú: ${apt.note}` : ''}
                        </p>
                      </div>
                    </div>
                    <Link
                      href={`/landlord/messages?conversation=${apt.conversationId}`}
                      className="button-outline w-full shrink-0 text-sm sm:w-auto"
                    >
                      {waitingForLandlord ? 'Phản hồi lịch' : 'Mở hội thoại'}
                    </Link>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="p-4 text-sm text-muted sm:p-5">
              Chưa có lịch hẹn sắp tới. Bạn có thể hẹn xem phòng trong tin nhắn với người thuê.
            </p>
          )}
        </Panel>
      </div>

      <div className={`${styles.panel} mt-7 sm:mt-8`}>
        <RecentContacts />
      </div>

      <section
        className={`${styles.recentListings} mt-6 sm:mt-8`}
        aria-labelledby="landlord-recent-listings"
      >
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="landlord-recent-listings" className="text-lg font-semibold text-navy">
              Tin đăng gần đây
            </h2>
            <p className="mt-1 hidden text-sm text-muted sm:block">
              Theo dõi nhanh trạng thái hiển thị và mức giá của các tin bạn vừa tạo hoặc cập nhật.
            </p>
          </div>
          <Link href="/landlord/listings" className="text-link text-sm font-medium text-navy">
            <span className="sm:hidden">Tất cả ({totalListingsCount})</span>
            <span className="hidden sm:inline">Quản lý tất cả tin ({totalListingsCount})</span>
            <ArrowRight size={15} />
          </Link>
        </div>

        {loading && !recentListings.length ? (
          <div className="mt-4 rounded-xl border border-border bg-white p-6 text-sm text-muted">
            Đang tải danh sách tin đăng…
          </div>
        ) : recentListings.length > 0 ? (
          <div className="mt-3.5 grid grid-cols-1 gap-3 sm:mt-4 sm:grid-cols-2 sm:gap-5 xl:grid-cols-3">
            {recentListings.map((item) => {
              const isPublished = item.state === 'published';
              const detailHref = isPublished
                ? roomDetailsHref(item.id)
                : `/landlord/listings/new?edit=${item.id}`;
              return (
                <article
                  key={item.id}
                  className={`${styles.listing} flex min-w-0 flex-row gap-3 overflow-hidden rounded-xl border border-border bg-white p-2.5 transition-colors hover:border-navy/30 sm:flex-col sm:gap-0 sm:p-0`}
                >
                  <div
                    className={`${styles.listingImage} relative h-[104px] w-[112px] shrink-0 overflow-hidden rounded-lg bg-surface sm:h-auto sm:w-full sm:aspect-[16/10] sm:rounded-none`}
                  >
                    <Image
                      unoptimized
                      src={item.room.image.src}
                      alt={item.room.image.alt}
                      fill
                      sizes="(max-width: 639px) 112px, (max-width: 1279px) 48vw, 340px"
                      className="object-cover"
                    />
                    <div className="hidden sm:absolute sm:top-3 sm:left-3 sm:block">
                      <StateBadge state={item.state} />
                    </div>
                  </div>
                  <div
                    className={`${styles.listingBody} flex min-w-0 flex-1 flex-col justify-between py-0.5 sm:p-4`}
                  >
                    <div className={styles.listingContent}>
                      <div
                        className={`${styles.listingPrice} flex items-center justify-between gap-1.5`}
                      >
                        <p className="text-[15px] font-semibold tabular-nums text-navy sm:text-price">
                          {formatMoney(item.room.basePriceMonthly)}
                          <span className="ml-1 text-xs font-normal text-muted sm:text-label">
                            /tháng
                          </span>
                        </p>
                        <div className="sm:hidden">
                          <StateBadge state={item.state} />
                        </div>
                      </div>
                      <h3 className="mt-1 line-clamp-2 text-[13.5px] leading-[1.35] font-medium text-ink sm:mt-1.5 sm:text-card-title">
                        {item.room.title}
                      </h3>
                      <p className="mt-1 hidden items-start gap-1.5 text-label text-muted sm:mt-2 sm:flex">
                        <MapPin size={14} className="mt-1 shrink-0" />
                        <span className="line-clamp-1">{publicAreaLabel(item.room.property)}</span>
                      </p>
                      <p className="mt-1 text-xs text-muted sm:mt-1.5 sm:text-label">
                        {item.room.areaSqm} m²
                        <span className="mx-1.5 text-border sm:mx-2" aria-hidden="true">
                          |
                        </span>
                        {item.room.typeLabel}
                      </p>
                    </div>
                    <div className={`${styles.listingFooter} mt-2 sm:mt-auto sm:pt-4`}>
                      <div className="flex items-center justify-between gap-2 border-t border-border pt-2 sm:pt-3">
                        <Link
                          href="/landlord/listings"
                          className="text-xs font-medium text-muted hover:text-navy sm:text-caption"
                        >
                          Quản lý tin
                        </Link>
                        <Link
                          href={detailHref}
                          className="text-link text-xs font-medium text-navy sm:text-label"
                        >
                          {isPublished ? 'Xem tin công khai' : 'Tiếp tục chỉnh sửa'}{' '}
                          <ArrowRight size={13} />
                        </Link>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="mt-4 rounded-xl border border-dashed border-border bg-white p-8 text-center">
            <p className="text-body font-medium text-navy">Bạn chưa có tin đăng cho thuê nào</p>
            <p className="mt-1.5 text-sm text-muted">
              Tạo tin đăng đầu tiên với đầy đủ chi phí và hình ảnh thực tế để kết nối người thuê.
            </p>
            <PostListingLink className="button-primary mt-4">
              <Plus size={17} />
              Đăng tin cho thuê ngay
            </PostListingLink>
          </div>
        )}
      </section>
    </div>
  );
}
