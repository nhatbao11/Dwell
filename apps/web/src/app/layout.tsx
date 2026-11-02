import type { Metadata } from 'next';
import localFont from 'next/font/local';
import type { ReactNode } from 'react';
import './globals.css';

const beVietnam = localFont({
  src: [
    { path: './fonts/be-vietnam-pro-regular.ttf', weight: '400', style: 'normal' },
    { path: './fonts/be-vietnam-pro-medium.ttf', weight: '500', style: 'normal' },
    { path: './fonts/be-vietnam-pro-semibold.ttf', weight: '600', style: 'normal' },
    { path: './fonts/be-vietnam-pro-bold.ttf', weight: '700', style: 'normal' },
  ],
  variable: '--font-be-vietnam',
  display: 'swap',
});
export const metadata: Metadata = {
  title: { default: 'Dwell — Tìm nơi thuộc về bạn', template: '%s | Dwell' },
  description:
    'Khám phá phòng trọ, studio và căn hộ phù hợp. So sánh tiền thuê, tiền cọc và từng khoản phí rõ ràng cùng Dwell.',
  robots: { index: false, follow: false },
  icons: { icon: '/icon.svg' },
};
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="vi" className={beVietnam.variable}>
      <body>
        <a
          href="#noi-dung"
          className="sr-only fixed top-3 left-3 z-50 rounded-lg bg-gold p-3 text-sm font-medium text-navy focus:not-sr-only"
        >
          Chuyển đến nội dung chính
        </a>
        {children}
      </body>
    </html>
  );
}
