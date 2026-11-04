import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { createHash } from "node:crypto";
import { PrismaService } from "../../../database/prisma.service.js";
import { PasswordService } from "../password.service.js";
import { ResetMailQueue, type ResetMailPayload } from "./reset-mail.queue.js";
import { ResetMailSender } from "./reset-mail.sender.js";
import {
  PasswordResetConfig,
  RESET_ACCEPTED,
  RESET_TTL_MS,
} from "./password-reset.config.js";
const hash = (token: string) =>
  createHash("sha256").update(token).digest("hex");
const invalid = () =>
  new BadRequestException({
    code: "INVALID_RESET_TOKEN",
    message:
      "Liên kết không hợp lệ hoặc đã hết hạn. Vui lòng yêu cầu một liên kết mới.",
  });
@Injectable()
export class PasswordResetService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly passwords: PasswordService,
    private readonly mail: ResetMailQueue,
    private readonly sender: ResetMailSender,
    private readonly config: PasswordResetConfig,
  ) {}
  async request(email: string) {
    const normalizedEmail = email.trim().toLowerCase();
    const account = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: { disabledAt: true },
    });
    if (!account)
      throw new NotFoundException({
        code: "EMAIL_NOT_FOUND",
        message: "Email chưa được đăng ký.",
      });
    if (account.disabledAt)
      throw new BadRequestException({
        code: "ACCOUNT_UNAVAILABLE",
        message: "Tài khoản này không thể đặt lại mật khẩu.",
      });
    const payload = await this.mail.enqueue(normalizedEmail);
    if (this.config.workerMode === "inline") {
      await this.deliver(payload);
    }
    return { message: RESET_ACCEPTED };
  }
  async deliver(payload: ResetMailPayload) {
    const expiresAt = new Date(payload.requestedAt + RESET_TTL_MS);
    if (expiresAt.getTime() <= Date.now()) return;
    const account = await this.prisma.user.findUnique({
      where: { email: payload.email },
      select: { id: true },
    });
    if (!account) return;
    const reset = await this.prisma.$transaction(
      async (tx) => {
        // Same lock order as login/reset: user first, then reset rows.
        const [user] = await tx.$queryRaw<
          { id: string }[]
        >`SELECT id FROM dwell.users WHERE id = ${account.id}::uuid AND email = ${payload.email} AND disabled_at IS NULL FOR UPDATE`;
        if (!user) return null;
        const existing = await tx.passwordReset.findUnique({
          where: { id: payload.id },
        });
        if (existing)
          return existing.usedAt ||
            existing.sentAt ||
            existing.expiresAt <= new Date()
            ? null
            : existing;
        const recent = await tx.passwordReset.findMany({
          where: {
            userId: user.id,
            createdAt: { gte: new Date(Date.now() - 3600000) },
          },
          select: { createdAt: true },
          orderBy: { createdAt: "desc" },
          take: 3,
        });
        if (
          recent.length >= 3 ||
          (recent[0] && Date.now() - recent[0].createdAt.getTime() < 60000)
        )
          return null;
        return tx.passwordReset.create({
          data: {
            id: payload.id,
            userId: user.id,
            tokenHash: hash(payload.token),
            expiresAt,
          },
        });
      },
      { maxWait: 10000, timeout: 15000 },
    );
    if (!reset) return;
    await this.sender.send(payload.email, payload.token, payload.id);
    await this.prisma.passwordReset.update({
      where: { id: reset.id },
      data: { sentAt: new Date() },
    });
  }
  async reset(token: string, password: string) {
    const tokenHash = hash(token);
    const reset = await this.prisma.passwordReset.findUnique({
      where: { tokenHash },
      select: { userId: true, usedAt: true, expiresAt: true },
    });
    if (!reset || reset.usedAt || reset.expiresAt <= new Date())
      throw invalid();
    const passwordHash = await this.passwords.hash(password);
    await this.prisma.$transaction(
      async (tx) => {
        const [user] = await tx.$queryRaw<
          { id: string }[]
        >`SELECT id FROM dwell.users WHERE id = ${reset.userId}::uuid AND disabled_at IS NULL FOR UPDATE`;
        if (!user) throw invalid();
        const consumed = await tx.passwordReset.updateMany({
          where: { tokenHash, usedAt: null, expiresAt: { gt: new Date() } },
          data: { usedAt: new Date() },
        });
        if (consumed.count !== 1) throw invalid();
        await tx.user.update({
          where: { id: user.id },
          data: { passwordHash },
        });
        await tx.passwordReset.updateMany({
          where: { userId: user.id, usedAt: null },
          data: { usedAt: new Date() },
        });
        await tx.authSession.updateMany({
          where: { userId: user.id, revokedAt: null },
          data: { revokedAt: new Date() },
        });
      },
      { maxWait: 10000, timeout: 15000 },
    );
    return { reset: true };
  }
}
