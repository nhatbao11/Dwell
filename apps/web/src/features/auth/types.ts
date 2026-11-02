import type { UserRole } from '@dwell/types';

export type AuthMode = 'login' | 'register';
export interface AuthFormValues {
  fullName: string;
  phone: string;
  email: string;
  identifier: string;
  password: string;
  confirmPassword: string;
  consent: boolean;
  role: UserRole.TENANT | UserRole.LANDLORD;
}
export type AuthFieldName = Exclude<keyof AuthFormValues, 'role'>;
export type AuthFormErrors = Partial<Record<AuthFieldName, string>>;
