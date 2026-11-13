import "reflect-metadata";
import "dotenv/config";
import { NestFactory } from "@nestjs/core";
import { AuthModule } from "../modules/auth/auth.module.js";
import { ResetMailQueue } from "../modules/auth/password-reset/reset-mail.queue.js";
import { PasswordResetService } from "../modules/auth/password-reset/password-reset.service.js";
import { markWorkerReady, resetWorkerReadiness } from "./worker-readiness.js";
async function main() {
  await resetWorkerReadiness();
  const app = await NestFactory.createApplicationContext(AuthModule, {
    logger: ["warn", "error"],
  });
  app.enableShutdownHooks();
  try {
    const resets = app.get(PasswordResetService);
    await app
      .get(ResetMailQueue)
      .startWorker((payload) => resets.deliver(payload));
    await markWorkerReady();
    console.log(
      "Dwell mail worker is ready. Mail contents and reset links are never logged.",
    );
  } catch {
    await app.close();
    throw new Error("Cannot start mail worker. Check mail configuration.");
  }
}
main().catch(() => {
  console.error(
    "Cannot start mail worker. Check mail configuration; credentials omitted.",
  );
  process.exitCode = 1;
});
