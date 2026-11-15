import type { Metadata } from 'next';
import Link from 'next/link';
import { JsonLd } from '@/components/seo/JsonLd';
import { SUPPORT_EMAIL, SUPPORT_PHONE, SUPPORT_PHONE_LABEL } from '@/config/contact';
import { absoluteUrl } from '@/config/seo';
import { publicPageMetadata } from '@/lib/seo';

export const instant = false;

export function generateMetadata(): Metadata {
  return publicPageMetadata({
    title: 'Chính sách Cookie & Quyền riêng tư',
    description:
      'Quy định về cách Dwell sử dụng cookie và công nghệ lưu trữ trình duyệt nhằm duy trì bảo mật phiên đăng nhập, ghi nhớ tùy chọn và tối ưu trải nghiệm người dùng.',
    path: '/chinh-sach-cookie',
  });
}

const COOKIE_CATEGORIES = [
  {
    title: '1. Duy trì hoạt động & Bảo mật',
    description:
      'Đảm bảo nền tảng vận hành ổn định, xác thực phiên đăng nhập, bảo vệ tài khoản người dùng và ngăn chặn các truy cập trái phép trong suốt quá trình sử dụng dịch vụ.',
  },
  {
    title: '2. Ghi nhớ tùy chọn cá nhân',
    description:
      'Lưu giữ các thiết lập và lựa chọn của bạn trên trình duyệt để duy trì sự liền mạch khi chuyển trang hoặc quay lại nền tảng trong những lần truy cập tiếp theo.',
  },
  {
    title: '3. Tối ưu trải nghiệm & Tính năng',
    description:
      'Cải thiện tốc độ phản hồi của hệ thống, hiển thị giao diện tương thích với từng thiết bị và hỗ trợ các tính năng tra cứu, kết nối thông tin hoạt động hiệu quả hơn.',
  },
  {
    title: '4. Đánh giá hiệu năng & Nâng cấp dịch vụ',
    description:
      'Ghi nhận mức độ ổn định của hệ thống và hiệu quả vận hành của các tính năng, từ đó giúp Dwell kịp thời khắc phục sự cố kỹ thuật và hoàn thiện chất lượng sản phẩm.',
  },
];

export default function CookiePolicyPage() {
  return (
    <main
      id="noi-dung"
      className="page-container py-5 sm:py-9 lg:py-14 [&_h1]:text-wrap [&_h2]:text-wrap [&_h3]:text-wrap"
    >
      <article className="mx-auto max-w-[960px]">
        <nav
          aria-label="Đường dẫn"
          className="mb-3 flex flex-wrap items-center gap-1.5 text-xs text-muted sm:mb-5 sm:gap-2 sm:text-sm"
        >
          <Link href="/" className="transition-colors hover:text-navy hover:underline">
            Trang chủ
          </Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page" className="font-medium text-navy">
            Chính sách Cookie
          </span>
        </nav>

        <header className="border-b border-border pb-5 sm:pb-7">
          <p className="eyebrow">CHÍNH SÁCH & QUYỀN RIÊNG TƯ</p>
          <h1 className="mt-1.5 text-xl leading-snug font-bold tracking-tight text-navy sm:text-2xl lg:text-3xl">
            Chính sách Cookie
          </h1>
          <p className="mt-2.5 text-[13.5px] leading-relaxed text-muted sm:text-base sm:leading-7">
            Chính sách này quy định cách Dwell sử dụng cookie và các công nghệ lưu trữ trên trình
            duyệt nhằm duy trì hoạt động của hệ thống, bảo mật tài khoản và nâng cao trải nghiệm
            người dùng trên nền tảng.
          </p>
        </header>

        <div className="mt-6 space-y-7 text-[13.5px] leading-[1.75] text-ink sm:mt-8 sm:space-y-9 sm:text-[15px] sm:leading-8">
          <section className="space-y-2.5 sm:space-y-3">
            <h2 className="text-base font-bold text-navy sm:text-lg lg:text-xl">
              1. Định nghĩa về Cookie
            </h2>
            <p>
              Cookie là các tệp dữ liệu nhỏ được trình duyệt lưu trữ trên thiết bị của bạn khi truy
              cập trang web. Bên cạnh cookie, Dwell sử dụng các cơ chế lưu trữ tiêu chuẩn trên trình
              duyệt để nhận diện phiên truy cập, duy trì kết nối ổn định và hỗ trợ các tính năng
              trên nền tảng hoạt động chính xác.
            </p>
            <p>
              Cookie không chứa mã độc và không thể tự động thu thập tệp tin hay dữ liệu cá nhân lưu
              trữ ngoài trình duyệt trên thiết bị của bạn.
            </p>
          </section>

          <section className="space-y-3.5 sm:space-y-4">
            <h2 className="text-base font-bold text-navy sm:text-lg lg:text-xl">
              2. Mục đích sử dụng Cookie
            </h2>
            <p>
              Dwell sử dụng cookie để vận hành các tính năng cốt lõi của hệ thống và nâng cao chất
              lượng dịch vụ theo bốn nhóm mục đích chính:
            </p>

            <div className="grid gap-3.5 sm:gap-4 md:grid-cols-2">
              {COOKIE_CATEGORIES.map((item) => (
                <div
                  key={item.title}
                  className="rounded-xl border border-border bg-white p-4 sm:p-5"
                >
                  <h3 className="text-sm font-semibold text-navy sm:text-base">{item.title}</h3>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-muted sm:text-sm sm:leading-7">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section className="space-y-2.5 sm:space-y-3">
            <h2 className="text-base font-bold text-navy sm:text-lg lg:text-xl">
              3. Quản lý và tùy chỉnh Cookie
            </h2>
            <p>
              Người dùng có toàn quyền kiểm soát cookie thông qua phần <strong>Cài đặt</strong> của
              trình duyệt đang sử dụng. Tại đây, bạn có thể xem danh sách cookie đã lưu, xóa dữ liệu
              cookie hiện có hoặc thiết lập chặn cookie đối với từng trang web.
            </p>
            <p>
              Việc vô hiệu hóa toàn bộ cookie trên trình duyệt có thể làm gián đoạn quá trình duy
              trì đăng nhập và ảnh hưởng đến khả năng hoạt động bình thường của một số tính năng
              trên Dwell.
            </p>
          </section>

          <section className="space-y-2.5 sm:space-y-3">
            <h2 className="text-base font-bold text-navy sm:text-lg lg:text-xl">
              4. Cập nhật chính sách & Thông tin liên hệ
            </h2>
            <p>
              Dwell có thể điều chỉnh nội dung Chính sách Cookie này để phù hợp với sự thay đổi của
              tính năng hệ thống, tiêu chuẩn an toàn thông tin hoặc quy định pháp luật hiện hành.
              Phiên bản cập nhật sẽ có hiệu lực ngay khi được đăng tải trên trang này.
            </p>
            <p>
              Mọi thắc mắc liên quan đến Chính sách Cookie, vui lòng liên hệ bộ phận hỗ trợ của
              Dwell qua email{' '}
              <a
                href={`mailto:${SUPPORT_EMAIL}`}
                className="font-semibold text-navy hover:underline"
              >
                {SUPPORT_EMAIL}
              </a>{' '}
              hoặc số điện thoại{' '}
              <a href={`tel:${SUPPORT_PHONE}`} className="font-semibold text-navy hover:underline">
                {SUPPORT_PHONE_LABEL}
              </a>
              .
            </p>
          </section>
        </div>
      </article>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'WebPage',
              '@id': absoluteUrl('/chinh-sach-cookie#webpage'),
              url: absoluteUrl('/chinh-sach-cookie'),
              name: 'Chính sách Cookie & Quyền riêng tư | Dwell',
              description:
                'Quy định về cách Dwell sử dụng cookie và công nghệ lưu trữ trình duyệt nhằm duy trì bảo mật phiên đăng nhập, ghi nhớ tùy chọn và tối ưu trải nghiệm người dùng.',
              inLanguage: 'vi-VN',
              isPartOf: { '@id': absoluteUrl('/#website') },
              publisher: { '@id': absoluteUrl('/#organization') },
              breadcrumb: { '@id': absoluteUrl('/chinh-sach-cookie#breadcrumb') },
            },
            {
              '@type': 'BreadcrumbList',
              '@id': absoluteUrl('/chinh-sach-cookie#breadcrumb'),
              itemListElement: [
                { '@type': 'ListItem', position: 1, name: 'Trang chủ', item: absoluteUrl('/') },
                {
                  '@type': 'ListItem',
                  position: 2,
                  name: 'Chính sách Cookie',
                  item: absoluteUrl('/chinh-sach-cookie'),
                },
              ],
            },
            {
              '@type': 'Organization',
              '@id': absoluteUrl('/#organization'),
              name: 'Dwell',
              url: absoluteUrl('/'),
              logo: {
                '@type': 'ImageObject',
                url: absoluteUrl('/icon-512.png'),
                width: 512,
                height: 512,
              },
            },
          ],
        }}
      />
    </main>
  );
}
