import { PrismaService } from "../database/prisma.service.js";
import { bootstrapAdmin } from "./bootstrap-admin.js";
const args = process.argv.slice(2);
if (args.length !== 2 || args[0] !== "--email" || !args[1].includes("@")) {
  console.error(
    "Dùng: npm run admin:bootstrap --workspace=@dwell/api -- --email email@example.com",
  );
  process.exitCode = 1;
} else {
  const prisma = new PrismaService();
  try {
    const id = await bootstrapAdmin(prisma, args[1]);
    console.log(
      `Đã cấp quyền Admin đầu tiên cho User ID: ${id}. Đăng xuất và đăng nhập lại trên Web.`,
    );
  } catch (error) {
    // Avoid printing a database URL or provider connection details.
    const expected =
      error instanceof Error &&
      (error.message.startsWith("Đã có Admin") ||
        error.message.startsWith("Cần một tài khoản"));
    console.error(
      expected
        ? (error as Error).message
        : "Không khởi tạo được Admin. Kiểm tra kết nối database và migration.",
    );
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}
