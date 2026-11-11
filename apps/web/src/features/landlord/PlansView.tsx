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
      <div className="mt-4 grid grid-cols-3 gap-2 sm:mt-6 sm:grid-cols-1 sm:gap-4 md:grid-cols-3">
        {[
          {
            title: 'Lượt miễn phí',
            mobileTitle: 'Miễn phí',
            value: remaining,
            icon: Gift,
            note: accountSummary
              ? `Đã dùng ${accountSummary.usedCredits}/${accountSummary.totalCredits} lượt được cấp một lần.`
              : 'Đang tải số lượt thực tế.',
          },
          {
            title: 'Lượt đã mua',
            mobileTitle: 'Đã mua',
            value: 0,
            icon: Ticket,
            note: 'Chưa kết nối mua lượt và thanh toán.',
          },
          {
            title: 'Tổng lượt có thể sử dụng',
            mobileTitle: 'Khả dụng',
            value: remaining,
            icon: Layers,
            note: 'Chỉ trừ lượt khi công khai tin thành công.',
          },
        ].map(({ title, mobileTitle, value, icon: Icon, note }) => (
          <div
            key={title}
            className="min-w-0 rounded-xl border border-border bg-white p-2.5 sm:p-4"
          >
            <p className="flex items-center gap-1.5 text-xs font-medium text-navy sm:gap-2 sm:text-sm">
              <Icon size={15} className="shrink-0 sm:size-[17px]" />
              <span className="truncate sm:hidden">{mobileTitle}</span>
              <span className="hidden sm:inline">{title}</span>
            </p>
            <p className="mt-1.5 text-lg font-semibold tabular-nums text-navy sm:mt-4 sm:text-3xl">
              {value}
              <span className="ml-1 text-[11px] font-normal text-muted sm:ml-2 sm:text-sm">
                <span className="sm:hidden">lượt</span>
                <span className="hidden sm:inline">lượt còn có thể đăng</span>
              </span>
            </p>
            <progress
              aria-label={`${title}: ${value} lượt còn lại`}
              value={value}
              max={title === 'Lượt miễn phí' ? 3 : 5}
              className="mt-4 hidden h-1.5 w-full accent-navy sm:block"
            />
            <p className="mt-4 hidden text-sm text-muted sm:block">{note}</p>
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
      <section id="cac-goi" className="mt-6 scroll-mt-5 sm:mt-8">
        <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3">
          <h2 className="text-[16px] font-semibold text-navy sm:text-xl">Chọn gói đăng tin</h2>
          <p className="rounded-lg bg-warning-soft px-2.5 py-1 text-caption text-warning sm:px-3 sm:py-2">
            Bảng giá mẫu, chưa được phê duyệt
          </p>
        </div>
        <p className="mt-1.5 text-[12.5px] text-muted sm:mt-2 sm:text-sm">
          Đăng tin lẻ khi cần thêm một tin, hoặc chọn combo.
        </p>
        <div className="mt-3 grid gap-2 sm:mt-4 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">
          {offers.map((o) => (
            <div
              key={o.name}
              className="flex items-center justify-between gap-2 rounded-xl border border-border bg-white px-3 py-2.5 sm:flex-col sm:items-stretch sm:justify-start sm:p-4"
            >
              <div className="flex min-w-0 items-center gap-1.5 sm:block">
                <h3 className="truncate text-[13px] font-semibold text-navy sm:text-base">
                  {o.name}
                </h3>
                <span className="shrink-0 text-xs text-muted sm:hidden">
                  · {o.count} lượt · {o.days} ngày
                </span>
              </div>
              <p className="hidden text-2xl font-semibold tabular-nums text-navy sm:mt-4 sm:block">
                {formatMoney(o.price)}
              </p>
              <dl className="mt-4 hidden space-y-2 text-sm sm:block">
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">Số lượt</dt>
                  <dd>{o.count} lượt đăng</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">Hạn sử dụng</dt>
                  <dd>{o.days} ngày</dd>
                </div>
              </dl>
              <p className="mt-3 hidden text-sm text-muted sm:block">
                {formatMoney(o.price / o.count)}/lượt
              </p>
              {o.count > 1 && (
                <p className="mt-2 hidden text-sm text-navy sm:block">
                  Tiết kiệm {formatMoney(o.count * 29000 - o.price)} so với mua lẻ.
                </p>
              )}
              <div className="flex shrink-0 items-center gap-2 sm:mt-auto sm:block">
                <span className="text-sm font-bold tabular-nums text-navy sm:hidden">
                  {formatMoney(o.price)}
                </span>
                <button
                  type="button"
                  disabled
                  className="min-h-8 rounded-lg bg-surface px-2.5 py-1 text-xs text-muted disabled:cursor-not-allowed sm:mt-3 sm:min-h-11 sm:w-full sm:px-3 sm:py-2 sm:text-sm"
                >
                  Chưa mở bán
                </button>
              </div>
            </div>
          ))}
        </div>
        <p className="mt-3 flex gap-2 text-caption text-muted">
          <Info size={14} className="mt-1 shrink-0" />
          Giá chỉ minh họa. Không có yêu cầu thanh toán hoặc giao dịch mua lượt nào được thực hiện.
        </p>
      </section>
      <section className="mt-6 sm:mt-8">
        <h2 className="mb-3 text-[16px] font-semibold text-navy sm:mb-4 sm:text-xl">Gói của tôi</h2>
        <Panel
          title={`Lượt miễn phí · Còn ${remaining} lượt đăng`}
          description="Lượt chào mừng dành cho tài khoản chủ nhà"
          action={
            <Link href="/landlord/listings/new" className="button-outline text-sm">
              Đăng tin mới →
            </Link>
          }
        >
          <div className="grid grid-cols-2 gap-3.5 p-3.5 text-[13px] sm:grid-cols-4 sm:gap-5 sm:p-5 sm:text-sm">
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
      <section className="mt-6 sm:mt-8">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2.5 sm:mb-4 sm:gap-3">
          <h2 className="text-[16px] font-semibold text-navy sm:text-xl">Lịch sử giao dịch</h2>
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
        <div className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-white md:hidden">
          {tab === 'usage' ? (
            listings.filter((l) => l.state !== 'draft' && l.state !== 'hidden').length > 0 ? (
              listings
                .filter((l) => l.state !== 'draft' && l.state !== 'hidden')
                .map((l) => (
                  <div key={l.id} className="space-y-2 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <p className="min-w-0 font-medium text-ink">{l.room.title}</p>
                      <div className="shrink-0">
                        <StateBadge state={l.state} />
                      </div>
                    </div>
                    <p className="text-sm text-ink">
                      {l.state === 'pending'
                        ? 'Tin đang chờ duyệt · Chưa trừ lượt'
                        : l.state === 'expired'
                          ? 'Hết hạn · Không đổi số lượt'
                          : 'Đã sử dụng 1 lượt · Nguồn: Miễn phí'}
                    </p>
                    <p className="text-caption text-muted">
                      Cập nhật {formatDate(l.room.updatedAt)}
                    </p>
                  </div>
                ))
            ) : (
              <p className="p-4 text-sm text-muted">Chưa có hoạt động sử dụng lượt đăng.</p>
            )
          ) : (
            <p className="p-4 text-sm text-muted">Chưa có giao dịch thanh toán.</p>
          )}
        </div>
        <div
          className="hidden overflow-x-auto rounded-xl border border-border bg-white md:block"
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
                listings.filter((l) => l.state !== 'draft' && l.state !== 'hidden').length > 0 ? (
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
                      Chưa có hoạt động sử dụng lượt đăng.
                    </td>
                  </tr>
                )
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
        <h2 className="flex flex-wrap items-center gap-2 font-semibold text-navy">
          <span>Dịch vụ hỗ trợ tìm người thuê</span>
          <span className="rounded bg-surface px-2 py-1 text-caption font-normal text-muted">
            Đang phát triển
          </span>
        </h2>
        <p className="mt-3 text-sm text-muted">
          Hỗ trợ kết nối người thuê phù hợp, phối hợp lịch xem phòng và theo dõi kết quả giao dịch.
          Tính năng đang trong lộ trình ra mắt.
        </p>
        <p className="mt-4 border-t border-border pt-4 text-sm text-muted">
          DWELL không tự động thu hoa hồng từ các tin đăng thông thường.
        </p>
      </section>
    </>
  );
}
