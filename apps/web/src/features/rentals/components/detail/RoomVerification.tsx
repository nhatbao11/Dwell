import { ShieldQuestion } from '@/components/ui/icons';
import { DialogAction } from '@/components/ui/DialogAction';
import { ReportListingButton } from '@/features/rentals/components/detail/ReportListingButton';

export function RoomVerification({ title, roomId }: { title: string; roomId: string }) {
  return (
    <section className="mt-6 rounded-xl border border-border bg-surface p-3.5 sm:mt-8 sm:p-5">
      <div className="flex items-start gap-2.5 sm:gap-3">
        <ShieldQuestion size={18} className="mt-0.5 shrink-0 text-navy sm:mt-1 sm:size-[21px]" />
        <div>
          <h2 className="text-[14px] font-semibold text-navy sm:text-base">
            Thông tin về tin đăng này
          </h2>
          <p className="mt-1.5 text-label leading-relaxed text-muted sm:mt-2">
            Thông tin chi phí, điều kiện thuê, hình ảnh và mô tả do người đăng cung cấp. Việc duyệt
            nội dung không thay thế việc kiểm tra giấy tờ và tình trạng thực tế. Bạn nên xem phòng
            và đọc hợp đồng trước khi đặt cọc.
          </p>
        </div>
      </div>
      <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 sm:mt-3">
        <ReportListingButton roomId={roomId} title={title} />
        <DialogAction
          title="Quy định nội dung tin"
          label="Quy định nội dung tin"
          className="text-link text-label font-medium text-navy"
        >
          <p className="text-sm leading-relaxed text-muted">
            Tin đăng bắt buộc phải có hình ảnh thực tế, giá thuê và chi phí dịch vụ minh bạch. Mọi
            tin đăng sai lệch hoặc gian lận sẽ bị xử lý và gỡ bỏ.
          </p>
        </DialogAction>
      </div>
    </section>
  );
}
