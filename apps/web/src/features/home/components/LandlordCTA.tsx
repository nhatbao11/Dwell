import { RoleLink } from '@/components/session/RoleLink';
import { UserRole } from '@dwell/types';

export function LandlordCTA() {
  return (
    <section id="chu-nha" className="page-container section-space">
      <div className="rounded-2xl bg-navy px-5 py-8 sm:px-8 sm:py-9 xl:px-10 xl:py-10">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center lg:gap-10">
          <div>
            <h2 className="text-2xl leading-snug font-semibold text-white sm:text-[26px]">
              Bạn có nhà cho thuê? Đăng tin ngay.
            </h2>
            <p className="mt-2 max-w-[540px] text-label leading-[1.8] text-info-border">
              Nhập tiền thuê, từng khoản phí và điều kiện thuê một lần. Bạn thấy đúng những gì người
              thuê sẽ thấy trước khi gửi tin.
            </p>
          </div>
          <div className="shrink-0">
            <RoleLink
              role={UserRole.LANDLORD}
              href="/landlord/listings/new"
              className="button-primary w-full px-6 sm:w-auto"
            >
              ＋ Bắt đầu đăng tin
            </RoleLink>
            <p className="mt-2.5 text-caption text-info-border">
              7 bước · lưu nháp trên trình duyệt
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
