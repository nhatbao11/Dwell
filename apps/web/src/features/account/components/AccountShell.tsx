import type { ReactNode } from 'react';
import { SiteLayout } from '@/components/layout/SiteLayout';
import { AccountSidebar } from './AccountSidebar';
import type { AccountActivityData, AccountProfile } from '../types';

export function AccountShell({
  profile,
  savedCount,
  activity,
  children,
}: {
  profile: AccountProfile;
  savedCount: number;
  activity: AccountActivityData;
  children: ReactNode;
}) {
  return (
    <SiteLayout
      footerVariant="compact"
      user={{ name: profile.fullName, initials: profile.initials }}
      activeNav="/account"
    >
      <div className="grid min-h-[calc(100dvh-68px)] bg-surface lg:grid-cols-[232px_minmax(0,1fr)]">
        <AccountSidebar savedCount={savedCount} activity={activity} />
        <main id="noi-dung" className="min-w-0">
          <div className="mx-auto max-w-[1120px] px-4 py-7 sm:px-8 sm:py-8">{children}</div>
        </main>
      </div>
    </SiteLayout>
  );
}
