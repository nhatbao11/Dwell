'use client';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { completeDemoLogout } from '@/lib/demo-session';
export function SessionLifecycle() {
  const path = usePathname();
  useEffect(() => {
    if (path === '/') completeDemoLogout();
  }, [path]);
  return null;
}
