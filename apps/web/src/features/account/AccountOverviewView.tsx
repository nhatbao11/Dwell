'use client';
import { useSavedRentals } from '@/features/rentals/components/state/SavedDataProvider';
import Link from 'next/link';
import { Search, ArrowRight } from '@/components/ui/icons';
import type { AccountActivityData } from './types';
import { OverviewStats } from './components/OverviewStats';
import { AttentionSection } from './components/AttentionSection';
import { OverviewListingCard } from './components/OverviewListingCard';

export function AccountOverviewView({ activity }: { activity: AccountActivityData }) {
  const { items: saved, savedTotal } = useSavedRentals();
  const recent = saved.slice(0, 3);
  return (
    <>
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <h1 className="section-title">Tổng quan</h1>
          <p className="mt-2 text-body text-muted">
            Theo dõi những căn nhà bạn quan tâm, cuộc trò chuyện và lịch xem phòng.
          </p>
        </div>
        <Link href="/search" className="button-primary shrink-0 self-start">
          <Search size={17} />
          Tiếp tục tìm nhà
        </Link>
      </div>
      <nav aria-label="Thao tác nhanh" className="mt-5 flex flex-wrap gap-3">
        {[
          ['/account/search', 'Tìm gần công ty'],
          ['/account/messages', 'Liên hệ chủ nhà'],
          ['/account/viewings', 'Lịch xem phòng'],
          ['/account/feedback', 'Gửi phản hồi'],
        ].map(([href, label]) => (
          <Link key={href} href={href} className="button-outline text-sm">
            {label}
          </Link>
        ))}
      </nav>
      <OverviewStats
        savedCount={savedTotal}
        changedPriceCount={
          saved.filter((item) => item.changeAlert?.type === 'price_increased').length
        }
        activity={activity}
      />
      <AttentionSection items={activity.attention} />
      <section className="mt-8" aria-labelledby="interested-heading">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="interested-heading" className="text-lg font-semibold text-navy">
              Những căn bạn đang quan tâm
            </h2>
            <p className="mt-1 text-sm leading-6 text-muted">
              {recent.length} tin bạn lưu gần nhất. Giá và phí có thể đã thay đổi kể từ lần lưu.
            </p>
          </div>
          <Link href="/saved" className="text-link text-sm font-medium text-navy">
            Xem tất cả <ArrowRight size={15} />
          </Link>
        </div>
        {recent.length ? (
          <div className="mt-4 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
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
      <p className="mt-6 text-caption text-muted">
        Bản dựng giao diện · Tin đăng, hội thoại và lịch hẹn là dữ liệu mẫu, chưa được xác minh.
      </p>
    </>
  );
}
