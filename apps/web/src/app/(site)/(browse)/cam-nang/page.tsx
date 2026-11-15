import type { Metadata } from 'next';
import { publicPageMetadata } from '@/lib/seo';
import { getRentalGuides } from '@/features/guides/data/guides';
import { GuidesIndexView } from '@/features/guides/GuidesIndexView';

export const instant = false;

export function generateMetadata(): Metadata {
  return publicPageMetadata({
    title: 'Cẩm nang thuê phòng trọ, studio và căn hộ minh bạch',
    description:
      'Tổng hợp kinh nghiệm kiểm tra phòng trọ thực tế, cách tính tiền điện nước chuẩn, lưu ý đọc hợp đồng đặt cọc an toàn và thủ tục đăng ký tạm trú cho người đi thuê.',
    path: '/cam-nang',
    image: '/images/student-room.jpg',
  });
}

export default function GuidesIndexPage() {
  const articles = getRentalGuides();
  return <GuidesIndexView articles={articles} />;
}
