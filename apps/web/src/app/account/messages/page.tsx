// Browser-only demo session intentionally defers these segments until hydration.
export const instant = false;
import { Suspense } from 'react';
import type { Metadata } from 'next';
import { MessagesPageView } from '@/features/account/MessagesPageView';

export const metadata: Metadata = {
  title: 'Tin nhắn liên hệ',
  description: 'Trao đổi với người đăng về từng căn nhà bạn quan tâm trên Dwell.',
};
export default function Page() {
  return (
    <Suspense
      fallback={
        <div aria-busy="true">
          <h1 className="section-title">Tin nhắn liên hệ</h1>
          <div className="mt-6 h-[600px] animate-pulse rounded-xl bg-white" />
        </div>
      }
    >
      <MessagesPageView />
    </Suspense>
  );
}
