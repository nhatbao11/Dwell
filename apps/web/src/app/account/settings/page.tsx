// Browser-only demo session intentionally defers these segments until hydration.
export const instant = false;
import type { Metadata } from 'next';
import { AccountSettingsView } from '@/features/account/AccountSettingsView';
import { getAccountProfile } from '@/features/account/data/account.server';

export const metadata: Metadata = {
  title: 'Cài đặt tài khoản',
  description: 'Thông tin cá nhân, bảo mật, thông báo và quyền riêng tư trên Dwell.',
};
export default async function Page() {
  return <AccountSettingsView profile={await getAccountProfile()} />;
}
