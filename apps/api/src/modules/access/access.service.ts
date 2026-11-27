import { PasswordService } from "../auth/password.service.js";
import { PaginatedResult } from "../../common/pagination/paginated-result.js";
import {
  generateNextUserId,
  isValidUserId,
  rolePrefix,
} from "../../common/user-id.js";
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  ConflictException,
} from "@nestjs/common";
import { PrismaService } from "../../database/prisma.service.js";
import type {
  AccessQueryDto,
  CreateCollaboratorDto,
} from "./dto/access.dto.js";
import { Prisma } from "../../generated/prisma/client.js";

@Injectable()
export class AccessService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly passwords: PasswordService,
  ) {}

  private assertUserId(id: string) {
    if (!isValidUserId(id)) {
      throw new BadRequestException("User ID không hợp lệ.");
    }
  }

  async createCollaborator(actorId: string, input: CreateCollaboratorDto) {
    await this.reauthenticate(actorId, input.currentPassword);
    const passwordHash = await this.passwords.hash(input.password);
    try {
      return await this.prisma.$transaction(
        async (tx) => {
          await this.requireActor(tx, actorId);
          const id = await generateNextUserId(tx, "COLLABORATOR");
          const user = await tx.user.create({
            data: {
              id,
              fullName: input.fullName.trim(),
              email: input.email.trim().toLowerCase(),
              phone: input.phone,
              passwordHash,
              roles: { create: { roleCode: "COLLABORATOR" } },
            },
            select: {
              id: true,
              fullName: true,
              email: true,
              phone: true,
              emailVerifiedAt: true,
              phoneVerifiedAt: true,
              disabledAt: true,
              createdAt: true,
            },
          });
          await tx.userAudit.create({
            data: {
              actorUserId: actorId,
              targetUserId: user.id,
              roleCode: "COLLABORATOR",
              action: "GRANT",
              reason: input.reason,
              details: {
                accountCreated: true,
                previousRoles: [],
                nextRoles: ["COLLABORATOR"],
              },
            },
          });
          return { ...user, roles: ["COLLABORATOR"], lastLoginAt: null };
        },
        { maxWait: 10000, timeout: 15000 },
      );
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        throw new ConflictException({
          code: "EMAIL_ALREADY_EXISTS",
          message:
            "Email đã được sử dụng. Hãy dùng email khác hoặc quản lý tài khoản hiện có.",
        });
      }
      throw error;
    }
  }

  async list(query: AccessQueryDto) {
    const { page, limit, q, role, status, group, verification, sort } = query;
    const conditions: Prisma.Sql[] = [];
    if (q) {
      // Escape LIKE wildcards so searching for % or _ remains a literal search.
      const pattern = `%${q.replace(/[\\%_]/g, "\\$&")}%`;
      conditions.push(
        Prisma.sql`(u.id ILIKE ${pattern} OR u.full_name ILIKE ${pattern} OR u.email ILIKE ${pattern} OR u.phone LIKE ${pattern})`,
      );
    }
    if (role === "both") {
      conditions.push(
        Prisma.sql`EXISTS(SELECT 1 FROM dwell.user_roles r WHERE r.user_id = u.id AND r.role_code = 'TENANT')`,
      );
      conditions.push(
        Prisma.sql`EXISTS(SELECT 1 FROM dwell.user_roles r WHERE r.user_id = u.id AND r.role_code = 'LANDLORD')`,
      );
    } else if (role)
      conditions.push(
        Prisma.sql`EXISTS(SELECT 1 FROM dwell.user_roles r WHERE r.user_id = u.id AND r.role_code = ${role})`,
      );
    if (status)
      conditions.push(
        status === "active"
          ? Prisma.sql`u.disabled_at IS NULL`
          : Prisma.sql`u.disabled_at IS NOT NULL`,
      );
    if (group) {
      const roles =
        group === "staff" ? ["ADMIN", "COLLABORATOR"] : ["TENANT", "LANDLORD"];
      conditions.push(
        Prisma.sql`EXISTS(SELECT 1 FROM dwell.user_roles r WHERE r.user_id = u.id AND r.role_code IN (${Prisma.join(roles)}))`,
      );
    }
    if (verification === "verified")
      conditions.push(
        Prisma.sql`u.email_verified_at IS NOT NULL AND u.phone_verified_at IS NOT NULL`,
      );
    if (verification === "unverified")
      conditions.push(
        Prisma.sql`u.email_verified_at IS NULL AND u.phone_verified_at IS NULL`,
      );
    if (verification === "partial")
      conditions.push(
        Prisma.sql`((u.email_verified_at IS NULL) <> (u.phone_verified_at IS NULL))`,
      );
    if (verification === "needs_review")
      conditions.push(
        Prisma.sql`(u.email_verified_at IS NULL OR u.phone_verified_at IS NULL)`,
      );
    const where = conditions.length
      ? Prisma.sql`WHERE ${Prisma.join(conditions, " AND ")}`
      : Prisma.empty;
    const direction = sort === "oldest" ? Prisma.sql`ASC` : Prisma.sql`DESC`;
    type ListRow = {
      id: string;
      fullName: string;
      email: string;
      phone: string;
      createdAt: string;
      disabledAt: string | null;
      emailVerifiedAt: string | null;
      phoneVerifiedAt: string | null;
      lastLoginAt: string | null;
      roles: string[];
    };
    // Count and page share one statement/snapshot. Relation lookups run only for the requested page.
    const [result] = await this.prisma.$queryRaw<
      { total: number; users: ListRow[] }[]
    >(Prisma.sql`
      WITH filtered AS MATERIALIZED (
        SELECT u.id, u.full_name, u.email, u.phone, u.created_at, u.disabled_at, u.email_verified_at, u.phone_verified_at
        FROM dwell.users u ${where}
      ), page AS (
        SELECT * FROM filtered ORDER BY created_at ${direction}, id ${direction}
        LIMIT ${limit} OFFSET ${(page - 1) * limit}
      )
      SELECT (SELECT count(*)::int FROM filtered) AS total,
        COALESCE((SELECT jsonb_agg(jsonb_build_object(
          'id', p.id, 'fullName', p.full_name, 'email', p.email, 'phone', p.phone,
          'createdAt', p.created_at, 'disabledAt', p.disabled_at,
          'emailVerifiedAt', p.email_verified_at, 'phoneVerifiedAt', p.phone_verified_at,
          'roles', ARRAY(SELECT r.role_code FROM dwell.user_roles r WHERE r.user_id = p.id ORDER BY r.role_code),
          'lastLoginAt', (SELECT s.created_at FROM dwell.auth_sessions s WHERE s.user_id = p.id ORDER BY s.created_at DESC LIMIT 1)
        ) ORDER BY p.created_at ${direction}, p.id ${direction}) FROM page p), '[]'::jsonb) AS users
    `);
    return new PaginatedResult(result.users, {
      page,
      limit,
      total: result.total,
      totalPages: Math.ceil(result.total / limit),
    });
  }

  private async reauthenticate(actorId: string, password?: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: actorId },
      select: { passwordHash: true },
    });
    if (
      !password ||
      !(await this.passwords.verify(password, user?.passwordHash))
    )
      throw new ForbiddenException({
        code: "REAUTHENTICATION_REQUIRED",
        message: "Cần xác nhận đúng mật khẩu hiện tại của bạn.",
      });
  }
  private async requireActor(tx: Prisma.TransactionClient, actorId: string) {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(437705942)`;
    const actor = await tx.user.findUnique({
      where: { id: actorId },
      select: { disabledAt: true, roles: { select: { roleCode: true } } },
    });
    if (
      !actor ||
      actor.disabledAt ||
      !actor.roles.some((r) => r.roleCode === "ADMIN")
    )
      throw new ForbiddenException();
  }
  private async target(tx: Prisma.TransactionClient, id: string) {
    const rows = await tx.$queryRaw<
      { id: string }[]
    >`SELECT id FROM dwell.users WHERE id = ${id} FOR NO KEY UPDATE`;
    if (!rows.length) throw new NotFoundException("Không tìm thấy tài khoản.");
    return tx.user.findUniqueOrThrow({
      where: { id },
      select: {
        email: true,
        disabledAt: true,
        roles: { select: { roleCode: true } },
      },
    });
  }
  private async protectAdmin(
    tx: Prisma.TransactionClient,
    actorId: string,
    targetId: string,
  ) {
    if (actorId === targetId)
      throw new ConflictException({
        code: "SELF_ADMIN_CHANGE",
        message:
          "Bạn không thể tự khóa hoặc tự thay đổi vai trò Admin của mình.",
      });
    if (
      !(await tx.userRole.count({
        where: {
          roleCode: "ADMIN",
          userId: { not: targetId },
          user: { disabledAt: null },
        },
      }))
    )
      throw new ConflictException({
        code: "LAST_ACTIVE_ADMIN",
        message: "Phải giữ ít nhất một Admin đang hoạt động.",
      });
  }
  async summary() {
    // One database round trip and one row per user, even with two customer roles.
    const [counts] = await this.prisma.$queryRaw<
      {
        total: number;
        staff: number;
        disabled: number;
        tenants: number;
        landlords: number;
        needsReview: number;
      }[]
    >`
      WITH accounts AS (
        SELECT u.disabled_at, u.email_verified_at, u.phone_verified_at,
          EXISTS(SELECT 1 FROM dwell.user_roles r WHERE r.user_id = u.id AND r.role_code IN ('ADMIN', 'COLLABORATOR')) AS staff,
          EXISTS(SELECT 1 FROM dwell.user_roles r WHERE r.user_id = u.id AND r.role_code = 'TENANT') AS tenant,
          EXISTS(SELECT 1 FROM dwell.user_roles r WHERE r.user_id = u.id AND r.role_code = 'LANDLORD') AS landlord
        FROM dwell.users u
      )
      SELECT count(*)::int AS total,
        (count(*) FILTER (WHERE staff))::int AS staff,
        (count(*) FILTER (WHERE disabled_at IS NOT NULL))::int AS disabled,
        (count(*) FILTER (WHERE tenant))::int AS tenants,
        (count(*) FILTER (WHERE landlord))::int AS landlords,
        (count(*) FILTER (WHERE email_verified_at IS NULL OR phone_verified_at IS NULL))::int AS "needsReview"
      FROM accounts
    `;
    return { ...counts, customers: counts.total - counts.staff };
  }

  async detail(id: string) {
    this.assertUserId(id);
    const [user] = await this.prisma.$queryRaw<
      {
        id: string;
        fullName: string;
        email: string;
        phone: string;
        createdAt: Date;
        disabledAt: Date | null;
        emailVerifiedAt: Date | null;
        phoneVerifiedAt: Date | null;
        roles: string[];
        activeSessions: number;
        lastLoginAt: Date | null;
      }[]
    >`
      SELECT u.id, u.full_name AS "fullName", u.email, u.phone, u.created_at AS "createdAt",
        u.disabled_at AS "disabledAt", u.email_verified_at AS "emailVerifiedAt", u.phone_verified_at AS "phoneVerifiedAt",
        ARRAY(SELECT r.role_code FROM dwell.user_roles r WHERE r.user_id = u.id ORDER BY r.role_code) AS roles,
        (SELECT count(*)::int FROM dwell.auth_sessions s WHERE s.user_id = u.id AND s.revoked_at IS NULL AND s.expires_at > now()) AS "activeSessions",
        (SELECT s.created_at FROM dwell.auth_sessions s WHERE s.user_id = u.id ORDER BY s.created_at DESC LIMIT 1) AS "lastLoginAt"
      FROM dwell.users u WHERE u.id = ${id}
    `;
    if (!user) throw new NotFoundException("Không tìm thấy tài khoản.");
    return user;
  }

  async change(
    actorId: string,
    targetId: string,
    role: string,
    grant: boolean,
    reason: string,
    currentPassword?: string,
    confirmEmail?: string,
  ) {
    this.assertUserId(targetId);
    if (!["ADMIN", "COLLABORATOR"].includes(role))
      throw new ForbiddenException("Chỉ được quản lý vai trò nội bộ tại đây.");
    await this.reauthenticate(actorId, currentPassword);
    if (!grant)
      throw new ConflictException({
        code: "USE_ACCOUNT_STATUS",
        message:
          "Hãy đổi vai trò nội bộ hoặc khóa tài khoản, không để tài khoản nội bộ mất vai trò.",
      });
    return this.prisma.$transaction(
      async (tx) => {
        await this.requireActor(tx, actorId);
        const user = await this.target(tx, targetId);
        const previous = user.roles.map((r) => r.roleCode);
        if (user.disabledAt)
          throw new ConflictException(
            "Cần mở khóa tài khoản trước khi đổi vai trò.",
          );
        if (previous.length === 1 && previous[0] === role)
          return { changed: false, id: targetId, roles: previous };
        if (previous.includes("ADMIN"))
          await this.protectAdmin(tx, actorId, targetId);
        const customer = !previous.some((r) =>
          ["ADMIN", "COLLABORATOR"].includes(r),
        );
        if (
          customer &&
          confirmEmail?.trim().toLowerCase() !== user.email.toLowerCase()
        )
          throw new ConflictException({
            code: "ACCOUNT_CONVERSION_CONFIRMATION",
            message:
              "Dùng tài khoản riêng cho nhân sự. Nếu xác nhận chuyển tài khoản này sang nội bộ, hãy nhập chính xác email tài khoản.",
          });
        await tx.userRole.deleteMany({ where: { userId: targetId } });
        const nextPrefix = rolePrefix(role);
        const nextId = targetId.toUpperCase().startsWith(nextPrefix)
          ? targetId
          : await generateNextUserId(tx, role);
        if (nextId !== targetId) {
          await tx.user.update({
            where: { id: targetId },
            data: { id: nextId },
          });
        }
        for (const old of previous)
          await tx.userAudit.create({
            data: {
              actorUserId: actorId,
              targetUserId: nextId,
              roleCode: old,
              action: "REVOKE",
              reason,
              details: { previousRoles: previous, nextRoles: [role] },
            },
          });
        await tx.userRole.create({
          data: { userId: nextId, roleCode: role },
        });
        await tx.userAudit.create({
          data: {
            actorUserId: actorId,
            targetUserId: nextId,
            roleCode: role,
            action: "GRANT",
            reason,
            details: { previousRoles: previous, nextRoles: [role] },
          },
        });
        await tx.authSession.updateMany({
          where: { userId: nextId, revokedAt: null },
          data: { revokedAt: new Date() },
        });
        return { changed: true, id: nextId, roles: [role] };
      },
      { maxWait: 10000, timeout: 15000 },
    );
  }
  async status(
    actorId: string,
    id: string,
    disabled: boolean,
    reason: string,
    password?: string,
  ) {
    this.assertUserId(id);
    await this.reauthenticate(actorId, password);
    return this.prisma.$transaction(
      async (tx) => {
        await this.requireActor(tx, actorId);
        const user = await this.target(tx, id);
        if (Boolean(user.disabledAt) === disabled)
          return { changed: false, disabledAt: user.disabledAt };
        if (disabled && user.roles.some((r) => r.roleCode === "ADMIN"))
          await this.protectAdmin(tx, actorId, id);
        const disabledAt = disabled ? new Date() : null;
        await tx.user.update({ where: { id }, data: { disabledAt } });
        if (disabled)
          await tx.authSession.updateMany({
            where: { userId: id, revokedAt: null },
            data: { revokedAt: new Date() },
          });
        await tx.userAudit.create({
          data: {
            actorUserId: actorId,
            targetUserId: id,
            action: disabled ? "LOCK" : "UNLOCK",
            reason,
            details: {
              previousDisabledAt: user.disabledAt?.toISOString() || null,
              disabledAt: disabledAt?.toISOString() || null,
            },
          },
        });
        return { changed: true, disabledAt };
      },
      { maxWait: 10000, timeout: 15000 },
    );
  }
  async revokeSessions(
    actorId: string,
    id: string,
    reason: string,
    password?: string,
  ) {
    this.assertUserId(id);
    await this.reauthenticate(actorId, password);
    return this.prisma.$transaction(
      async (tx) => {
        await this.requireActor(tx, actorId);
        await this.target(tx, id);
        const { count } = await tx.authSession.updateMany({
          where: { userId: id, revokedAt: null, expiresAt: { gt: new Date() } },
          data: { revokedAt: new Date() },
        });
        if (count)
          await tx.userAudit.create({
            data: {
              actorUserId: actorId,
              targetUserId: id,
              action: "REVOKE_SESSIONS",
              reason,
              details: { count },
            },
          });
        return { revokedSessions: count };
      },
      { maxWait: 10000, timeout: 15000 },
    );
  }

  async history(userId: string, { page, limit }: AccessQueryDto) {
    this.assertUserId(userId);
    const [result] = await this.prisma.$queryRaw<
      {
        exists: boolean;
        total: number;
        entries: {
          id: string;
          action: string;
          roleCode: string | null;
          reason: string;
          createdAt: string;
          details: Prisma.JsonValue;
          actor: { fullName: string; email: string } | null;
        }[];
      }[]
    >`
      WITH events AS MATERIALIZED (
        SELECT id, role_code, action, reason, created_at, details, actor_user_id
        FROM dwell.user_audits WHERE target_user_id = ${userId}
      ), page AS (
        SELECT * FROM events ORDER BY created_at DESC, id DESC LIMIT ${limit} OFFSET ${(page - 1) * limit}
      )
      SELECT EXISTS(SELECT 1 FROM dwell.users WHERE id = ${userId}) AS exists,
        (SELECT count(*)::int FROM events) AS total,
        COALESCE((SELECT jsonb_agg(jsonb_build_object(
          'id', p.id, 'roleCode', p.role_code, 'action', p.action, 'reason', p.reason,
          'createdAt', p.created_at, 'details', p.details,
          'actor', CASE WHEN a.id IS NULL THEN NULL ELSE jsonb_build_object('fullName', a.full_name, 'email', a.email) END
        ) ORDER BY p.created_at DESC, p.id DESC) FROM page p LEFT JOIN dwell.users a ON a.id = p.actor_user_id), '[]'::jsonb) AS entries
    `;
    if (!result.exists)
      throw new NotFoundException("Không tìm thấy tài khoản.");
    return new PaginatedResult(result.entries, {
      page,
      limit,
      total: result.total,
      totalPages: Math.ceil(result.total / limit),
    });
  }
}
