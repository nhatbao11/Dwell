'use client';
import Link from 'next/link';
import { useLandlord } from './LandlordProvider';
import { Panel } from './DashboardUI';

function formatContactTime(iso?: string) {
  if (!iso) return 'Mới';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Mới';
  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(date);
}

export function RecentContacts() {
  const { threads, threadsLoading, listings } = useLandlord();
  const recentThreads = threads.slice(0, 4);

  return (
    <Panel
      title="Liên hệ mới nhất"
      description="Nội dung người thuê nhắn tin hoặc đặt lịch xem phòng cho từng tin."
      action={
        <Link href="/landlord/messages" className="text-link text-sm font-medium text-navy">
          Xem tất cả →
        </Link>
      }
    >
      {threadsLoading && !recentThreads.length ? (
        <p className="p-5 text-sm text-muted">Đang tải danh sách liên hệ…</p>
      ) : recentThreads.length ? (
        recentThreads.map((t) => {
          const last = t.messages.filter((m) => m.delivery !== 'preview').at(-1);
          const waiting = t.needsReply ?? last?.sender === 'tenant';
          const listingTitle =
            t.listing?.title ??
            listings.find((l) => l.id === t.roomId)?.room.title ??
            'Tin đăng phòng trọ';
          const preview = t.previewText || last?.text || 'Chưa có tin nhắn';
          const timeLabel = t.lastMessageAt
            ? formatContactTime(t.lastMessageAt)
            : last
              ? `${last.dayLabel} · ${last.timeLabel}`
              : 'Hội thoại mới';

          return (
            <div
              key={t.id}
              className={`grid items-center gap-2.5 border-b border-border p-4 last:border-0 sm:p-5 md:grid-cols-[minmax(170px,1.1fr)_minmax(0,1.5fr)_auto_auto] md:gap-4 ${
                t.unread ? 'border-l-[3.5px] border-l-[#1D4ED8] bg-[#EFF6FF]' : 'bg-white'
              }`}
            >
              <div className="flex min-w-0 items-center justify-between gap-2 md:justify-start md:gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="relative shrink-0">
                    <span
                      className={`flex size-9 items-center justify-center rounded-full text-sm font-semibold ${
                        t.unread
                          ? 'bg-navy text-white shadow-2xs'
                          : 'border border-border bg-surface text-muted'
                      }`}
                    >
                      {t.initials || 'NT'}
                    </span>
                    {t.unread && (
                      <span
                        aria-label="Chưa đọc"
                        className="absolute -top-0.5 -right-0.5 size-2.5 rounded-full bg-error ring-2 ring-white"
                      />
                    )}
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3
                        className={`truncate text-sm ${
                          t.unread ? 'font-bold text-navy' : 'font-medium text-ink'
                        }`}
                      >
                        {t.name}
                      </h3>
                    </div>
                    <p className="truncate text-caption text-muted">{listingTitle}</p>
                  </div>
                </div>
                <span
                  className={`shrink-0 rounded-md px-2 py-0.5 text-caption font-semibold md:hidden ${
                    t.unread
                      ? 'bg-[#1D4ED8] text-white'
                      : waiting
                        ? 'bg-warning-soft text-warning'
                        : 'bg-success-soft text-success'
                  }`}
                >
                  {t.unread ? 'Tin mới' : waiting ? 'Chờ phản hồi' : 'Đã phản hồi'}
                </span>
              </div>
              <div
                className={`min-w-0 rounded-lg px-3 py-2 md:bg-transparent md:p-0 ${
                  t.unread ? 'bg-white/80' : 'bg-surface/50'
                }`}
              >
                <p
                  className={`line-clamp-2 text-[13px] sm:text-sm ${
                    t.unread ? 'font-semibold text-ink' : 'text-muted'
                  }`}
                >
                  {preview}
                </p>
                <div className="mt-1.5 flex items-center justify-between gap-2 md:mt-1">
                  <p
                    className={`text-caption ${t.unread ? 'font-semibold text-[#1D4ED8]' : 'text-muted'}`}
                  >
                    {timeLabel}
                  </p>
                  <Link
                    href={`/landlord/messages?conversation=${t.id}`}
                    className="inline-flex min-h-8 items-center rounded-lg border border-border bg-white px-3 text-xs font-medium text-navy transition-colors hover:border-navy hover:bg-surface md:hidden"
                  >
                    {waiting || t.unread ? 'Trả lời →' : 'Xem →'}
                  </Link>
                </div>
              </div>
              <span
                className={`hidden w-fit rounded-md px-2 py-1 text-caption font-semibold md:inline-block ${
                  t.unread
                    ? 'bg-[#1D4ED8] text-white'
                    : waiting
                      ? 'bg-warning-soft text-warning'
                      : 'bg-success-soft text-success'
                }`}
              >
                {t.unread ? 'Tin mới' : waiting ? 'Chờ phản hồi' : 'Đã phản hồi'}
              </span>
              <Link
                href={`/landlord/messages?conversation=${t.id}`}
                className="button-outline hidden w-fit text-sm md:inline-flex"
              >
                {waiting || t.unread ? 'Trả lời' : 'Xem'}
              </Link>
            </div>
          );
        })
      ) : (
        <p className="p-5 text-sm text-muted">
          Chưa có người thuê nào nhắn tin liên hệ. Khi có tin nhắn hoặc đề xuất lịch xem phòng mới,
          hội thoại sẽ hiển thị tại đây.
        </p>
      )}
    </Panel>
  );
}
