import { FeedbackProvider } from '@/features/feedback/components/FeedbackProvider';
import { getFeedbackPreview } from '@/features/feedback/data/feedback.server';
import { AdminFeedbackView } from '@/features/admin/AdminFeedbackView';
export const metadata = { title: 'Dwell' };
export default async function Page() {
  return (
    <FeedbackProvider initialData={await getFeedbackPreview()}>
      <AdminFeedbackView />
    </FeedbackProvider>
  );
}
