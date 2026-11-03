import { ShieldQuestion } from '@/components/ui/icons';
import type { RentalListing } from '@dwell/types';
import { CostBreakdown } from '@/features/rentals/components/CostBreakdown';
import { RoomDetailsLink } from '@/features/rentals/components/RoomDetailsLink';

const principles = [
  {
    title: 'Thông tin rõ ràng',
    description:
      'Tiền thuê, tiền cọc và từng khoản phí đứng thành dòng riêng, có cách tính đi kèm. Khoản nào người đăng chưa nhập thì ghi đúng là chưa cung cấp.',
  },
  {
    title: 'Hình ảnh thực tế',
    description:
      'Ảnh do người đăng tải lên cho chính căn nhà đó. Tin thiếu ảnh sẽ hiển thị thiếu, không lấy ảnh căn khác lấp vào.',
  },
  {
    title: 'Chi phí minh bạch',
    description:
      'Chúng tôi chỉ cộng những khoản đã biết. Phần điện theo sử dụng hay phí chưa có thông tin được để nguyên như một câu hỏi bạn nên hỏi chủ nhà.',
  },
];
export function TransparencySection({ listing }: { listing: RentalListing }) {
  return (
    <section id="chi-phi" className="mt-12 bg-surface py-12 sm:mt-16 sm:py-16 xl:mt-24 xl:py-24">
      <div className="page-container grid gap-8 lg:grid-cols-[5fr_7fr] lg:gap-12 xl:gap-16">
        <div>
          <h2 className="section-title max-w-md">Ba điều bạn thấy trước khi gọi chủ nhà</h2>
          <p className="mt-4 max-w-md text-body text-muted">
            DWELL không cố gộp mọi thứ vào một con số “đã bao gồm”. Tiền thuê, phí định kỳ và phần
            còn thiếu được giữ ở ba vị trí riêng.
          </p>
          <div className="mt-7 space-y-6 sm:mt-9">
            {principles.map(({ title, description }) => (
              <div key={title} className="border-t border-border pt-5">
                <h3 className="text-base font-semibold text-ink">{title}</h3>
                <p className="mt-2 text-label leading-[1.8] text-muted">{description}</p>
              </div>
            ))}
          </div>
          <p className="mt-7 flex items-start gap-2 text-caption text-muted">
            <ShieldQuestion size={16} className="mt-1 shrink-0" />
            DWELL chỉ gắn nhãn xác minh khi tin đăng được đối chiếu. Tin đăng trong bản dựng này
            chưa qua bước đó.
          </p>
        </div>
        <div className="self-start rounded-2xl border border-border bg-white p-4 sm:p-6 xl:p-7">
          <div className="flex flex-col items-start gap-3 sm:flex-row sm:justify-between">
            <div className="min-w-0">
              <p className="text-label text-muted">Ví dụ một bảng chi phí</p>
              <h3 className="mt-1.5 text-lg leading-relaxed font-semibold text-navy">
                {listing.typeLabel} {listing.areaSqm} m² · {listing.property.ward},{' '}
                {listing.property.district}
              </h3>
            </div>
            <span className="shrink-0 rounded-md border border-dashed border-navy/25 px-2 py-1 text-caption text-muted">
              Số liệu mẫu
            </span>
          </div>
          <CostBreakdown listing={listing} />
          <div className="mt-5 flex flex-col gap-2 border-t border-border pt-4">
            <p className="text-caption text-muted">
              Cùng cách ghi này được dùng trên mọi thẻ tin và trang chi tiết.{' '}
              {listing.fixedCostBasis}.
            </p>
            <RoomDetailsLink
              listing={listing}
              label="Xem một tin đăng →"
              className="text-link text-label font-medium text-navy"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
