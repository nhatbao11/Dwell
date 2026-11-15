import type { Metadata } from 'next';
import { publicPageMetadata } from '@/lib/seo';
import { getRentalGuides } from '@/features/guides/data/guides';
import { GuidesIndexView } from '@/features/guides/GuidesIndexView';

export const instant = false;

export function generateMetadata(): Metadata {
  return publicPageMetadata({
    title: 'Cẩm nang thuê phòng trọ, studio và căn hộ minh bạch',
    description:
      'Kinh nghiệm tìm thuê phòng trọ, studio, căn hộ dịch vụ: cách kiểm tra phòng thực tế, cách tính tiền điện nước, hợp đồng thuê nhà và lưu ý đặt cọc an toàn.',
    path: '/cam-nang',
    image: '/images/student-room.jpg',
  });
}

export default function GuidesIndexPage() {
  const articles = getRentalGuides();
  return <GuidesIndexView articles={articles} />;
}
