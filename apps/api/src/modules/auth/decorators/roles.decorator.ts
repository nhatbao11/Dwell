import { SetMetadata } from "@nestjs/common";
export const ROLES_KEY = "dwell:roles";
// Role codes come from the role catalog; this decorator does not grant a role.
export const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);
