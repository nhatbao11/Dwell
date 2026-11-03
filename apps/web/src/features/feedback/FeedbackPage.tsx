'use client';
import Link from 'next/link';
import { Suspense } from 'react';
import { useFeedback } from './components/FeedbackProvider';
import { feedbackIdentity } from './config';
import { useDemoSession } from '@/lib/demo-session';
import { FeedbackForm } from './components/FeedbackForm';
import { MyFeedbackList } from './components/MyFeedbackList';
import { UserFeedbackDetail } from './components/UserFeedbackDetail';
export function FeedbackPage({
  basePath = '/account/feedback',
  view = 'form',
  id,
}: {
  basePath?: string;
  view?: 'form' | 'list' | 'detail';
  id?: string;
}) {
  const { records } = useFeedback();
  const { session } = useDemoSession();
  const identity = feedbackIdentity(session);
  const count = identity ? records.filter((f) => f.userId === identity.id).length : 0;
  return (
    <div className="feedback-workspace space-y-5 text-navy">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">
            {view === 'list'
              ? 'Phản hồi của tôi'
              : view === 'detail'
                ? 'Chi tiết phản hồi'
                : 'Gửi phản hồi'}
          </h1>
          <p className="mt-1.5 text-sm text-muted">
            Chia sẻ trải nghiệm, báo cáo vấn đề hoặc góp ý để DWELL hỗ trợ bạn tốt hơn.
          </p>
        </div>
        <Link
          href={
            view === 'detail'
              ? `${basePath}/mine`
              : basePath.startsWith('/landlord')
                ? '/landlord'
                : '/account'
          }
          className="ws-link text-sm"
        >
          ← Quay lại
        </Link>
      </div>
      <nav
        aria-label="Điều hướng phản hồi"
        className="flex gap-5 overflow-x-auto border-b border-border"
      >
        <Link
          href={basePath}
          aria-current={view === 'form' ? 'page' : undefined}
          className={`shrink-0 border-b-2 py-3 text-sm ${view === 'form' ? 'border-gold font-semibold' : 'border-transparent text-muted'}`}
        >
          Gửi phản hồi mới
        </Link>
        <Link
          href={`${basePath}/mine`}
          aria-current={view !== 'form' ? 'page' : undefined}
          className={`shrink-0 border-b-2 py-3 text-sm ${view !== 'form' ? 'border-gold font-semibold' : 'border-transparent text-muted'}`}
        >
          Phản hồi của tôi{' '}
          <span className="ml-1 rounded bg-slate-100 px-2 py-0.5 text-xs">{count}</span>
        </Link>
      </nav>
      {view === 'form' ? (
        <Suspense fallback={<p>Đang mở biểu mẫu…</p>}>
          <FeedbackForm basePath={basePath} />
        </Suspense>
      ) : view === 'list' ? (
        <MyFeedbackList basePath={basePath} />
      ) : (
        <UserFeedbackDetail id={id ?? ''} basePath={basePath} />
      )}
      <p className="text-xs leading-5 text-muted">
        Bản dựng giao diện. Phản hồi chỉ lưu trong bộ nhớ của phiên xem mẫu, chưa gửi đến DWELL. Tải
        lại trang sẽ khôi phục dữ liệu ban đầu.
      </p>
    </div>
  );
}
