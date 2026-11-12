import { ValidationPipe, type INestApplication } from "@nestjs/common";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import type { ApiEnvironment } from "./config/environment.js";

/** One HTTP setup shared by the real server and integration tests. */
export function configureApp(
  app: INestApplication,
  environment: ApiEnvironment,
): void {
  app.setGlobalPrefix("api/v1", { exclude: ["/"] });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.enableCors({ origin: environment.webOrigins, credentials: false });
  // Keep the Nest watcher from orphaning the previous child process on reload.
  app.enableShutdownHooks();
  const config = new DocumentBuilder()
    .setTitle("Dwell API")
    .setDescription(
      "REST API shared by Web and Mobile. Includes registration, login, JWT sessions and health checks.",
    )
    .addBearerAuth()
    .setVersion("1.0")
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup("api/docs", app, document, {
    jsonDocumentUrl: "api/docs-json",
  });
}
