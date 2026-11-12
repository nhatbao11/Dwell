import { Module } from "@nestjs/common";
import { DatabaseModule } from "../../database/database.module.js";
import { AuthModule } from "../auth/auth.module.js";
import { ServicesModule } from "../services/services.module.js";
import {
  FinanceController,
  PublicTrackingController,
} from "./finance.controller.js";
import { FinanceService } from "./finance.service.js";

@Module({
  imports: [DatabaseModule, AuthModule, ServicesModule],
  controllers: [FinanceController, PublicTrackingController],
  providers: [FinanceService],
  exports: [FinanceService],
})
export class FinanceModule {}
