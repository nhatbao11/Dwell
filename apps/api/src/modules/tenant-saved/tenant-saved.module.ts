import { Module } from "@nestjs/common";
import { DatabaseModule } from "../../database/database.module.js";
import { AuthModule } from "../auth/auth.module.js";
import { ListingsModule } from "../listings/listings.module.js";
import { TenantSavedController } from "./tenant-saved.controller.js";
import { TenantSavedService } from "./tenant-saved.service.js";

@Module({
  imports: [DatabaseModule, AuthModule, ListingsModule],
  controllers: [TenantSavedController],
  providers: [TenantSavedService],
})
export class TenantSavedModule {}
