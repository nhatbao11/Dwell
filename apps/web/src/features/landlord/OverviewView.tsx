'use client';
import Link from 'next/link';
import { Home, MessageCircle, CircleAlert, Eye, ArrowUpRight, Info } from '@/components/ui/icons';
import { useLandlord } from './components/LandlordProvider';
import { PageHeading, Panel } from './components/DashboardUI';
import { RecentContacts } from './components/RecentContacts';
export function OverviewView() {
  const { listings, threads, snapshot, listingMeta } = useLandlord();
  const issues = listings.filter((l) => l.issue);
  const stats = [
    {
      label: 'Tin đang hiển thị',
      value: listingMeta?.counts?.published ?? 0,
      detail: `trên ${listingMeta?.counts?.all ?? 0} tin đã tạo`,
      icon: Home,
      href: '/landlord/listings?status=published',
    },
    {
      label: 'Liên hệ chưa trả lời',
      value: threads.filter(
        (t) => t.messages.filter((m) => m.delivery !== 'preview').at(-1)?.sender === 'tenant',
      ).length,
      detail: `trong ${threads.length} hội thoại đã nhận`,
      icon: MessageCircle,
      href: '/landlord/messages?status=waiting',
    },
    {
      label: 'Tin cần xử lý',
      value: issues.length,
      detail: 'cần bổ sung thông tin',
      icon: CircleAlert,
      href: '#can-xu-ly',
    },
    {
      label: 'Lượt xem',
      value: listings.reduce((s, l) => s + l.views, 0),
      detail: 'Chưa bật thống kê lượt xem',
      icon: Eye,
      href: '/landlord/listings',
    },
  ];
  return (
    <>
      <PageHeading
        title="Tổng quan"
        description="Theo dõi tin đăng, liên hệ từ người thuê và những việc cần xử lý."
        action
      />
      <div className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(({ label, value, detail, icon: Icon, href }) => (
          <Link
            href={href}
            key={label}
            className="rounded-xl border border-border bg-white p-4 transition-colors hover:border-navy/30"
          >
            <div className="flex items-center gap-2 text-sm text-navy">
              <Icon size={17} />
              {label}
              <ArrowUpRight size={15} className="ml-auto text-muted" />
            </div>
            <p className="mt-3 text-3xl font-semibold tabular-nums text-navy">{value}</p>
            <p className="mt-1 text-sm text-muted">{detail}</p>
          </Link>
        ))}
      </div>
      <p className="mt-3 flex items-center gap-2 text-caption text-muted">
        <Info size={14} />
        Dữ liệu tin đăng từ tài khoản{snapshot ? ` · ${snapshot}` : ''}
      </p>
      <div id="can-xu-ly" className="mt-8 scroll-mt-6">
        <Panel
          title="Việc cần xử lý"
          description="Những thông tin cần bạn bổ sung hoặc cập nhật."
          action={
            <span className="rounded bg-warning-soft px-2 text-caption text-warning">
              {issues.length} việc
            </span>
          }
          note="Tin đang chờ duyệt được theo dõi ở mục Tin đăng, không tự động tính là việc cần bổ sung."
        >
          {issues.length ? (
            issues.map((l) => (
              <div
                key={l.id}
                className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4 last:border-0"
              >
                <div>
                  <h3 className="text-body font-medium">{l.room.title}</h3>
                  <p className="mt-1 text-sm text-muted">
                    {l.issue === 'moderation'
                      ? l.server?.reason || 'Tin cần chỉnh sửa theo kết quả kiểm duyệt.'
                      : l.issue === 'fees'
                        ? 'Chưa cung cấp đầy đủ thông tin các khoản phí.'
                        : 'Thiếu hình ảnh theo yêu cầu đăng tin.'}
                  </p>
                </div>
                <Link
                  href={`/landlord/listings/new?edit=${l.id}&step=${l.issue === 'moderation' ? 6 : l.issue === 'fees' ? 4 : 3}`}
                  className="button-outline text-sm"
                >
                  {l.issue === 'moderation'
                    ? 'Xem yêu cầu chỉnh sửa'
                    : l.issue === 'fees'
                      ? 'Bổ sung phí'
                      : 'Bổ sung ảnh'}
                </Link>
              </div>
            ))
          ) : (
            <p className="p-5 text-sm text-muted">Không có việc cần xử lý.</p>
          )}
        </Panel>
      </div>
      <div className="mt-8">
        <RecentContacts />
      </div>
    </>
  );
}
