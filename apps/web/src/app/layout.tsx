import type { Metadata, Viewport } from 'next';
import { siteUrl, SITE_DESCRIPTION } from '@/config/seo';
import localFont from 'next/font/local';
import { Suspense, type ReactNode } from 'react';
import './globals.css';
import { SessionLifecycle } from '@/components/session/SessionLifecycle';
import { BehaviorTracker } from '@/components/analytics/BehaviorTracker';
import { ToastProvider } from '@/components/providers/ToastProvider';
import { SavedDataProvider } from '@/features/rentals/components/state/SavedDataProvider';
import { getSavedRentalCatalog } from '@/features/rentals/data/rentals.server';
import { OfflineScreen } from '@/components/ui/OfflineScreen';
import { CommunicationsNotificationsProvider } from '@/features/account/components/messages/CommunicationsNotificationsProvider';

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
  metadataBase: new URL(siteUrl()),
  title: 'Dwell — Tìm phòng trọ, studio và căn hộ cho thuê',
  description: SITE_DESCRIPTION,
  applicationName: 'Dwell',
  // Routes opt in explicitly, so account, auth and operational pages stay private.
  verification: { google: process.env.GOOGLE_SITE_VERIFICATION },
  robots: { index: false, follow: false },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '48x48' },
      { url: '/icon-48.png', sizes: '48x48', type: 'image/png' },
      { url: '/icon-96.png', sizes: '96x96', type: 'image/png' },
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    shortcut: '/favicon.ico',
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
};
export default async function RootLayout({ children }: { children: ReactNode }) {
  const catalog = await getSavedRentalCatalog();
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
          <CommunicationsNotificationsProvider>
            <SavedDataProvider catalog={catalog}>
              <Suspense fallback={null}>
                <SessionLifecycle />
                <BehaviorTracker />
              </Suspense>
              {children}
              <OfflineScreen />
            </SavedDataProvider>
          </CommunicationsNotificationsProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
