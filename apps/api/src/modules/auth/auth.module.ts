import { PasswordResetConfig } from "./password-reset/password-reset.config.js";
import { PasswordResetService } from "./password-reset/password-reset.service.js";
import { ResetMailQueue } from "./password-reset/reset-mail.queue.js";
import { ResetMailSender } from "./password-reset/reset-mail.sender.js";
import { JwtModule } from "@nestjs/jwt";
import { AuthConfig } from "../../config/auth.config.js";
import { SessionsService } from "./sessions.service.js";
import { JwtAuthGuard } from "./guards/jwt-auth.guard.js";
import { RolesGuard } from "./guards/roles.guard.js";
import { Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { ThrottlerModule } from "@nestjs/throttler";
import { ClientIpThrottlerGuard } from "./guards/client-ip-throttler.guard.js";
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
  exports: [
    SessionsService,
    JwtAuthGuard,
    RolesGuard,
    PasswordService,
    ResetMailQueue,
    PasswordResetService,
  ],
  controllers: [AuthController],
  providers: [
    PasswordResetConfig,
    PasswordResetService,
    ResetMailQueue,
    ResetMailSender,
    AuthService,
    SessionsService,
    AuthConfig,
    JwtAuthGuard,
    RolesGuard,
    PasswordService,
    { provide: APP_GUARD, useClass: ClientIpThrottlerGuard },
  ],
})
export class AuthModule {}
