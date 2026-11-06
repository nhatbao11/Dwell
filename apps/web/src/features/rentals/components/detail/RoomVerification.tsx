import { ShieldQuestion } from '@/components/ui/icons';
import { DialogAction } from '@/components/ui/DialogAction';
import { ReportListingButton } from '@/features/rentals/components/detail/ReportListingButton';

export function RoomVerification({ title, roomId }: { title: string; roomId: string }) {
  return (
    <section className="mt-8 rounded-xl border border-border bg-surface p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <ShieldQuestion size={21} className="mt-1 shrink-0 text-navy" />
        <div>
          <h2 className="text-base font-semibold text-navy">Thông tin về tin đăng này</h2>
          <p className="mt-2 text-label leading-relaxed text-muted">
            Thông tin chi phí, điều kiện thuê, hình ảnh và mô tả do người đăng cung cấp. Việc duyệt
            nội dung không thay thế việc kiểm tra giấy tờ và tình trạng thực tế. Bạn nên xem phòng
            và đọc hợp đồng trước khi đặt cọc.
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
            Người đăng cần cung cấp thông tin và hình ảnh đúng với căn nhà, khai báo rõ tiền thuê,
            các khoản phí và điều kiện thuê. Bạn có thể báo cáo tin có dấu hiệu sai lệch để Dwell
            xem xét.
          </p>
        </DialogAction>
      </div>
    </section>
  );
}
