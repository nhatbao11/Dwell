'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSession, roleSettings } from '@/lib/auth-session';
import { AccountSettingsView } from './AccountSettingsView';
import type { AccountProfile } from './types';

export function RoleSettingsRedirect({ profile }: { profile: AccountProfile }) {
  const { session, ready } = useSession();
  const router = useRouter();
  const target = roleSettings(session?.role);

  useEffect(() => {
    if (ready && session?.role && target !== '/settings') {
      router.replace(target);
    }
  }, [ready, session?.role, target, router]);

  if (ready && session?.role && target !== '/settings') {
    return <p className="text-muted">Đang mở cài đặt tài khoản…</p>;
  }

  return <AccountSettingsView profile={profile} />;
}
