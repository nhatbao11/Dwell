import { Module } from "@nestjs/common";
import { DatabaseModule } from "../../database/database.module.js";
import { AuthModule } from "../auth/auth.module.js";
import { ListingsModule } from "../listings/listings.module.js";
import { CommunicationsController } from "./communications.controller.js";
import { CommunicationsGateway } from "./communications.gateway.js";
import { CommunicationsService } from "./communications.service.js";

@Module({
  imports: [DatabaseModule, AuthModule, ListingsModule],
  controllers: [CommunicationsController],
  providers: [CommunicationsGateway, CommunicationsService],
})
export class CommunicationsModule {}
