import { ConflictException, Injectable } from "@nestjs/common";
import { Prisma } from "../../generated/prisma/client.js";
import { PrismaService } from "../../database/prisma.service.js";
import { PasswordService } from "./password.service.js";
import type { RegisterDto } from "./dto/register.dto.js";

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
      const user = await this.prisma.user.create({
        data: {
          fullName: input.fullName.trim(),
          email: input.email.trim().toLowerCase(),
          phone: input.phone,
          passwordHash,
          roles: { create: { role: { connect: { code: input.initialRole } } } },
        },
        select: {
          id: true,
          fullName: true,
          email: true,
          phone: true,
          emailVerifiedAt: true,
          phoneVerifiedAt: true,
          createdAt: true,
          roles: { select: { roleCode: true } },
        },
      });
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
}
