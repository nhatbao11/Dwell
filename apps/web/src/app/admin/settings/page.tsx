// Client session UI resolves after hydration.
export const instant = false;
import type { Metadata } from 'next';
import { AccountSettingsView } from '@/features/account/AccountSettingsView';
import { getAccountProfile } from '@/features/account/data/account.server';

export const metadata: Metadata = {
  title: 'Dwell',
  description: 'Thông tin cá nhân, bảo mật, thông báo và quyền riêng tư trên Dwell.',
  robots: { index: false, follow: false },
};

export default async function AdminSettingsPage() {
  return <AccountSettingsView profile={await getAccountProfile()} />;
}
