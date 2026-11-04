'use client';
import { Pencil } from '@/components/ui/icons';
import { DialogAction } from '@/components/ui/DialogAction';
export function ProfileEditor({ initialName }: { initialName: string }) {
  return (
    <DialogAction
      title="Thông tin cá nhân"
      label={
        <>
          <Pencil size={15} />
          Chỉnh sửa
        </>
      }
      className="button-outline text-sm"
    >
      <p className="text-body text-navy">Họ và tên: {initialName}</p>
      <p className="mt-3 text-body text-muted">
        Thông tin này lấy từ tài khoản của bạn. Chức năng cập nhật hồ sơ đang được phát triển.
      </p>
    </DialogAction>
  );
}
