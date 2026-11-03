import {
  createParamDecorator,
  UnauthorizedException,
  type ExecutionContext,
} from "@nestjs/common";
import type { AuthenticatedRequest, AuthPrincipal } from "../auth.interface.js";

export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AuthPrincipal => {
    const principal = context
      .switchToHttp()
      .getRequest<AuthenticatedRequest>().user;
    if (!principal) throw new UnauthorizedException();
    return principal;
  },
);
