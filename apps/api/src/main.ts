import "reflect-metadata";
import "dotenv/config";
import { Logger } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module.js";
import { configureApp } from "./configure-app.js";
import { readEnvironment } from "./config/environment.js";

async function bootstrap(): Promise<void> {
  const environment = readEnvironment(process.env);
  const app = await NestFactory.create(AppModule, {
    forceCloseConnections: true,
  });
  configureApp(app, environment);
  await app.listen(environment.port, environment.host);
}

bootstrap().catch((error: unknown) => {
  Logger.error(
    error instanceof Error ? error.message : "Startup failed",
    undefined,
    "Bootstrap",
  );
  process.exitCode = 1;
});
