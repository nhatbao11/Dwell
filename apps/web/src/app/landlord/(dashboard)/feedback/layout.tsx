// Client session UI resolves after hydration.
export const instant = false;
import type { ReactNode } from 'react';
import { FeedbackProvider } from '@/features/feedback/components/FeedbackProvider';
import { getFeedbackPreview } from '@/features/feedback/data/feedback.server';
import '@/components/ui/workspace.css';
export default async function Layout({ children }: { children: ReactNode }) {
  return <FeedbackProvider initialData={await getFeedbackPreview()}>{children}</FeedbackProvider>;
}
