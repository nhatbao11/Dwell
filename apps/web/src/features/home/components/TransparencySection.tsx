import { ShieldQuestion } from '@/components/ui/icons';
import type { RentalListing } from '@dwell/types';
import { CostBreakdown } from '@/features/rentals/components/CostBreakdown';
import { RoomDetailsLink } from '@/features/rentals/components/RoomDetailsLink';
import { publicAreaLabel } from '@/lib/location-label';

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
    <section id="chi-phi" className="border-t border-border bg-surface py-8 sm:py-14 xl:py-20">
      <div className="page-container grid gap-6 sm:gap-8 lg:grid-cols-[5fr_7fr] lg:gap-12 xl:gap-16">
        <div>
          <h2 className="section-title max-w-md">Ba điều bạn thấy trước khi gọi chủ nhà</h2>
          <p className="mt-2.5 max-w-md text-[13px] leading-relaxed text-muted sm:mt-4 sm:text-body">
            DWELL không cố gộp mọi thứ vào một con số “đã bao gồm”. Tiền thuê, phí định kỳ và phần
            còn thiếu được giữ ở ba vị trí riêng.
          </p>
          <div className="mt-5 space-y-4 sm:mt-9 sm:space-y-6">
            {principles.map(({ title, description }) => (
              <div key={title} className="border-t border-border pt-3.5 sm:pt-5">
                <h3 className="text-[14.5px] font-semibold text-ink sm:text-base">{title}</h3>
                <p className="mt-1.5 text-label leading-[1.65] text-muted sm:mt-2 sm:leading-[1.8]">
                  {description}
                </p>
              </div>
            ))}
          </div>
          <p className="mt-5 flex items-start gap-2 text-caption text-muted sm:mt-7">
            <ShieldQuestion size={15} className="mt-0.5 shrink-0 sm:mt-1 sm:size-4" />
            DWELL chỉ gắn nhãn xác minh sau khi thông tin tin đăng đã được đối chiếu.
          </p>
        </div>
        <div className="self-start rounded-2xl border border-border bg-white p-3.5 sm:p-6 xl:p-7">
          <div className="flex flex-col items-start gap-2 sm:flex-row sm:justify-between sm:gap-3">
            <div className="min-w-0">
              <p className="text-label text-muted">Ví dụ một bảng chi phí</p>
              <h3 className="mt-1 text-[15px] leading-snug font-semibold text-navy sm:mt-1.5 sm:text-lg sm:leading-relaxed">
                {listing.typeLabel} {listing.areaSqm} m² · {publicAreaLabel(listing.property)}
              </h3>
            </div>
          </div>
          <CostBreakdown listing={listing} />
          <div className="mt-4 flex flex-col gap-1.5 border-t border-border pt-3 sm:mt-5 sm:gap-2 sm:pt-4">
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
