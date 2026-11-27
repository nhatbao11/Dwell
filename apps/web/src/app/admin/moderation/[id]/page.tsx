import { Suspense } from 'react';
import AdminLoading from '../../loading';
import { notFound } from 'next/navigation';
import { AdminListingReviewView } from '@/features/admin/AdminListingReviewView';
// RequireSession withholds this page until the client session is ready.
export const instant = false;
export const metadata = {
  title: 'Dwell',
  description: 'Kiểm tra nội dung và lịch sử kiểm duyệt tin đăng.',
};
async function ListingReviewContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^(?:LST\d{3,}|[0-9a-f-]{36})$/i.test(id)) notFound();
  return <AdminListingReviewView listingId={id} />;
}

export default function ListingReviewPage(props: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <ListingReviewContent {...props} />
    </Suspense>
  );
}
