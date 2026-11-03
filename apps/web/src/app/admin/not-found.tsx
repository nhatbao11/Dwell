import Link from 'next/link';
import { EmptyState } from '@/components/ui/EmptyState';
export default function AdminNotFound() {
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-semibold">Không tìm thấy dữ liệu quản trị</h1>
      <EmptyState
        title="Hồ sơ hoặc tin đăng này chưa có trong bản mẫu"
        description="Đường dẫn có thể chưa chính xác. Quay lại danh sách để tiếp tục xem dữ liệu mẫu."
        actions={
          <Link href="/admin/users" className="admin-button">
            Quản lý người dùng
          </Link>
        }
      />
    </div>
  );
}
