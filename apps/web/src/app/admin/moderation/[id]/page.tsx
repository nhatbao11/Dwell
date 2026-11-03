import { Suspense } from 'react';
import AdminLoading from '../../loading';
import { notFound } from 'next/navigation';
import { AdminListingReviewView } from '@/features/admin/AdminListingReviewView';
import { getAdminListingIds } from '@/features/admin/data/admin.server';
export const metadata = {
  title: 'Chi tiết kiểm duyệt',
  description: 'Kiểm tra nội dung và lịch sử kiểm duyệt tin đăng mẫu.',
};
export const generateStaticParams = getAdminListingIds;
async function ListingReviewContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!(await getAdminListingIds()).some((listing) => listing.id === id)) notFound();
  return <AdminListingReviewView listingId={id} />;
}

export default function ListingReviewPage(props: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <ListingReviewContent {...props} />
    </Suspense>
  );
}
