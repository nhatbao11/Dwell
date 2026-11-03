'use client';
import Link from 'next/link';
import { useLandlord } from './LandlordProvider';
import { Panel } from './DashboardUI';
export function RecentContacts() {
  const { threads, listings } = useLandlord();
  return (
    <Panel
      title="Liên hệ mới nhất"
      description="Nội dung người thuê gửi cho từng tin."
      action={
        <Link href="/landlord/messages" className="text-link text-sm text-navy">
          Xem tất cả →
        </Link>
      }
      note="Tên người gửi được rút gọn. DWELL chưa xác minh danh tính trong dữ liệu mẫu."
    >
      {threads.slice(0, 3).map((t) => {
        const last = t.messages.filter((m) => m.delivery !== 'preview').at(-1);
        const waiting = last?.sender === 'tenant';
        return (
          <div
            key={t.id}
            className="grid items-center gap-3 border-b border-border p-4 last:border-0 sm:p-5 xl:grid-cols-[minmax(180px,1fr)_minmax(0,1.5fr)_auto_auto]"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-info-soft text-sm font-medium text-navy">
                {t.initials}
              </span>
              <div className="min-w-0">
                <h3 className="text-sm font-medium">{t.name}</h3>
                <p className="truncate text-caption text-muted">
                  {listings.find((l) => l.id === t.roomId)?.room.title}
                </p>
              </div>
            </div>
            <div className="min-w-0">
              <p className="line-clamp-2 text-sm">{last?.text}</p>
              <p className="mt-1 text-caption text-muted">
                {last?.dayLabel} · {last?.timeLabel}
              </p>
            </div>
            <span
              className={`w-fit rounded-md px-2 py-1 text-caption ${waiting ? 'bg-warning-soft text-warning' : 'bg-success-soft text-success'}`}
            >
              {waiting ? 'Chưa trả lời' : 'Đã trả lời'}
            </span>
            <Link
              href={`/landlord/messages?conversation=${t.id}`}
              className="button-outline w-fit text-sm"
            >
              {waiting ? 'Trả lời' : 'Xem'}
            </Link>
          </div>
        );
      })}
    </Panel>
  );
}
