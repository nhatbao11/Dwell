import { AdministrativeUnitsService } from "./administrative-units.service.js";
import { PublicListingsService } from "./public-listings.service.js";
import { Module } from "@nestjs/common";
import { DatabaseModule } from "../../database/database.module.js";
import { AuthModule } from "../auth/auth.module.js";
import {
  ListingsController,
  MediaController,
  ModerationController,
  PublicListingsController,
} from "./listings.controller.js";
import { ListingsService } from "./listings.service.js";
import { MediaService } from "./media.service.js";
import { MediaQueueConfig } from "./media-queue.config.js";
import { MediaJobQueue } from "./media-job.queue.js";
import { StorageConfig } from "./storage.config.js";
import { StorageService } from "./storage.service.js";
import { GeocodingService } from "./geocoding.service.js";
import { SubmissionsService } from "./submissions.service.js";
import { SubmissionCoordinator } from "./submission-coordinator.service.js";
@Module({
  imports: [DatabaseModule, AuthModule],
  controllers: [
    ListingsController,
    MediaController,
    ModerationController,
    PublicListingsController,
  ],
  providers: [
    PublicListingsService,
    ListingsService,
    MediaService,
    MediaQueueConfig,
    MediaJobQueue,
    StorageConfig,
    StorageService,
    GeocodingService,
    AdministrativeUnitsService,
    SubmissionsService,
    SubmissionCoordinator,
  ],
  exports: [MediaService, StorageService, PublicListingsService],
})
export class ListingsModule {}
