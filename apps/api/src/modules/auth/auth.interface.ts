import type { RegisteredUserDto } from "./dto/register-response.dto.js";

export interface AuthPrincipal {
  sessionId: string;
  user: Omit<
    RegisteredUserDto,
    "createdAt" | "emailVerifiedAt" | "phoneVerifiedAt"
  > & {
    createdAt: Date;
    emailVerifiedAt: Date | null;
    phoneVerifiedAt: Date | null;
  };
}

export interface AuthenticatedRequest {
  headers: { authorization?: string };
  user?: AuthPrincipal;
}
