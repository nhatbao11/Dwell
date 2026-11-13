import { Injectable, Logger } from "@nestjs/common";
import { PrismaService } from "../../database/prisma.service.js";
import type { MediaAsset } from "../../generated/prisma/client.js";
import { MediaJobQueue, IMAGE_QUEUE, MEDIA_QUEUE } from "./media-job.queue.js";
import { IMAGE_STAGING_PREFIX } from "./storage.config.js";
import type { MediaRefDto } from "./listings.dto.js";

/** DB status is a durable dispatch intent. A Redis outage cannot lose accepted submissions. */
@Injectable()
export class SubmissionCoordinator {
  private busy = false;
  private readonly logger = new Logger(SubmissionCoordinator.name);
  constructor(
    private readonly db: PrismaService,
    private readonly jobs: MediaJobQueue,
  ) {}
  async dispatch(
    assets: Pick<MediaAsset, "id" | "status" | "stagingKey">[],
    timeoutMs = 3500,
  ) {
    const pending = assets.filter((a) => a.status !== "READY");
    await Promise.all([
      this.jobs.enqueueMany(
        pending
          .filter((a) => a.stagingKey.startsWith(IMAGE_STAGING_PREFIX))
          .map((a) => a.id),
        timeoutMs,
        IMAGE_QUEUE,
      ),
      this.jobs.enqueueMany(
        pending
          .filter((a) => !a.stagingKey.startsWith(IMAGE_STAGING_PREFIX))
          .map((a) => a.id),
        timeoutMs,
        MEDIA_QUEUE,
      ),
    ]);
  }
  async refresh(id: string, dispatch = false) {
    const revision = await this.db.listingRevision.findFirst({
      where: { id, status: "processing", listing: { archivedAt: null } },
      include: { listing: { select: { ownerId: true } } },
    });
    if (!revision) return;
    const refs = revision.media as unknown as MediaRefDto[];
    const ids = [...new Set(refs.map((r) => r.assetId))];
    const assets = await this.db.mediaAsset.findMany({
      where: { id: { in: ids }, ownerId: revision.listing.ownerId },
    });
    const expired = revision.submittedAt.getTime() < Date.now() - 86400000;
    const failed =
      assets.length !== ids.length ||
      assets.some((a) => a.status === "REJECTED") ||
      expired;
    const ready =
      !failed && assets.every((a) => a.status === "READY" && a.mediaKey);
    if (failed || ready) {
      await this.db.listingRevision.updateMany({
        where: { id, status: "processing" },
        data: {
          status: failed ? "media_failed" : "pending",
          reason: failed
            ? "Chưa xử lý được một hoặc nhiều tệp. Mở bản nháp để kiểm tra và thay tệp; nội dung đã được giữ."
            : null,
          mediaCheckAt: null,
        },
      });
      return;
    }
    if (dispatch) {
      await this.db.listingRevision.updateMany({
        where: { id, status: "processing" },
        data: { mediaCheckAt: new Date(Date.now() + 30000) },
      });
      await this.dispatch(assets);
    }
  }
  async assetFinished(assetId: string) {
    const rows = await this.db.listingRevision.findMany({
      where: { status: "processing", media: { array_contains: [{ assetId }] } },
      select: { id: true },
    });
    for (const row of rows) await this.refresh(row.id);
  }
  async reconcile() {
    if (this.busy) return;
    this.busy = true;
    try {
      // Abandoned uploads never enter the admin queue. Retry creates a new immutable attempt.
      await this.db.listingRevision.updateMany({
        where: {
          status: "uploading",
          submittedAt: { lt: new Date(Date.now() - 3600000) },
        },
        data: {
          status: "media_failed",
          reason:
            "Upload chưa hoàn tất trong thời hạn. Chọn lại tệp và gửi lại.",
        },
      });
      const rows = await this.db.listingRevision.findMany({
        where: {
          status: "processing",
          listing: { archivedAt: null },
          OR: [{ mediaCheckAt: null }, { mediaCheckAt: { lte: new Date() } }],
        },
        orderBy: [{ mediaCheckAt: "asc" }, { id: "asc" }],
        take: 30,
        select: { id: true },
      });
      for (const row of rows) {
        try {
          await this.refresh(row.id, true);
        } catch {
          this.logger.warn(`Submission ${row.id} will retry media dispatch.`);
        }
      }
    } finally {
      this.busy = false;
    }
  }
}
