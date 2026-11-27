import { Injectable, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { createHash, randomUUID } from "node:crypto";
import { PrismaService } from "../../database/prisma.service.js";
import {
  AuthConfig,
  ACCESS_TOKEN_TTL_SECONDS,
  SESSION_TTL_SECONDS,
  TOKEN_ISSUER,
  ACCESS_AUDIENCE,
  REFRESH_AUDIENCE,
} from "../../config/auth.config.js";
import { Prisma } from "../../generated/prisma/client.js";
import { isValidUserId } from "../../common/user-id.js";
import { PasswordService } from "./password.service.js";
import type { LoginDto } from "./dto/login.dto.js";
import type { AuthPrincipal } from "./auth.interface.js";

const publicUserSelect = {
  id: true,
  fullName: true,
  email: true,
  phone: true,
  emailVerifiedAt: true,
  phoneVerifiedAt: true,
  createdAt: true,
  roles: { select: { roleCode: true } },
} satisfies Prisma.UserSelect;
type PublicUser = Prisma.UserGetPayload<{ select: typeof publicUserSelect }>;
function serializeUser(user: PublicUser) {
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    emailVerifiedAt: user.emailVerifiedAt,
    phoneVerifiedAt: user.phoneVerifiedAt,
    createdAt: user.createdAt,
    roles: user.roles.map((role) => role.roleCode),
  };
}
function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}
interface Claims {
  sub: string;
  sid: string;
  jti: string;
  type: "access" | "refresh" | "websocket";
  exp: number;
}

@Injectable()
export class SessionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly passwords: PasswordService,
    private readonly jwt: JwtService,
    private readonly config: AuthConfig,
  ) {}

  async login(input: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: input.email.trim().toLowerCase() },
      select: { ...publicUserSelect, passwordHash: true, disabledAt: true },
    });
    const valid = await this.passwords.verify(
      input.password,
      user?.passwordHash,
    );
    if (!user || !valid || user.disabledAt) {
      throw new UnauthorizedException({
        code: "INVALID_CREDENTIALS",
        message: "Email hoặc mật khẩu không đúng.",
      });
    }
    const sessionId = randomUUID();
    const expiresAt = new Date(Date.now() + SESSION_TTL_SECONDS * 1000);
    const prepared = await this.signTokens(user.id, sessionId, expiresAt);
    await this.prisma.$transaction(async (tx) => {
      // Serialize account disabling/deletion with session creation.
      const active = await tx.$queryRaw<{ id: string }[]>(
        Prisma.sql`SELECT id FROM dwell.users WHERE id = ${user.id} AND disabled_at IS NULL AND password_hash = ${user.passwordHash} FOR UPDATE`,
      );
      if (!active.length) throw new UnauthorizedException();
      await tx.authSession.create({
        data: {
          id: sessionId,
          userId: user.id,
          expiresAt,
          tokens: {
            create: {
              id: prepared.refreshId,
              tokenHash: prepared.refreshHash,
              expiresAt: prepared.refreshExpiresAtDate,
            },
          },
        },
      });
    });
    // Do not spread the login DB record: it includes the credential hash.
    return { ...prepared.tokens, user: serializeUser(user) };
  }

  private async verify(
    token: string,
    type: "access" | "refresh" | "websocket",
  ): Promise<Claims> {
    let claims: Partial<Claims>;
    try {
      claims = await this.jwt.verifyAsync<Partial<Claims>>(token, {
        secret:
          type === "refresh"
            ? this.config.refreshSecret
            : this.config.accessSecret,
        algorithms: ["HS256"],
        issuer: TOKEN_ISSUER,
        audience: type === "refresh" ? REFRESH_AUDIENCE : ACCESS_AUDIENCE,
      });
    } catch {
      throw new UnauthorizedException();
    }
    const uuid =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (
      claims.type !== type ||
      !isValidUserId(claims.sub) ||
      typeof claims.sid !== "string" ||
      !uuid.test(claims.sid) ||
      typeof claims.jti !== "string" ||
      !uuid.test(claims.jti) ||
      typeof claims.exp !== "number"
    )
      throw new UnauthorizedException();
    return claims as Claims;
  }

  private async signTokens(userId: string, sessionId: string, expiresAt: Date) {
    const refreshId = randomUUID();
    const refreshExp = Math.floor(expiresAt.getTime() / 1000);
    const refreshExpiresAtDate = new Date(refreshExp * 1000);
    const [accessToken, refreshToken] = await Promise.all([
      this.jwt.signAsync(
        { sub: userId, sid: sessionId, type: "access" },
        {
          secret: this.config.accessSecret,
          algorithm: "HS256",
          issuer: TOKEN_ISSUER,
          audience: ACCESS_AUDIENCE,
          jwtid: randomUUID(),
          expiresIn: ACCESS_TOKEN_TTL_SECONDS,
        },
      ),
      this.jwt.signAsync(
        { sub: userId, sid: sessionId, type: "refresh", exp: refreshExp },
        {
          secret: this.config.refreshSecret,
          algorithm: "HS256",
          issuer: TOKEN_ISSUER,
          audience: REFRESH_AUDIENCE,
          jwtid: refreshId,
        },
      ),
    ]);
    return {
      refreshId,
      refreshHash: hashToken(refreshToken),
      refreshExpiresAtDate,
      tokens: {
        accessToken,
        refreshToken,
        tokenType: "Bearer",
        expiresIn: ACCESS_TOKEN_TTL_SECONDS,
        refreshExpiresAt: refreshExpiresAtDate.toISOString(),
      },
    };
  }

  private async issueTokens(
    tx: Prisma.TransactionClient,
    userId: string,
    sessionId: string,
    expiresAt: Date,
  ) {
    const prepared = await this.signTokens(userId, sessionId, expiresAt);
    await tx.refreshToken.create({
      data: {
        id: prepared.refreshId,
        sessionId,
        tokenHash: prepared.refreshHash,
        expiresAt: prepared.refreshExpiresAtDate,
      },
    });
    return prepared.tokens;
  }

  async authenticate(accessToken: string): Promise<AuthPrincipal> {
    const claims = await this.verify(accessToken, "access");
    return this.authenticateClaims(claims);
  }

  private async authenticateClaims(claims: Claims): Promise<AuthPrincipal> {
    // Keep revocation/roles live, with one SQL round trip instead of nested relation reads.
    const [user] = await this.prisma.$queryRaw<
      {
        id: string;
        fullName: string;
        email: string;
        phone: string;
        emailVerifiedAt: Date | null;
        phoneVerifiedAt: Date | null;
        createdAt: Date;
        roles: string[];
      }[]
    >`
      SELECT u.id, u.full_name AS "fullName", u.email, u.phone,
        u.email_verified_at AS "emailVerifiedAt", u.phone_verified_at AS "phoneVerifiedAt",
        u.created_at AS "createdAt",
        ARRAY(SELECT r.role_code FROM dwell.user_roles r WHERE r.user_id = u.id ORDER BY r.role_code) AS roles
      FROM dwell.auth_sessions s JOIN dwell.users u ON u.id = s.user_id
      WHERE s.id = ${claims.sid}::uuid AND s.user_id = ${claims.sub}
        AND s.revoked_at IS NULL AND s.expires_at > now() AND u.disabled_at IS NULL
    `;
    if (!user) throw new UnauthorizedException();
    return { sessionId: claims.sid, user };
  }

  async issueWebSocketTicket(principal: AuthPrincipal) {
    const ticket = await this.jwt.signAsync(
      { sub: principal.user.id, sid: principal.sessionId, type: "websocket" },
      {
        secret: this.config.accessSecret,
        algorithm: "HS256",
        issuer: TOKEN_ISSUER,
        audience: ACCESS_AUDIENCE,
        jwtid: randomUUID(),
        expiresIn: 60,
      },
    );
    return { ticket, expiresIn: 60 };
  }

  async authenticateWebSocket(ticket: string): Promise<AuthPrincipal> {
    const claims = await this.verify(ticket, "websocket");
    return this.authenticateClaims(claims);
  }

  /** Tickets authorize joining; delivery still requires a live session. */
  async activeWebSocketSessions(
    principals: AuthPrincipal[],
  ): Promise<Set<string>> {
    if (!principals.length) return new Set();
    const unique = new Map(principals.map((p) => [p.sessionId, p]));
    const sessions = await this.prisma.authSession.findMany({
      where: {
        OR: [...unique.values()].map((p) => ({
          id: p.sessionId,
          userId: p.user.id,
        })),
        revokedAt: null,
        expiresAt: { gt: new Date() },
        user: { disabledAt: null },
      },
      select: { id: true },
    });
    return new Set(sessions.map((s) => s.id));
  }

  async refresh(rawToken: string) {
    const claims = await this.verify(rawToken, "refresh");
    const result = await this.prisma.$transaction(async (tx) => {
      // One lock per session serializes rotation, replay detection and logout.
      await tx.$queryRaw(
        Prisma.sql`SELECT id FROM dwell.auth_sessions WHERE id = ${claims.sid}::uuid FOR UPDATE`,
      );
      const session = await tx.authSession.findUnique({
        where: { id: claims.sid },
        include: { user: { select: { disabledAt: true } } },
      });
      if (
        !session ||
        session.userId !== claims.sub ||
        session.revokedAt ||
        session.expiresAt <= new Date() ||
        session.user.disabledAt
      )
        return null;
      const token = await tx.refreshToken.findUnique({
        where: { id: claims.jti },
      });
      if (
        !token ||
        token.sessionId !== session.id ||
        token.tokenHash !== hashToken(rawToken) ||
        token.expiresAt <= new Date()
      )
        return null;
      if (token.usedAt) {
        // Return instead of throwing here: revocation must COMMIT before the 401.
        await tx.authSession.update({
          where: { id: session.id },
          data: { revokedAt: new Date() },
        });
        return null;
      }
      await tx.refreshToken.update({
        where: { id: token.id },
        data: { usedAt: new Date() },
      });
      return this.issueTokens(
        tx,
        session.userId,
        session.id,
        session.expiresAt,
      );
    });
    if (!result)
      throw new UnauthorizedException({
        code: "INVALID_REFRESH_TOKEN",
        message: "Phiên không hợp lệ hoặc đã hết hạn. Vui lòng đăng nhập lại.",
      });
    return result;
  }

  async logout(principal: AuthPrincipal) {
    await this.prisma.authSession.updateMany({
      where: {
        id: principal.sessionId,
        userId: principal.user.id,
        revokedAt: null,
      },
      data: { revokedAt: new Date() },
    });
    return { loggedOut: true };
  }
}
