import { FeedbackProvider } from '@/features/feedback/components/FeedbackProvider';
import { getFeedbackPreview } from '@/features/feedback/data/feedback.server';
import { AdminFeedbackView } from '@/features/admin/AdminFeedbackView';
export const metadata = { title: 'Phản hồi người dùng' };
export default async function Page() {
  return (
    <FeedbackProvider initialData={await getFeedbackPreview()}>
      <AdminFeedbackView />
    </FeedbackProvider>
  );
}
