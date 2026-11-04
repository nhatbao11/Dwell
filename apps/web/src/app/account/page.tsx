// Client session UI resolves after hydration.
export const instant = false;
import type { Metadata } from 'next';
import { AccountOverviewView } from '@/features/account/AccountOverviewView';
import { getAccountActivityData } from '@/features/account/data/account.server';

export const metadata: Metadata = {
  title: 'Dwell',
  description: 'Theo dõi tin đã lưu, tin nhắn liên hệ và lịch xem phòng trên Dwell.',
};
export default async function Page() {
  const activity = await getAccountActivityData();
  return <AccountOverviewView activity={activity} />;
}
