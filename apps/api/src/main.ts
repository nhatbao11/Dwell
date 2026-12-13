import "reflect-metadata";
import "dotenv/config";
import { Logger, type INestApplication } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { createServer } from "node:http";
import { AppModule } from "./app.module.js";
import { configureApp } from "./configure-app.js";
import { readEnvironment } from "./config/environment.js";
import { RedisIoAdapter } from "./modules/communications/redis-io.adapter.js";

const environment = readEnvironment(process.env);
async function bootstrap(): Promise<INestApplication> {
  const app = await NestFactory.create(AppModule, {
    forceCloseConnections: true,
  });
  configureApp(app, environment);
  if (process.env.REDIS_URL) {
    const adapter = new RedisIoAdapter(app);
    try {
      await adapter.connect(process.env.REDIS_URL);
      app.useWebSocketAdapter(adapter);
    } catch {
      Logger.warn(
        "Realtime Redis unavailable; HTTP API remains available.",
        "Bootstrap",
      );
    }
  }
  await app.init();
  return app;
}

const application = bootstrap();
// Export a server synchronously: serverless loaders can capture it without
// waiting for a listen callback, while both HTTP and upgrades wait for Nest.
const server = createServer((request, response) => {
  void application.then(
    (app) => app.getHttpServer().emit("request", request, response),
    () => {
      response.writeHead(503, { "Content-Type": "application/json" });
      response.end(
        JSON.stringify({
          success: false,
          error: {
            code: "SERVICE_UNAVAILABLE",
            message: "API temporarily unavailable.",
          },
        }),
      );
    },
  );
});
server.on("upgrade", (request, socket, head) => {
  void application.then(
    (app) => {
      if (!socket.destroyed)
        app.getHttpServer().emit("upgrade", request, socket, head);
    },
    () => socket.destroy(),
  );
});
server.listen(environment.port, environment.host);
void application.catch((error: unknown) => {
  Logger.error(
    error instanceof Error ? error.message : "Startup failed",
    undefined,
    "Bootstrap",
  );
  if (!process.env.VERCEL) {
    server.close();
    process.exitCode = 1;
  }
});

export default server;
