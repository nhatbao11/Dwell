import Image from 'next/image';
import Link from 'next/link';
import { Mail, Phone } from '@/components/ui/icons';
import { FOOTER_RENTAL_LINKS } from '@/config/navigation';
import { listingSearchHref } from '@/lib/routes';
import { UserRole } from '@dwell/types';
import { RoleLink } from '@/components/session/RoleLink';
import { PreviewAction } from '@/components/ui/PreviewAction';

export function Footer({ variant = 'full' }: { variant?: 'full' | 'compact' }) {
  if (variant === 'compact')
    return (
      <footer className="bg-surface">
        <div className="page-container flex flex-col justify-between gap-5 py-8 lg:flex-row lg:items-center">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <Link href="/" aria-label="Dwell — Trang chủ">
              <Image
                src="/brand/logo-color.png"
                alt="DWELL"
                width={79}
                height={36}
                className="h-8 w-auto"
              />
            </Link>
            <p className="text-label text-muted">An cư bắt đầu từ sự an tâm.</p>
            <Link
              href="/explore"
              className="text-sm font-medium text-navy underline underline-offset-4"
            >
              Khám phá tất cả chức năng
            </Link>
          </div>
          <p className="max-w-[520px] text-caption text-muted lg:text-right">
            Bản dựng giao diện. Tin đăng, giá, hình ảnh và liên hệ trong trang là dữ liệu mẫu, chưa
            được xác minh.
          </p>
        </div>
      </footer>
    );

  return (
    <footer className="mt-12 border-t border-border sm:mt-16 xl:mt-24">
      <div className="page-container pt-14 pb-7 sm:pt-16">
        <div className="grid grid-cols-2 gap-x-8 gap-y-10 md:grid-cols-4 xl:grid-cols-[2fr_1fr_1fr_1fr_1fr]">
          <div className="col-span-2 md:col-span-4 xl:col-span-1">
            <Link href="/" aria-label="Dwell — Trang chủ">
              <Image
                src="/brand/logo-color.png"
                alt="DWELL"
                width={90}
                height={41}
                className="h-9 w-auto"
              />
            </Link>
            <p className="mt-5 max-w-[290px] text-label leading-relaxed text-muted">
              An cư bắt đầu từ sự an tâm. Nền tảng cho thuê nhà có thông tin chi phí và điều kiện
              thuê rõ ràng.
            </p>
            <div
              className="mt-6 space-y-2.5 text-label text-muted"
              aria-label="Thông tin liên hệ mẫu"
            >
              <p className="flex items-start gap-2.5">
                <Phone size={15} className="mt-1 shrink-0" />
                <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="whitespace-nowrap tabular-nums">1900 6789</span>
                  <span aria-hidden="true" className="h-3 border-l border-border" />
                  <span>8:00–18:00 hằng ngày</span>
                </span>
              </p>
              <p className="flex items-center gap-2.5">
                <Mail size={15} className="shrink-0" />
                <span className="break-all">hotro@dwell.vn</span>
              </p>
              <p className="text-caption">Thông tin liên hệ mẫu, chưa hoạt động.</p>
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
                <PreviewAction label="Câu hỏi thường gặp" title="Câu hỏi thường gặp" />
              </li>
              <li>
                <RoleLink role={UserRole.TENANT} href="/account/feedback?category=listing">
                  Báo cáo tin đăng
                </RoleLink>
              </li>
              <li>
                <PreviewAction label="Quy định nội dung tin" title="Quy định nội dung tin" />
              </li>
              <li>
                <PreviewAction label="Liên hệ DWELL" title="Liên hệ DWELL" />
              </li>
            </ul>
          </div>
          <div>
            <h3 className="footer-title">Chính sách</h3>
            <ul className="footer-links">
              <li>
                <PreviewAction label="Điều khoản sử dụng" title="Điều khoản sử dụng" />
              </li>
              <li>
                <PreviewAction label="Chính sách bảo mật" title="Chính sách bảo mật" />
              </li>
              <li>
                <PreviewAction label="Quy chế hoạt động" title="Quy chế hoạt động" />
              </li>
            </ul>
          </div>
        </div>
        <div className="mt-12 flex flex-col justify-between gap-4 border-t border-border pt-6 sm:flex-row sm:items-start">
          <p className="shrink-0 text-caption text-muted">© 2026 DWELL · Find Your Place</p>
          <p className="max-w-[600px] text-caption leading-relaxed text-muted sm:text-right">
            Bản dựng giao diện. Toàn bộ tin đăng, giá, hình ảnh và liên hệ trong trang là dữ liệu
            mẫu, chưa được xác minh.
          </p>
        </div>
      </div>
    </footer>
  );
}
