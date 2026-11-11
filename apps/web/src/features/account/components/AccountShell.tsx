import { RequireSession } from '@/components/session/RequireSession';
import { UserRole } from '@dwell/types';
import type { ReactNode } from 'react';
import { SiteLayout } from '@/components/layout/SiteLayout';
import { AccountSidebar } from './AccountSidebar';
import type { AccountActivityData } from '../types';

export function AccountShell({
  children,
  activeNav = '/account',
}: {
  activity?: AccountActivityData;
  children: ReactNode;
  activeNav?: string;
}) {
  return (
    <RequireSession role={UserRole.TENANT}>
      <SiteLayout footerVariant="compact" activeNav={activeNav} wideChrome>
        <div className="flex flex-1 flex-col bg-surface">
          <div className="mx-auto grid w-full max-w-[1352px] flex-1 lg:grid-cols-[232px_minmax(0,1fr)]">
            <AccountSidebar />
            <main
              id="noi-dung"
              className="tenant-workspace flex min-w-0 flex-col px-4 py-5 sm:px-6 sm:py-7 lg:px-8 lg:py-8"
            >
              {children}
            </main>
          </div>
        </div>
      </SiteLayout>
    </RequireSession>
  );
}
