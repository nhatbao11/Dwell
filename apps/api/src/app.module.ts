import { ListingsModule } from "./modules/listings/listings.module.js";
import { AccessModule } from "./modules/access/access.module.js";
import { Module } from "@nestjs/common";
import { APP_FILTER, APP_INTERCEPTOR } from "@nestjs/core";
import { HttpExceptionFilter } from "./common/filters/http-exception.filter.js";
import { ResponseInterceptor } from "./common/interceptors/response.interceptor.js";
import { AuthModule } from "./modules/auth/auth.module.js";
import { HealthModule } from "./modules/health/health.module.js";
import { TenantSavedModule } from "./modules/tenant-saved/tenant-saved.module.js";
import { CommunicationsModule } from "./modules/communications/communications.module.js";
import { FeedbackModule } from "./modules/feedback/feedback.module.js";
import { ServicesModule } from "./modules/services/services.module.js";
import { FinanceModule } from "./modules/finance/finance.module.js";
import { RootController } from "./root.controller.js";

@Module({
  imports: [
    HealthModule,
    AuthModule,
    AccessModule,
    ListingsModule,
    TenantSavedModule,
    CommunicationsModule,
    FeedbackModule,
    ServicesModule,
    FinanceModule,
  ],
  controllers: [RootController],
  providers: [
    { provide: APP_FILTER, useClass: HttpExceptionFilter },
    { provide: APP_INTERCEPTOR, useClass: ResponseInterceptor },
  ],
})
export class AppModule {}
