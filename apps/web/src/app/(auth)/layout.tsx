import type { ReactNode } from 'react';
import { AuthLayout } from '@/features/auth/components/AuthLayout';

export default function AccountLayout({ children }: { children: ReactNode }) {
  return <AuthLayout>{children}</AuthLayout>;
}
