'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { UserRole } from '@dwell/types';
import { Flag } from '@/components/ui/icons';
import { useSession } from '@/lib/auth-session';
import { useToast } from '@/components/providers/ToastProvider';

export function ReportListingButton({
  title,
  roomId,
  compact = false,
  variant = 'link',
}: {
  title: string;
  roomId?: string;
  compact?: boolean;
  variant?: 'link' | 'heading';
}) {
  const { session, ready } = useSession();
  const router = useRouter();
  const { notify } = useToast();

  const query = new URLSearchParams({
    category: 'listing',
    ...(roomId ? { room: roomId } : {}),
    roomTitle: title,
    subject: `Báo cáo tin đăng: ${title}`.slice(0, 150),
  }).toString();

  const basePath = session?.role === UserRole.LANDLORD ? '/landlord/feedback' : '/account/feedback';
  const targetHref = `${basePath}?${query}`;

  return (
    <Link
      href={targetHref}
      onClick={(event) => {
        if (!ready) {
          event.preventDefault();
          return;
        }
        if (!session) {
          event.preventDefault();
          notify({
            id: 'report-auth',
            tone: 'info',
            message: 'Đăng nhập để báo cáo tin.',
          });
          router.push(`/login?next=${encodeURIComponent(`/account/feedback?${query}`)}`);
          return;
        }
        if (session.role === UserRole.ADMIN) {
          event.preventDefault();
          router.push('/admin/moderation');
          return;
        }
        if (
          session.role !== UserRole.TENANT &&
          session.role !== UserRole.LANDLORD &&
          !session.roles.includes(UserRole.TENANT)
        ) {
          event.preventDefault();
          notify({
            id: 'report-role',
            tone: 'info',
            message: 'Đăng ký Người thuê để báo cáo.',
          });
          router.push(
            `/register?role=${UserRole.TENANT}&next=${encodeURIComponent(`/account/feedback?${query}`)}`,
          );
        }
      }}
      className={
        variant === 'heading'
          ? 'button-outline text-muted shrink-0 whitespace-nowrap transition-colors hover:border-error/40 hover:bg-error-soft/50 hover:text-error sm:border-transparent sm:bg-transparent sm:px-2.5 sm:hover:border-transparent sm:hover:bg-transparent'
          : 'text-link px-2 py-2 text-label text-muted shrink-0 whitespace-nowrap transition-colors hover:text-error'
      }
    >
      <Flag size={16} className="shrink-0" />
      {compact ? (
        <span>Báo cáo</span>
      ) : variant === 'heading' ? (
        <>
          <span className="sm:hidden">Báo cáo</span>
          <span className="hidden sm:inline">Báo cáo tin đăng</span>
        </>
      ) : (
        <span>Báo cáo tin đăng</span>
      )}
    </Link>
  );
}
