import { MessageSquare } from '@/components/ui/icons';
import type { RentalListingDetail } from '@dwell/types';
import { UserRole } from '@dwell/types';
import { RoleLink } from '@/components/session/RoleLink';
export function ContactLandlord({
  room,
  compact = false,
}: {
  room: RentalListingDetail;
  compact?: boolean;
}) {
  return (
    <RoleLink
      role={UserRole.TENANT}
      href={`/account/messages?room=${encodeURIComponent(room.id)}`}
      className="flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-navy px-4 py-3 text-body font-semibold text-white transition-colors hover:bg-primary-hover"
    >
      <MessageSquare size={18} />
      {compact ? 'Liên hệ' : 'Liên hệ chủ nhà'}
    </RoleLink>
  );
}
