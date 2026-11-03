import { JwtModule } from "@nestjs/jwt";
import { AuthConfig } from "../../config/auth.config.js";
import { SessionsService } from "./sessions.service.js";
import { JwtAuthGuard } from "./guards/jwt-auth.guard.js";
import { RolesGuard } from "./guards/roles.guard.js";
import { Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import { DatabaseModule } from "../../database/database.module.js";
import { AuthController } from "./auth.controller.js";
import { AuthService } from "./auth.service.js";
import { PasswordService } from "./password.service.js";

@Module({
  imports: [
    DatabaseModule,
    JwtModule.register({}),
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 120 }]),
  ],
  exports: [SessionsService, JwtAuthGuard, RolesGuard],
  controllers: [AuthController],
  providers: [
    AuthService,
    SessionsService,
    AuthConfig,
    JwtAuthGuard,
    RolesGuard,
    PasswordService,
    { provide: APP_GUARD, useClass: ThrottlerGuard },
  ],
})
export class AuthModule {}
