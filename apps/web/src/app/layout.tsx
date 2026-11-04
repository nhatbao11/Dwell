import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import { Suspense, type ReactNode } from 'react';
import './globals.css';
import { SessionLifecycle } from '@/components/session/SessionLifecycle';
import { ToastProvider } from '@/components/providers/ToastProvider';
import { SavedDataProvider } from '@/features/rentals/components/state/SavedDataProvider';
import {
  getSavedRentalCatalog,
  getSavedRentals,
  getSavedSearches,
} from '@/features/rentals/data/rentals.server';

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
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  interactiveWidget: 'resizes-content',
};
export const metadata: Metadata = {
  title: 'Dwell',
  description:
    'Khám phá phòng trọ, studio và căn hộ phù hợp. So sánh tiền thuê, tiền cọc và từng khoản phí rõ ràng cùng Dwell.',
  robots: { index: false, follow: false },
  icons: {
    icon: { url: '/brand/mark.svg', type: 'image/svg+xml', sizes: 'any' },
    apple: '/brand/logo-color.png',
  },
};
export default async function RootLayout({ children }: { children: ReactNode }) {
  const [catalog, defaults, searches] = await Promise.all([
    getSavedRentalCatalog(),
    getSavedRentals(),
    getSavedSearches(),
  ]);
  return (
    <html lang="vi" data-scroll-behavior="smooth" className={beVietnam.variable}>
      <body>
        <a
          href="#noi-dung"
          className="sr-only fixed top-3 left-3 z-50 rounded-lg bg-gold p-3 text-sm font-medium text-navy focus:not-sr-only"
        >
          Chuyển đến nội dung chính
        </a>
        <ToastProvider>
          <SavedDataProvider
            catalog={catalog}
            defaultIds={defaults.map((d) => d.id)}
            defaultSearches={searches}
          >
            <Suspense fallback={null}>
              <SessionLifecycle />
            </Suspense>
            {children}
          </SavedDataProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
