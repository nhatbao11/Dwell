import { ShieldQuestion } from '@/components/ui/icons';
import { DialogAction } from '@/components/ui/DialogAction';
import { ReportListingButton } from '@/features/rentals/components/detail/ReportListingButton';

export function RoomVerification({ title, roomId }: { title: string; roomId: string }) {
  return (
    <section className="mt-8 rounded-xl border border-border bg-surface p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <ShieldQuestion size={21} className="mt-1 shrink-0 text-navy" />
        <div>
          <h2 className="text-base font-semibold text-navy">
            Vì sao tin này chưa có nhãn xác minh
          </h2>
          <p className="mt-2 text-label leading-relaxed text-muted">
            DWELL chỉ gắn nhãn xác minh khi tin đăng đã được đối chiếu giấy tờ và tình trạng nhà.
            Tin đăng mẫu trong bản dựng này chưa qua bước đó, nên không có nhãn. Thông tin chi phí,
            điều kiện thuê và mô tả đều do người đăng cung cấp.
          </p>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1">
        <ReportListingButton roomId={roomId} title={title} />
        <DialogAction
          title="Quy định nội dung tin"
          label="Quy định nội dung tin"
          className="text-link text-label font-medium text-navy"
        >
          <p className="text-body text-muted">
            Nội dung quy định chính thức đang được hoàn thiện. Các tin đang hiển thị là dữ liệu mẫu,
            chưa qua kiểm duyệt hay xác minh.
          </p>
        </DialogAction>
      </div>
    </section>
  );
}
