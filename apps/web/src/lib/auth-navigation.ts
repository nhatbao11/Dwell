import type { AuthUser, UserRole } from '@dwell/types';

export type WorkspaceRole = UserRole;
/** Presentation/navigation priority only; never implies permission inheritance. */
export const ROLE_PRIORITY = ['ADMIN', 'COLLABORATOR', 'LANDLORD', 'TENANT'] as const;
export const ROLE_LABELS: Record<string, string> = {
  ADMIN: 'Admin',
  COLLABORATOR: 'Cộng tác viên',
  LANDLORD: 'Chủ nhà',
  TENANT: 'Người thuê',
};
export const WORKSPACE_LABELS: Record<string, string> = {
  ADMIN: 'Khu vực quản trị',
  COLLABORATOR: 'Khu vực cộng tác viên',
  LANDLORD: 'Khu vực chủ nhà',
  TENANT: 'Khu vực người thuê',
};
export function sortRoles(roles: readonly string[]): string[] {
  const rank = (role: string) => {
    const value = (ROLE_PRIORITY as readonly string[]).indexOf(role);
    return value < 0 ? ROLE_PRIORITY.length : value;
  };
  return [...new Set(roles)].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
}
export function defaultWorkspaceRole(roles: readonly string[]): WorkspaceRole | undefined {
  return ROLE_PRIORITY.find((role) => roles.includes(role)) as WorkspaceRole | undefined;
}
const workspacePaths = [
  ['/admin', 'ADMIN'],
  ['/collaborator', 'COLLABORATOR'],
  ['/landlord', 'LANDLORD'],
  ['/account', 'TENANT'],
  ['/saved', 'TENANT'],
] as const;
function internalPath(next: string | null) {
  return next && next.startsWith('/') && !next.startsWith('//') && !/[\\\u0000- ]/.test(next)
    ? next.split(/[?#]/)[0]
    : null;
}
export function workspaceRoleForPath(next: string | null): WorkspaceRole | undefined {
  const path = internalPath(next);
  return workspacePaths.find(
    ([prefix]) => path === prefix || path?.startsWith(`${prefix}/`),
  )?.[1] as WorkspaceRole | undefined;
}
export interface WebSession {
  id: string;
  name: string;
  email: string;
  phone: string;
  role?: WorkspaceRole;
  roles: string[];
  sample: false;
  emailVerifiedAt: string | null;
  phoneVerifiedAt: string | null;
}
export function roleHome(role: WorkspaceRole) {
  if (role === 'ADMIN') return '/admin/users';
  if (role === 'COLLABORATOR') return '/collaborator';
  return role === 'LANDLORD' ? '/landlord' : '/account';
}
export function roleSettings(role?: WorkspaceRole) {
  if (!role) return '/settings';
  if (role === 'ADMIN') return '/admin/settings';
  if (role === 'COLLABORATOR') return '/collaborator/settings';
  return role === 'LANDLORD' ? '/landlord/settings' : '/account/settings';
}
export function sessionHome(session: Pick<WebSession, 'role'>) {
  return session.role ? roleHome(session.role) : '/settings';
}
export function toWebSession(user: AuthUser, preferred?: string | null): WebSession {
  const role =
    preferred &&
    user.roles.includes(preferred) &&
    (ROLE_PRIORITY as readonly string[]).includes(preferred)
      ? (preferred as WorkspaceRole)
      : defaultWorkspaceRole(user.roles);
  return {
    id: user.id,
    name: user.fullName,
    email: user.email,
    phone: user.phone,
    role,
    roles: sortRoles(user.roles),
    sample: false,
    emailVerifiedAt: user.emailVerifiedAt,
    phoneVerifiedAt: user.phoneVerifiedAt,
  };
}
export function safeDestination(next: string | null, session: WebSession) {
  const path = internalPath(next);
  if (!path || !next) return sessionHome(session);
  const role = workspaceRoleForPath(next);
  if (role) return session.roles.includes(role) ? next : sessionHome(session);
  return path === '/settings' ||
    path === '/dashboard' ||
    path === '/search' ||
    /^\/rooms\/[a-z0-9-]+$/i.test(path)
    ? next
    : sessionHome(session);
}
export function initials(name: string) {
  return (
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(-2)
      .map((value) => value[0])
      .join('')
      .toUpperCase() || 'DW'
  );
}
