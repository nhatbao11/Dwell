import { ROLE_LABELS, sortRoles } from '@/lib/auth-navigation';
import { StatusBadge } from '@/components/ui/StatusBadge';

export function RoleBadges({ roles }: { roles: readonly string[] }) {
  return (
    <span className="flex flex-wrap gap-1.5">
      {sortRoles(roles).map((role, index) => (
        <StatusBadge key={role} tone={index === 0 ? 'info' : 'neutral'}>
          {ROLE_LABELS[role] || role}
        </StatusBadge>
      ))}
      {!roles.length && <span className="text-xs text-muted">Chưa được cấp vai trò</span>}
    </span>
  );
}
