import { SUPPORT_EMAIL, SUPPORT_PHONE, SUPPORT_PHONE_LABEL } from '@/config/contact';
import Image from 'next/image';
import Link from 'next/link';
import { Mail, Phone } from '@/components/ui/icons';
import { FOOTER_RENTAL_LINKS } from '@/config/navigation';
import { listingSearchHref } from '@/lib/routes';
import { UserRole } from '@dwell/types';
import { RoleLink } from '@/components/session/RoleLink';
import { DialogAction } from '@/components/ui/DialogAction';

export function Footer({
  variant = 'full',
  wide = false,
}: {
  variant?: 'full' | 'compact';
  wide?: boolean;
}) {
  if (variant === 'compact')
    return (
      <footer className="bg-surface">
        <div
          className={`mx-auto w-full border-t border-border ${wide ? 'max-w-[1352px]' : 'max-w-[76rem]'}`}
        >
          <div
            className={`page-container flex flex-col justify-between gap-1.5 py-3 sm:gap-3 sm:py-4 lg:flex-row lg:items-center ${wide ? 'max-w-[1352px]' : ''}`}
          >
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 sm:justify-start sm:gap-x-4 sm:gap-y-1.5">
              <div className="flex items-center gap-2.5 sm:gap-4">
                <Link href="/" aria-label="Dwell — Trang chủ" className="shrink-0">
                  <Image
                    src="/brand/logo-color.png"
                    alt="DWELL"
                    width={79}
                    height={36}
                    className="block h-6 w-auto sm:h-8"
                  />
                </Link>
                <p className="text-xs text-muted sm:text-label">An cư bắt đầu từ sự an tâm.</p>
              </div>
              <span className="text-[11px] text-muted sm:hidden">© 2026 DWELL</span>
            </div>
            <p className="text-[11px] leading-relaxed text-muted sm:text-caption lg:text-right lg:whitespace-nowrap">
              Kiểm tra kỹ thực tế căn nhà, chi phí và hợp đồng trước khi đặt cọc.
            </p>
          </div>
        </div>
      </footer>
    );

  return (
    <footer className="mt-8 border-t border-border sm:mt-16 xl:mt-24">
      <div className="page-container pt-6 pb-5 sm:pt-16 sm:pb-7">
        <div className="grid grid-cols-2 gap-x-4 gap-y-5 sm:gap-x-8 sm:gap-y-10 md:grid-cols-4 xl:grid-cols-[2fr_1fr_1fr_1fr_1fr]">
          <div className="col-span-2 border-b border-border/70 pb-4 sm:border-b-0 sm:pb-0 md:col-span-4 xl:col-span-1">
            <div className="flex items-center justify-between gap-3 sm:block">
              <Link href="/" aria-label="Dwell — Trang chủ" className="inline-block shrink-0">
                <Image
                  src="/brand/logo-color.png"
                  alt="DWELL"
                  width={106}
                  height={48}
                  className="block h-8 w-auto sm:-mt-1.5 sm:h-11"
                />
              </Link>
              <p className="text-xs font-semibold text-navy sm:mt-3 sm:text-label sm:whitespace-nowrap">
                An cư bắt đầu từ sự an tâm.
              </p>
            </div>
            <p className="mt-1.5 max-w-[340px] text-xs leading-relaxed text-muted sm:max-w-[310px] sm:text-label">
              Nền tảng cho thuê nhà có thông tin chi phí và điều kiện thuê rõ ràng.
            </p>
            <div
              className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted sm:mt-5 sm:block sm:space-y-2.5 sm:text-label"
              aria-label="Thông tin liên hệ"
            >
              <p className="flex items-center gap-1.5 sm:items-start sm:gap-2.5">
                <Phone size={14} className="shrink-0 sm:mt-1 sm:size-[15px]" />
                <span className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 sm:gap-x-2 sm:gap-y-1">
                  <a
                    href={`tel:${SUPPORT_PHONE}`}
                    className="font-medium text-ink whitespace-nowrap tabular-nums hover:underline sm:font-normal sm:text-muted"
                  >
                    {SUPPORT_PHONE_LABEL}
                  </a>
                  <span aria-hidden="true" className="h-3 border-l border-border" />
                  <span>8:00–18:00</span>
                </span>
              </p>
              <p className="flex items-center gap-1.5 sm:gap-2.5">
                <Mail size={14} className="shrink-0 sm:size-[15px]" />
                <a href={`mailto:${SUPPORT_EMAIL}`} className="break-all hover:underline">
                  {SUPPORT_EMAIL}
                </a>
              </p>
            </div>
          </div>
          <div>
            <h3 className="footer-title">Tìm nhà</h3>
            <ul className="footer-links">
              {FOOTER_RENTAL_LINKS.map((item) => (
                <li key={item.label}>
                  <Link href={listingSearchHref(undefined, item.propertyType, item.typeLabel)}>
                    {item.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link href="/#moi-dang">Tin mới đăng</Link>
              </li>
            </ul>
          </div>
          <div>
            <h3 className="footer-title">Dành cho chủ nhà</h3>
            <ul className="footer-links">
              <li>
                <RoleLink role={UserRole.LANDLORD} href="/landlord/listings/new">
                  Đăng tin cho thuê
                </RoleLink>
              </li>
              <li>
                <RoleLink role={UserRole.LANDLORD} href="/landlord">
                  Bảng điều khiển
                </RoleLink>
              </li>
              <li>
                <RoleLink role={UserRole.LANDLORD} href="/landlord/guide">
                  Hướng dẫn đăng tin
                </RoleLink>
              </li>
              <li>
                <RoleLink role={UserRole.LANDLORD} href="/landlord/messages">
                  Quản lý tin nhắn
                </RoleLink>
              </li>
            </ul>
          </div>
          <div>
            <h3 className="footer-title">Hỗ trợ</h3>
            <ul className="footer-links">
              <li>
                <DialogAction label="Câu hỏi thường gặp" title="Câu hỏi thường gặp">
                  <div className="space-y-3 text-sm leading-6 text-muted">
                    <p>
                      <strong className="text-navy">
                        1. Chi phí trên Dwell có minh bạch không?
                      </strong>{' '}
                      Mọi tin đăng đều yêu cầu kê khai rõ giá thuê cơ bản, tiền điện, nước, phí dịch
                      vụ và điều kiện hoàn cọc.
                    </p>
                    <p>
                      <strong className="text-navy">2. Làm sao để đặt lịch xem phòng?</strong> Bạn
                      có thể nhắn tin trực tiếp hoặc gửi đề xuất lịch hẹn xem phòng ngay trong trang
                      chi tiết phòng trọ.
                    </p>
                  </div>
                </DialogAction>
              </li>
              <li>
                <RoleLink role={UserRole.TENANT} href="/account/feedback?category=listing">
                  Báo cáo tin đăng
                </RoleLink>
              </li>
              <li>
                <DialogAction label="Quy định nội dung tin" title="Quy định nội dung tin">
                  <p className="text-body leading-7 text-muted">
                    Tin đăng trên Dwell phải sử dụng hình ảnh thực tế của phòng, ghi rõ địa chỉ,
                    diện tích, giá thuê cùng toàn bộ phụ phí phát sinh hàng tháng. Các tin sai sự
                    thật sẽ bị từ chối kiểm duyệt hoặc gỡ bỏ.
                  </p>
                </DialogAction>
              </li>
              <li>
                <DialogAction label="Liên hệ DWELL" title="Liên hệ DWELL">
                  <div className="space-y-2 text-body leading-7 text-muted">
                    <p>
                      Điện thoại hỗ trợ:{' '}
                      <a
                        href={`tel:${SUPPORT_PHONE}`}
                        className="font-semibold text-navy hover:underline"
                      >
                        {SUPPORT_PHONE_LABEL}
                      </a>{' '}
                      (8:00–18:00 hằng ngày)
                    </p>
                    <p>
                      Email hỗ trợ:{' '}
                      <a
                        href={`mailto:${SUPPORT_EMAIL}`}
                        className="break-all font-semibold text-navy hover:underline"
                      >
                        {SUPPORT_EMAIL}
                      </a>
                    </p>
                  </div>
                </DialogAction>
              </li>
            </ul>
          </div>
          <div>
            <h3 className="footer-title">Chính sách</h3>
            <ul className="footer-links">
              <li>
                <DialogAction label="Điều khoản sử dụng" title="Điều khoản sử dụng">
                  <p className="text-body leading-7 text-muted">
                    Khi sử dụng Dwell, người thuê và chủ nhà cam kết cung cấp thông tin trung thực,
                    tôn trọng lịch hẹn xem phòng và tuân thủ các quy định pháp luật hiện hành về
                    giao dịch thuê nhà ở.
                  </p>
                </DialogAction>
              </li>
              <li>
                <DialogAction label="Chính sách bảo mật" title="Chính sách bảo mật">
                  <p className="text-body leading-7 text-muted">
                    Dwell bảo mật thông tin định danh cá nhân và mật khẩu của người dùng. Email đăng
                    nhập không hiển thị công khai; số điện thoại chỉ dùng để kết nối liên hệ thuê
                    trọ.
                  </p>
                </DialogAction>
              </li>
              <li>
                <DialogAction label="Quy chế hoạt động" title="Quy chế hoạt động">
                  <p className="text-body leading-7 text-muted">
                    Dwell đóng vai trò nền tảng công nghệ kết nối minh bạch giữa Người thuê và Chủ
                    nhà, hỗ trợ kiểm duyệt chất lượng tin đăng, nhắn tin trực tuyến và quản lý lịch
                    hẹn xem phòng.
                  </p>
                </DialogAction>
              </li>
            </ul>
          </div>
        </div>
        <div className="mt-6 flex flex-col justify-between gap-1.5 border-t border-border pt-4 sm:mt-12 sm:flex-row sm:items-center sm:gap-4 sm:pt-6">
          <p className="shrink-0 text-[11.5px] font-medium text-muted sm:text-caption sm:font-normal">
            © 2026 DWELL · Find Your Place
          </p>
          <p className="text-[11px] leading-relaxed text-muted sm:text-right sm:text-caption lg:whitespace-nowrap">
            Nền tảng kết nối người thuê và chủ nhà minh bạch. Hãy kiểm tra kỹ thực tế căn nhà, chi
            phí và hợp đồng trước khi đặt cọc.
          </p>
        </div>
      </div>
    </footer>
  );
}
