// Client session UI resolves after hydration.
export const instant = false;
import { Suspense } from 'react';
import { FeedbackPage } from '@/features/feedback/FeedbackPage';
export const metadata = { title: 'Dwell' };
async function Content({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <FeedbackPage basePath="/landlord/feedback" view="detail" id={id} />;
}
export default function Page(props: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<p className="p-5 text-muted">Đang tải phản hồi…</p>}>
      <Content {...props} />
    </Suspense>
  );
}
