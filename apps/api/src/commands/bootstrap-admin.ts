import "reflect-metadata";
import "dotenv/config";
import { PrismaService } from "../database/prisma.service.js";

export async function bootstrapAdmin(prisma: PrismaService, email: string) {
  return prisma.$transaction(
    async (tx) => {
      // A transaction-scoped advisory lock serializes two bootstrap commands.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(437705942)`;
      if (await tx.userRole.count({ where: { roleCode: "ADMIN" } }))
        throw new Error(
          "Đã có Admin. Lệnh này chỉ dùng để khởi tạo Admin đầu tiên.",
        );
      const user = await tx.user.findUnique({
        where: { email: email.trim().toLowerCase() },
        select: { id: true, disabledAt: true },
      });
      if (!user || user.disabledAt)
        throw new Error(
          "Cần một tài khoản đã đăng ký và đang hoạt động với email này.",
        );
      const previousRoles = await tx.userRole.findMany({
        where: { userId: user.id },
      });
      await tx.userRole.deleteMany({ where: { userId: user.id } });
      for (const role of previousRoles)
        await tx.userAudit.create({
          data: {
            targetUserId: user.id,
            roleCode: role.roleCode,
            action: "REVOKE",
            reason: "Tách tài khoản Admin đầu tiên khỏi vai trò khách hàng",
          },
        });
      await tx.authSession.updateMany({
        where: { userId: user.id, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      await tx.userRole.create({
        data: { userId: user.id, roleCode: "ADMIN" },
      });
      await tx.userAudit.create({
        data: {
          targetUserId: user.id,
          roleCode: "ADMIN",
          action: "BOOTSTRAP_ADMIN",
          reason: "Khởi tạo Admin đầu tiên bằng lệnh nội bộ",
        },
      });
      return user.id;
    },
    { timeout: 15000 },
  );
}
