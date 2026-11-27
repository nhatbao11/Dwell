import { PropertyType, RoomStatus } from './enums';

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
  meta?: PaginationMeta;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  /** Optional facet counts before the current status filter. */
  counts?: Record<string, number>;
}

export interface PaginationQuery {
  page?: number;
  limit?: number;
}

export interface RoomSearchParams extends PaginationQuery {
  keyword?: string;
  propertyType?: PropertyType;
  minPrice?: number;
  maxPrice?: number;
  status?: RoomStatus;
  province?: string;
  district?: string;
  
  // Tìm kiếm theo tọa độ bán kính quanh KCN hoặc vị trí hiện tại
  latitude?: number;
  longitude?: number;
  radiusKm?: number; // Ví dụ: 3km, 5km, 10km quanh KCN
  industrialZoneId?: string; // Lọc trực tiếp quanh 1 KCN cụ thể
  
  // Tiện ích
  amenities?: string[];
  sortBy?: 'price_asc' | 'price_desc' | 'distance' | 'newest';
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  tokenType: string;
  refreshExpiresAt: string;
}

/** Public account returned by the independent Nest auth endpoints. */
export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  roles: string[];
  emailVerifiedAt: string | null;
  phoneVerifiedAt: string | null;
  createdAt: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  initialRole: 'TENANT' | 'LANDLORD';
}

export interface LoginResult extends AuthTokens {
  user: AuthUser;
}

/** Real RBAC management API; public registration never accepts privileged roles. */
export interface CreateCollaboratorRequest extends Omit<RegisterRequest, 'initialRole'> {
  reason: string;
  currentPassword: string;
}

export interface AccessUser {
  phone: string;
  emailVerifiedAt: string | null;
  phoneVerifiedAt: string | null;
  lastLoginAt: string | null;
  id: string;
  fullName: string;
  email: string;
  roles: string[];
  disabledAt: string | null;
  createdAt: string;
}
export interface RoleAuditEntry {
  id: string;
  roleCode: string | null;
  details?: Record<string, unknown> | null;
  action: 'GRANT' | 'REVOKE' | 'BOOTSTRAP_ADMIN' | 'LOCK' | 'UNLOCK' | 'REVOKE_SESSIONS';
  reason: string;
  createdAt: string;
  actor: { fullName: string; email: string } | null;
}
export interface ChangeRoleRequest { reason: string; currentPassword?: string; confirmEmail?: string; }
export interface ChangeRoleResult { changed: boolean; id?: string; roles: string[]; }

export interface AccountSummary { total: number; customers: number; staff: number; disabled: number; tenants: number; landlords: number; needsReview: number; }
export interface ManagedUserDetail extends AccessUser {
  phone: string;
  emailVerifiedAt: string | null;
  phoneVerifiedAt: string | null;
  activeSessions: number;
  lastLoginAt: string | null;
}

export interface ForgotPasswordRequest { email: string; }
export interface ForgotPasswordResult { message: string; }
export interface ResetPasswordRequest { token: string; password: string; }
export interface ResetPasswordResult { reset: boolean; }

export interface UpdateProfileRequest {
  fullName: string;
  phone: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

export interface ChangePasswordResult {
  changed: boolean;
}
