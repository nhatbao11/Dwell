import "dotenv/config";
import { performance } from "node:perf_hooks";
import { PrismaService } from "../database/prisma.service.js";
import { AccessService } from "../modules/access/access.service.js";
import { PasswordService } from "../modules/auth/password.service.js";

// Read-only diagnostics. Never print records, SQL parameters, tokens or connection strings.
const prisma = new PrismaService();
const access = new AccessService(prisma, new PasswordService());
async function measure(name: string, read: () => Promise<unknown>) {
  const samples: number[] = [];
  for (let i = 0; i < 3; i++) {
    const start = performance.now();
    await read();
    samples.push(Math.round(performance.now() - start));
  }
  console.log(JSON.stringify({ name, milliseconds: samples }));
}
try {
  await measure("network_and_pool_select_1", () => prisma.$queryRaw`SELECT 1`);
  await measure("users_summary", () => access.summary());
  await measure("users_first_page", () =>
    access.list({ page: 1, limit: 6, sort: "newest" }),
  );
  const [plan] = await prisma.$queryRaw<
    { "QUERY PLAN": { "Planning Time": number; "Execution Time": number }[] }[]
  >`EXPLAIN (ANALYZE, FORMAT JSON) SELECT 1`;
  console.log(
    JSON.stringify({
      name: "select_1_server_only",
      planningMs: plan["QUERY PLAN"][0]["Planning Time"],
      executionMs: plan["QUERY PLAN"][0]["Execution Time"],
    }),
  );
} catch {
  console.error(
    "Không đo được database. Kiểm tra kết nối và migration; không có dữ liệu nào được thay đổi.",
  );
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
