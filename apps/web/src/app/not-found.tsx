import Link from 'next/link';
import type { Metadata } from 'next';
import { PageState } from '@/components/ui/PageState';

export const metadata: Metadata = {
  title: 'Không tìm thấy trang | Dwell',
  description: 'Trang bạn tìm có thể đã được chuyển hoặc không còn tồn tại trên Dwell.',
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <PageState
      title="Trang bạn tìm không còn ở đây"
      description="Đường dẫn có thể chưa chính xác hoặc trang đã được chuyển. Bạn có thể về trang chủ hoặc tiếp tục tìm một nơi ở phù hợp."
      actions={
        <Link href="/search" className="button-primary">
          Tìm phòng
        </Link>
      }
    />
  );
}
