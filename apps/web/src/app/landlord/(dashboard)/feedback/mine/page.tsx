import { FeedbackPage } from '@/features/feedback/FeedbackPage';
export const metadata = { title: 'Phản hồi của bạn' };
export default function Page() {
  return <FeedbackPage basePath="/landlord/feedback" view="list" />;
}
