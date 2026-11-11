// Client session UI resolves after hydration.
export const instant = false;
import { FeedbackPage } from '@/features/feedback/FeedbackPage';
export const metadata = { title: 'Dwell' };
export default function Page() {
  return <FeedbackPage basePath="/landlord/feedback" view="list" />;
}
