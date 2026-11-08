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
      <p className="text-body font-medium text-navy">Họ và tên: {initialName}</p>
      <p className="mt-2 text-sm text-muted">
        Để thay đổi thông tin định danh hoặc số điện thoại, vui lòng liên hệ bộ phận hỗ trợ Dwell.
      </p>
    </DialogAction>
  );
}
