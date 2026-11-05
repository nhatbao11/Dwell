'use client';
import { useState } from 'react';
import Link from 'next/link';
import { Gift, Ticket, Layers, CalendarDays, Info } from '@/components/ui/icons';
import { useLandlord } from './components/LandlordProvider';
import { PageHeading, Panel, StateBadge } from './components/DashboardUI';
import { formatMoney, formatDate } from '@/lib/format';
const offers = [
  { name: 'Đăng tin lẻ', price: 29000, count: 1, days: 30 },
  { name: 'Combo 5', price: 119000, count: 5, days: 90 },
  { name: 'Combo 10', price: 199000, count: 10, days: 180 },
  { name: 'Combo 20', price: 349000, count: 20, days: 365 },
];
export function PlansView() {
  const { listings, accountSummary } = useLandlord();
  const [tab, setTab] = useState('usage');
  const pending = listings.filter((l) => l.state === 'pending');
  const remaining = accountSummary?.remainingCredits ?? 0;
  return (
    <>
      <PageHeading
        title="Gói tin đang dùng"
        description="Số lượt có thể đăng, thời hạn hiển thị của tin và lịch sử sử dụng lượt của tài khoản."
      />
      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {[
          {
            title: 'Lượt miễn phí',
            value: remaining,
            icon: Gift,
            note: accountSummary
              ? `Đã dùng ${accountSummary.usedCredits}/${accountSummary.totalCredits} lượt được cấp một lần.`
              : 'Đang tải số lượt thực tế.',
          },
          {
            title: 'Lượt đã mua',
            value: 0,
            icon: Ticket,
            note: 'Chưa kết nối mua lượt và thanh toán.',
          },
          {
            title: 'Tổng lượt có thể sử dụng',
            value: remaining,
            icon: Layers,
            note: 'Chỉ trừ lượt khi công khai tin thành công.',
          },
        ].map(({ title, value, icon: Icon, note }) => (
          <div key={title} className="rounded-xl border border-border bg-white p-4">
            <p className="flex gap-2 text-sm font-medium text-navy">
              <Icon size={17} />
              {title}
            </p>
            <p className="mt-4 text-3xl font-semibold text-navy">
              {value}
              <span className="ml-2 text-sm font-normal text-muted">lượt còn có thể đăng</span>
            </p>
            <progress
              aria-label={`${title}: ${value} lượt còn lại`}
              value={value}
              max={title === 'Lượt miễn phí' ? 3 : 5}
              className="mt-4 h-1.5 w-full accent-navy"
            />
            <p className="mt-4 text-sm text-muted">{note}</p>
          </div>
        ))}
      </div>
      <p className="mt-3 text-caption text-muted">
        Số lượt lấy từ tài khoản. Tin đang chờ duyệt chưa sử dụng lượt đăng.
      </p>
      <div className="mt-8">
        <Panel
          title="Mỗi lượt đăng = 30 ngày hiển thị"
          description="Thời hạn bắt đầu khi tin được duyệt và công khai."
        >
          <div className="space-y-4 p-5">
            <p className="flex flex-wrap items-center gap-3 text-sm text-navy">
              <CalendarDays size={18} />
              Gửi tin → Được duyệt → Hiển thị 30 ngày
            </p>
            <div className="grid gap-3 text-sm text-muted sm:grid-cols-3">
              <p>Chờ duyệt chưa trừ lượt chính thức.</p>
              <p>Chỉ trừ khi tin bắt đầu hiển thị.</p>
              <p>Tin hết hạn không tự động gia hạn.</p>
            </div>
            <p className="rounded-lg bg-surface p-3 text-caption text-muted">
              Lượt miễn phí được cấp một lần cho mỗi tài khoản. Ẩn tin không hoàn lại lượt đã sử
              dụng.
            </p>
          </div>
        </Panel>
      </div>
      <section id="cac-goi" className="mt-8 scroll-mt-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-semibold text-navy">Chọn gói đăng tin</h2>
          <p className="rounded-lg bg-warning-soft px-3 py-2 text-caption text-warning">
            Bảng giá mẫu, chưa được phê duyệt
          </p>
        </div>
        <p className="mt-2 text-sm text-muted">
          Đăng tin lẻ khi cần thêm một tin, hoặc chọn combo.
        </p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {offers.map((o) => (
            <div
              key={o.name}
              className="flex flex-col rounded-xl border border-border bg-white p-4"
            >
              <h3 className="font-semibold text-navy">{o.name}</h3>
              <p className="mt-4 text-2xl font-semibold tabular-nums text-navy">
                {formatMoney(o.price)}
              </p>
              <dl className="mt-4 space-y-2 text-sm">
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">Số lượt</dt>
                  <dd>{o.count} lượt đăng</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">Hạn sử dụng</dt>
                  <dd>{o.days} ngày</dd>
                </div>
              </dl>
              <p className="mt-3 text-sm text-muted">{formatMoney(o.price / o.count)}/lượt</p>
              {o.count > 1 && (
                <p className="mt-2 text-sm text-navy">
                  Tiết kiệm {formatMoney(o.count * 29000 - o.price)} so với mua lẻ.
                </p>
              )}
              <button
                type="button"
                disabled
                className="mt-auto min-h-11 rounded-lg bg-surface px-3 py-2 text-sm text-muted disabled:cursor-not-allowed"
              >
                Chưa mở bán
              </button>
            </div>
          ))}
        </div>
        <p className="mt-3 flex gap-2 text-caption text-muted">
          <Info size={14} className="mt-1 shrink-0" />
          Giá chỉ minh họa. Không có yêu cầu thanh toán hoặc giao dịch mua lượt nào được thực hiện.
        </p>
      </section>
      <section className="mt-8">
        <h2 className="mb-4 text-xl font-semibold text-navy">Gói của tôi</h2>
        <Panel
          title={`Lượt miễn phí · Còn ${remaining} lượt đăng`}
          description="Lượt chào mừng dành cho tài khoản chủ nhà"
          action={
            <Link href="/landlord/listings/new" className="button-outline text-sm">
              Đăng tin mới →
            </Link>
          }
        >
          <div className="grid grid-cols-2 gap-5 p-5 text-sm sm:grid-cols-4">
            {[
              ['Tổng lượt', accountSummary?.totalCredits ?? '…'],
              ['Đã đăng thành công', accountSummary?.usedCredits ?? '…'],
              ['Đang chờ duyệt', pending.length],
              ['Còn có thể đăng', remaining],
            ].map(([label, value]) => (
              <div key={label}>
                <p className="text-caption text-muted">{label}</p>
                <strong className="mt-1 block text-navy">{value}</strong>
              </div>
            ))}
          </div>
        </Panel>
      </section>
      <section className="mt-8">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-semibold text-navy">Lịch sử giao dịch</h2>
          <div role="group" aria-label="Lịch sử lượt đăng" className="flex gap-1">
            {[
              ['usage', 'Sử dụng lượt đăng'],
              ['payments', 'Thanh toán'],
            ].map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={tab === value}
                onClick={() => setTab(value)}
                className={`min-h-11 rounded-lg px-3 text-sm ${tab === value ? 'bg-info-soft font-medium text-navy' : 'text-muted'}`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <div
          className="overflow-x-auto rounded-xl border border-border bg-white"
          tabIndex={0}
          role="region"
          aria-label="Hoạt động tin đăng và thanh toán"
        >
          <table className="w-full min-w-[650px] text-left text-sm">
            <thead className="border-b border-border text-caption text-muted">
              <tr>
                {['Ngày giờ', 'Tin đăng hoặc gói', 'Hoạt động', 'Nguồn lượt', 'Trạng thái'].map(
                  (t) => (
                    <th scope="col" key={t} className="p-4 font-medium">
                      {t}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {tab === 'usage' ? (
                listings
                  .filter((l) => l.state !== 'draft' && l.state !== 'hidden')
                  .map((l) => (
                    <tr key={l.id} className="border-b border-border last:border-0">
                      <td className="p-4 text-muted">{formatDate(l.room.updatedAt)}</td>
                      <td className="max-w-xs p-4">{l.room.title}</td>
                      <td className="p-4">
                        {l.state === 'pending'
                          ? 'Tin đang chờ duyệt · Chưa trừ'
                          : l.state === 'expired'
                            ? 'Hết hạn · Không đổi số lượt'
                            : 'Đã sử dụng 1 lượt'}
                      </td>
                      <td className="p-4 text-muted">Miễn phí</td>
                      <td className="p-4">
                        <StateBadge state={l.state} />
                      </td>
                    </tr>
                  ))
              ) : (
                <tr>
                  <td className="p-4 text-muted" colSpan={5}>
                    Chưa có giao dịch thanh toán.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
      <section className="mt-8 rounded-xl border border-border bg-white p-5">
        <h2 className="font-semibold text-navy">
          Dịch vụ hỗ trợ tìm người thuê{' '}
          <span className="ml-2 rounded bg-surface px-2 py-1 text-caption font-normal text-muted">
            Đang phát triển
          </span>
        </h2>
        <p className="mt-3 text-sm text-muted">
          Hỗ trợ kết nối người thuê phù hợp, phối hợp lịch xem phòng và theo dõi kết quả giao dịch.
          Chưa mở sử dụng trong bản dựng này.
        </p>
        <p className="mt-4 border-t border-border pt-4 text-sm text-muted">
          DWELL không tự động thu hoa hồng từ các tin đăng thông thường.
        </p>
      </section>
    </>
  );
}
