import "reflect-metadata";
import "dotenv/config";
import { NestFactory } from "@nestjs/core";
import { ListingsModule } from "../modules/listings/listings.module.js";
import { MediaService } from "../modules/listings/media.service.js";
import { markWorkerReady, resetWorkerReadiness } from "./worker-readiness.js";
async function main() {
  await resetWorkerReadiness();
  const app = await NestFactory.createApplicationContext(ListingsModule, {
    logger: ["warn", "error"],
  });
  app.enableShutdownHooks();
  try {
    await app.get(MediaService).startWorker();
    await markWorkerReady();
    console.log("Dwell media worker ready.");
  } catch {
    await app.close();
    throw new Error(
      "Media worker configuration is unavailable; credentials omitted.",
    );
  }
}
main().catch(() => {
  console.error(
    "Cannot start media worker. Check R2, Redis and ffmpeg configuration.",
  );
  process.exitCode = 1;
});
