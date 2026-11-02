import Link from 'next/link';
import { PageState } from '@/components/ui/PageState';

export default function RoomNotFound() {
  return (
    <PageState
      label="Không tìm thấy tin đăng"
      title="Phòng bạn tìm chưa có trên Dwell"
      description="Tin có thể đã được gỡ hoặc đường dẫn chưa chính xác. Bạn có thể quay lại để khám phá các không gian khác."
      actions={
        <Link href="/search" className="button-primary">
          Quay lại tìm phòng
        </Link>
      }
    />
  );
}
