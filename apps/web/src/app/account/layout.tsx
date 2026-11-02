// Browser-only demo session intentionally defers these segments until hydration.
export const instant = false;
import type { ReactNode } from 'react';
import { AccountShell } from '@/features/account/components/AccountShell';
import { getAccountActivityData, getAccountProfile } from '@/features/account/data/account.server';
import { getSavedRentals } from '@/features/rentals/data/rentals.server';

export default async function AccountLayout({ children }: { children: ReactNode }) {
  const [profile, saved, activity] = await Promise.all([
    getAccountProfile(),
    getSavedRentals(),
    getAccountActivityData(),
  ]);
  return (
    <AccountShell profile={profile} savedCount={saved.length} activity={activity}>
      {children}
    </AccountShell>
  );
}
