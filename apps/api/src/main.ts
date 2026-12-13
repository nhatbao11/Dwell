import "reflect-metadata";
import "dotenv/config";
import { Logger } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module.js";
import { configureApp } from "./configure-app.js";
import { readEnvironment } from "./config/environment.js";
import type { Server } from "node:http";
import { RedisIoAdapter } from "./modules/communications/redis-io.adapter.js";

async function bootstrap(): Promise<Server> {
  const environment = readEnvironment(process.env);
  const app = await NestFactory.create(AppModule, {
    forceCloseConnections: true,
  });
  configureApp(app, environment);
  if (process.env.REDIS_URL) {
    const adapter = new RedisIoAdapter(app);
    await adapter.connect(process.env.REDIS_URL);
    app.useWebSocketAdapter(adapter);
  }
  await app.init();
  const listening = app.listen(environment.port, environment.host);
  // Vercel intercepts listen() while importing this module and starts the server
  // after import completes. Awaiting that callback here would deadlock startup.
  if (process.env.VERCEL) {
    void listening.catch((error: unknown) => {
      Logger.error(error instanceof Error ? error.message : "Listen failed");
    });
  } else {
    await listening;
  }
  return app.getHttpServer() as Server;
}

// Export the HTTP server itself so the host can forward WebSocket upgrades,
// rather than treating the app as an HTTP-only request handler.
const server = await bootstrap().catch((error: unknown) => {
  Logger.error(
    error instanceof Error ? error.message : "Startup failed",
    undefined,
    "Bootstrap",
  );
  throw error;
});

export default server;
