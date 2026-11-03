// Browser-only demo session intentionally defers these segments until hydration.
export const instant = false;
import type { ReactNode } from 'react';
import { AccountShell } from '@/features/account/components/AccountShell';
import { getAccountActivityData } from '@/features/account/data/account.server';

export default async function AccountLayout({ children }: { children: ReactNode }) {
  const activity = await getAccountActivityData();
  return <AccountShell activity={activity}>{children}</AccountShell>;
}
