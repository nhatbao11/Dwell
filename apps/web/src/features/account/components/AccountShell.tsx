import { RequireDemoSession } from '@/components/session/RequireDemoSession';
import { UserRole } from '@dwell/types';
import type { ReactNode } from 'react';
import { SiteLayout } from '@/components/layout/SiteLayout';
import { AccountSidebar } from './AccountSidebar';
import type { AccountActivityData, AccountProfile } from '../types';

export function AccountShell({
  profile,
  savedCount,
  activity,
  children,
  activeNav = '/account',
}: {
  profile: AccountProfile;
  savedCount: number;
  activity: AccountActivityData;
  children: ReactNode;
  activeNav?: string;
}) {
  return (
    <RequireDemoSession role={UserRole.TENANT}>
      <SiteLayout
        footerVariant="compact"
        user={{ name: profile.fullName, initials: profile.initials }}
        activeNav={activeNav}
      >
        <div className="bg-surface">
          <div className="mx-auto grid min-h-[calc(100dvh-68px)] max-w-[1352px] lg:grid-cols-[232px_minmax(0,1fr)]">
            <AccountSidebar savedCount={savedCount} activity={activity} />
            <main id="noi-dung" className="tenant-workspace min-w-0">
              <div className="px-4 py-7 sm:px-8 sm:py-8">{children}</div>
            </main>
          </div>
        </div>
      </SiteLayout>
    </RequireDemoSession>
  );
}
