import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { Prisma } from "../../generated/prisma/client.js";
import { PrismaService } from "../../database/prisma.service.js";
import { generateNextUserId } from "../../common/user-id.js";
import { PasswordService } from "./password.service.js";
import type { RegisterDto } from "./dto/register.dto.js";
import type {
  ChangePasswordDto,
  UpdateProfileDto,
} from "./dto/account-settings.dto.js";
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

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly passwords: PasswordService,
  ) {}

  async register(input: RegisterDto) {
    const passwordHash = await this.passwords.hash(input.password);
    try {
      // Nested creation is atomic: the account and role both succeed or roll back.
      // The database unique constraint also protects simultaneous registrations.
      const createAccount = async (
        client: Pick<PrismaService, "user"> & {
          $executeRaw?: PrismaService["$executeRaw"];
        },
      ) => {
        const id = await generateNextUserId(client, input.initialRole);
        return client.user.create({
          data: {
            id,
            fullName: input.fullName.trim(),
            email: input.email.trim().toLowerCase(),
            phone: input.phone,
            passwordHash,
            roles: {
              create: { role: { connect: { code: input.initialRole } } },
            },
          },
          select: publicUserSelect,
        });
      };
      const user =
        typeof this.prisma.$transaction === "function"
          ? await this.prisma.$transaction((tx) => createAccount(tx))
          : await createAccount(this.prisma);
      return { ...user, roles: user.roles.map((role) => role.roleCode) };
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        throw new ConflictException({
          code: "EMAIL_ALREADY_EXISTS",
          message: "Email đã được sử dụng.",
        });
      }
      throw error;
    }
  }

  async updateProfile(userId: string, input: UpdateProfileDto) {
    const fullName = input.fullName.trim();
    const phone = input.phone;
    return this.prisma.$transaction(async (tx) => {
      const [current] = await tx.$queryRaw<{ id: string; phone: string }[]>(
        Prisma.sql`SELECT id, phone FROM dwell.users WHERE id = ${userId} AND disabled_at IS NULL FOR UPDATE`,
      );
      if (!current) throw new UnauthorizedException();
      const updated = await tx.user.update({
        where: { id: userId },
        data: {
          fullName,
          phone,
          ...(current.phone !== phone ? { phoneVerifiedAt: null } : {}),
        },
        select: publicUserSelect,
      });
      return {
        ...updated,
        roles: updated.roles.map((role) => role.roleCode).sort(),
      };
    });
  }

  async changePassword(principal: AuthPrincipal, input: ChangePasswordDto) {
    if (input.currentPassword === input.newPassword) {
      throw new BadRequestException({
        code: "PASSWORD_UNCHANGED",
        message: "Mật khẩu mới cần khác mật khẩu hiện tại.",
      });
    }
    const account = await this.prisma.user.findUnique({
      where: { id: principal.user.id },
      select: { id: true, passwordHash: true, disabledAt: true },
    });
    const valid = await this.passwords.verify(
      input.currentPassword,
      account?.passwordHash,
    );
    if (!account || account.disabledAt || !valid) {
      throw new BadRequestException({
        code: "INVALID_CURRENT_PASSWORD",
        message: "Mật khẩu hiện tại không đúng.",
      });
    }
    const passwordHash = await this.passwords.hash(input.newPassword);
    await this.prisma.$transaction(async (tx) => {
      const [locked] = await tx.$queryRaw<{ id: string }[]>(
        Prisma.sql`SELECT id FROM dwell.users WHERE id = ${account.id} AND disabled_at IS NULL AND password_hash = ${account.passwordHash} FOR UPDATE`,
      );
      if (!locked) {
        throw new BadRequestException({
          code: "INVALID_CURRENT_PASSWORD",
          message: "Mật khẩu hiện tại không đúng.",
        });
      }
      await tx.user.update({
        where: { id: account.id },
        data: { passwordHash },
      });
      await tx.passwordReset.updateMany({
        where: { userId: account.id, usedAt: null },
        data: { usedAt: new Date() },
      });
      await tx.authSession.updateMany({
        where: {
          userId: account.id,
          id: { not: principal.sessionId },
          revokedAt: null,
        },
        data: { revokedAt: new Date() },
      });
    });
    return { changed: true };
  }
}
