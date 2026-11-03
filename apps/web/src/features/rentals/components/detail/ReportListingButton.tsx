import { Flag } from '@/components/ui/icons';
import { UserRole } from '@dwell/types';
import { RoleLink } from '@/components/session/RoleLink';
export function ReportListingButton({
  title,
  roomId,
  compact = false,
}: {
  title: string;
  roomId?: string;
  compact?: boolean;
}) {
  const params = new URLSearchParams({
    category: 'listing',
    subject: `Phản ánh tin: ${title}`.slice(0, 150),
  });
  if (roomId) params.set('room', roomId);
  return (
    <RoleLink
      role={UserRole.TENANT}
      href={`/account/feedback?${params}`}
      className="text-link px-2 py-2 text-label text-muted hover:text-error"
    >
      <Flag size={16} />
      <span>{compact ? 'Báo cáo' : 'Báo cáo tin đăng'}</span>
    </RoleLink>
  );
}
