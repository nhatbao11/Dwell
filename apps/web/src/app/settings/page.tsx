// Client session UI resolves after hydration.
export const instant = false;

import type { Metadata } from 'next';
import { RequireSession } from '@/components/session/RequireSession';
import { SiteLayout } from '@/components/layout/SiteLayout';
import { RoleSettingsRedirect } from '@/features/account/RoleSettingsRedirect';
import { getAccountProfile } from '@/features/account/data/account.server';

export const metadata: Metadata = {
  title: 'Dwell',
  description: 'Thông tin cá nhân, bảo mật, thông báo và quyền riêng tư trên Dwell.',
  robots: { index: false, follow: false },
};

export default async function SettingsPage() {
  return (
    <RequireSession>
      <SiteLayout footerVariant="compact" wideChrome>
        <main id="noi-dung" className="page-container max-w-5xl py-8 sm:py-10">
          <RoleSettingsRedirect profile={await getAccountProfile()} />
        </main>
      </SiteLayout>
    </RequireSession>
  );
}
