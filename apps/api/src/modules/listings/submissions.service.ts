import { storedDraft } from "./listing-draft.js";
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { createHash } from "node:crypto";
import { PrismaService } from "../../database/prisma.service.js";
import { MediaService } from "./media.service.js";
import { StorageService } from "./storage.service.js";
import { ListingsService } from "./listings.service.js";
import { GeocodingService } from "./geocoding.service.js";
import { SubmissionCoordinator } from "./submission-coordinator.service.js";
import { validateSubmission } from "./listing-validation.js";
import type { PrepareSubmissionDto, MediaRefDto } from "./listings.dto.js";
import type { Prisma } from "../../generated/prisma/client.js";
import { MEDIA_STAGING_PREFIX } from "./storage.config.js";

const json = (v: unknown) =>
  JSON.parse(JSON.stringify(v)) as Prisma.InputJsonValue;
const canonical = (v: unknown): unknown =>
  Array.isArray(v)
    ? v.map(canonical)
    : v && typeof v === "object"
      ? Object.fromEntries(
          Object.entries(v)
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([k, x]) => [k, canonical(x)]),
        )
      : v;
@Injectable()
export class SubmissionsService {
  constructor(
    private readonly db: PrismaService,
    private readonly media: MediaService,
    private readonly storage: StorageService,
    private readonly listings: ListingsService,
    private readonly geo: GeocodingService,
    private readonly coordinator: SubmissionCoordinator,
  ) {}
  private async response(ownerId: string, requestId: string) {
    const row = await this.db.listingRevision.findFirst({
      where: { id: requestId, listing: { ownerId, archivedAt: null } },
      include: { listing: true },
    });
    if (!row) throw new NotFoundException();
    if (
      ["cancelled", "media_failed", "changes_requested", "rejected"].includes(
        row.status,
      )
    )
      throw new ConflictException({
        code: "SUBMISSION_EXPIRED",
        message: "Lần gửi trước đã kết thúc. Bấm gửi lại để tạo lần mới.",
      });
    const refs = row.media as unknown as MediaRefDto[];
    const assets = await this.db.mediaAsset.findMany({
      where: { id: { in: refs.map((r) => r.assetId) }, ownerId },
    });
    if (
      row.status === "uploading" &&
      assets.some(
        (a) =>
          a.status === "REJECTED" ||
          (a.status !== "READY" && a.expiresAt <= new Date()),
      )
    )
      throw new ConflictException({
        code: "SUBMISSION_EXPIRED",
        message: "Phiên upload đã hết hạn. Bấm gửi lại để tạo phiên mới.",
      });
    const grants = await Promise.all(
      refs.map(async (ref) => {
        const asset = assets.find((a) => a.id === ref.assetId)!;
        return {
          slot: ref.slot,
          id: asset.id,
          ...(row.status === "uploading" && asset.status === "PENDING"
            ? {
                uploadUrl: await this.storage.uploadUrl(
                  asset.stagingKey,
                  asset.mime,
                  asset.size,
                ),
                headers: {
                  "Content-Type": asset.mime,
                  "Cache-Control": "no-store",
                },
              }
            : {}),
        };
      }),
    );
    return {
      requestId,
      listing: await this.listings.detail(ownerId, row.listingId),
      grants,
    };
  }
  async prepare(ownerId: string, input: PrepareSubmissionDto) {
    const hash = createHash("sha256")
      .update(JSON.stringify(canonical(input)))
      .digest("hex");
    const prior = await this.db.listingRevision.findUnique({
      where: { id: input.requestId },
      include: { listing: { select: { ownerId: true } } },
    });
    if (prior) {
      if (prior.listing.ownerId !== ownerId) throw new NotFoundException();
      if (prior.submissionHash !== hash)
        throw new ConflictException({
          code: "SUBMISSION_CHANGED",
          message: "Nội dung đã thay đổi. Tạo lần gửi mới.",
        });
      return this.response(ownerId, input.requestId);
    }
    validateSubmission(input.draft);
    const slots = [
      ...input.files.map((v) => v.slot),
      ...input.media.map((v) => v.slot),
    ];
    if (
      slots.length > 26 ||
      new Set(slots).size !== slots.length ||
      ![
        "photo-0",
        "photo-1",
        "photo-2",
        "photo-3",
        "photo-4",
        "video",
        `photo-${input.cover}`,
      ].every((v) => slots.includes(v))
    )
      throw new BadRequestException(
        "Cần đủ 5 góc ảnh, video và ảnh bìa hợp lệ.",
      );
    if (
      input.files.some(
        (v) => (v.slot === "video") !== v.mime.startsWith("video/"),
      )
    )
      throw new BadRequestException("Vị trí media không hợp lệ.");
    // Fail location before reserving storage or asking the browser to upload any bytes.
    const location = await this.geo.locate(input.draft);
    await this.db.$transaction(
      async (tx) => {
        // Serialize retries of the same idempotency key, including concurrent requests.
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${input.requestId},0))`;
        const duplicate = await tx.listingRevision.findUnique({
          where: { id: input.requestId },
          include: { listing: { select: { ownerId: true } } },
        });
        if (duplicate) {
          if (
            duplicate.listing.ownerId !== ownerId ||
            duplicate.submissionHash !== hash
          )
            throw new ConflictException();
          return;
        }
        let listing;
        if (input.listingId) {
          await tx.$queryRaw`SELECT id FROM dwell.listings WHERE id=${input.listingId}::uuid FOR UPDATE`;
          listing = await tx.listing.findFirst({
            where: { id: input.listingId, ownerId, archivedAt: null },
          });
          if (!listing) throw new NotFoundException();
          if (listing.version !== input.version)
            throw new ConflictException({
              code: "LISTING_VERSION_CONFLICT",
              message: "Tin đã thay đổi. Mở lại bản nháp mới nhất.",
            });
          const active = await tx.listingRevision.findFirst({
            where: {
              listingId: listing.id,
              status: { in: ["uploading", "processing", "pending"] },
            },
          });
          if (active)
            await tx.listingRevision.updateMany({
              where: {
                listingId: listing.id,
                status: { in: ["uploading", "processing", "pending"] },
              },
              data: {
                status:
                  active.status === "uploading" ? "cancelled" : "withdrawn",
              },
            });
        } else {
          if (input.version !== 0) throw new ConflictException();
          listing = await tx.listing.create({
            data: {
              ownerId,
              draft: json(storedDraft(input.draft)),
              media: [],
              cover: input.cover,
            },
          });
        }
        if (
          new Set(input.media.map((ref) => ref.assetId)).size !==
          input.media.length
        )
          throw new BadRequestException("Các góc ảnh phải khác nhau.");
        const reused = await tx.mediaAsset.findMany({
          where: {
            ownerId,
            id: { in: input.media.map((r) => r.assetId) },
          },
        });
        for (const ref of input.media) {
          const asset = reused.find((item) => item.id === ref.assetId);
          let problem: string | undefined;
          if (!asset) problem = "không còn khả dụng";
          else if ((ref.slot === "video") !== (asset.kind === "VIDEO"))
            problem = "không đúng loại ảnh/video";
          else if (asset.status === "REJECTED")
            problem = "không đạt yêu cầu xử lý";
          else if (asset.status !== "READY" || !asset.mediaKey) {
            if (asset.expiresAt <= new Date()) problem = "đã hết hạn tải lên";
            else if (
              !["PENDING", "PROCESSING"].includes(asset.status) ||
              !asset.stagingKey.startsWith(MEDIA_STAGING_PREFIX) ||
              asset.stagingDeletedAt !== null
            )
              problem = "không còn khả dụng";
          }
          if (problem)
            throw new BadRequestException({
              code: "SUBMISSION_MEDIA_INVALID",
              message: `${asset ? `Tệp “${asset.name}”` : "Một ảnh/video đã chọn"} ${problem}. Quay lại bước 3 để chọn lại tệp này; các tệp khác được giữ nguyên.`,
            });
        }
        const assets = await this.media.reserveBatch(
          ownerId,
          input.files.map(({ slot: _slot, ...v }) => v),
          tx,
        );
        const refs = [
          ...input.media,
          ...input.files.map((v, i) => ({
            slot: v.slot,
            assetId: assets[i].id,
          })),
        ];
        if (new Set(refs.map((r) => r.assetId)).size !== refs.length)
          throw new BadRequestException("Các góc ảnh phải khác nhau.");
        const all = [...assets, ...reused].filter((a) => a.kind === "IMAGE");
        if (new Set(all.map((a) => a.fingerprint)).size !== all.length)
          throw new BadRequestException("Các góc ảnh phải khác nhau.");
        const latestRevision = await tx.listingRevision.findFirst({
          where: { listingId: listing.id },
          orderBy: { revision: "desc" },
          select: { revision: true },
        });
        const nextRevision = Math.max(
          listing.version,
          (latestRevision?.revision ?? 0) + 1,
        );
        const nextVersion = Math.max(listing.version + 1, nextRevision + 1);
        await tx.listing.update({
          where: { id: listing.id },
          data: {
            draft: json(storedDraft(input.draft)),
            media: json(refs),
            cover: input.cover,
            version: nextVersion,
          },
        });
        await tx.listingRevision.create({
          data: {
            id: input.requestId,
            submissionHash: hash,
            listingId: listing.id,
            revision: nextRevision,
            draft: json(storedDraft(input.draft)),
            media: json(refs),
            cover: input.cover,
            ...location,
            status: "uploading",
          },
        });
      },
      { timeout: 15000 },
    );
    return this.response(ownerId, input.requestId);
  }
  async complete(ownerId: string, requestId: string) {
    const row = await this.db.listingRevision.findFirst({
      where: { id: requestId, listing: { ownerId, archivedAt: null } },
      include: { listing: true },
    });
    if (!row) throw new NotFoundException();
    if (
      [
        "processing",
        "pending",
        "approved",
        "changes_requested",
        "rejected",
      ].includes(row.status)
    )
      return this.listings.detail(ownerId, row.listingId);
    if (row.status !== "uploading")
      throw new ConflictException("Lần gửi này không còn hiệu lực.");
    const refs = row.media as unknown as MediaRefDto[];
    const assets = await this.db.mediaAsset.findMany({
      where: { ownerId, id: { in: refs.map((r) => r.assetId) } },
    });
    if (assets.length !== refs.length)
      throw new BadRequestException("Thiếu tệp.");
    // Bounded HEAD requests confirm durability, length and MIME; workers verify contents/hash later.
    let cursor = 0;
    await Promise.all(
      Array.from({ length: 3 }, async () => {
        while (cursor < assets.length) {
          const asset = assets[cursor++];
          if (asset.status === "READY" && asset.mediaKey) continue;
          if (asset.status === "REJECTED" || asset.expiresAt <= new Date())
            throw new BadRequestException("Tệp đã hết hạn hoặc bị từ chối.");
          try {
            if (
              !(await this.storage.verifyUpload(
                asset.stagingKey,
                asset.size,
                asset.mime,
              ))
            )
              throw new Error();
          } catch {
            throw new BadRequestException(
              "Chưa nhận đủ tệp. Bấm gửi lại; các tệp đã tải thành công được giữ.",
            );
          }
        }
      }),
    );
    const allReady = assets.every(
      (asset) => asset.status === "READY" && asset.mediaKey,
    );
    await this.db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM dwell.listings WHERE id=${row.listingId}::uuid FOR UPDATE`;
      const changed = await tx.listingRevision.updateMany({
        where: { id: requestId, status: "uploading" },
        data: {
          status: allReady ? "pending" : "processing",
          mediaCheckAt: allReady ? null : new Date(Date.now() + 30000),
        },
      });
      if (!changed.count) {
        const current = await tx.listingRevision.findUniqueOrThrow({
          where: { id: requestId },
        });
        if (current.status === "cancelled") throw new ConflictException();
      }
      await tx.mediaAsset.updateMany({
        where: {
          id: { in: assets.map((a) => a.id) },
          status: { in: ["PENDING", "PROCESSING"] },
        },
        data: { expiresAt: new Date(Date.now() + 86400000) },
      });
    });
    // Redis is an accelerator; durable DB intent is reconciled by the worker after outages.
    try {
      // Uploads were already checked above. Reuse that snapshot rather than reloading
      // the revision/assets; durable processing intent lets the worker retry a slow Redis.
      await this.coordinator.dispatch(assets, 1500);
    } catch {
      /* Worker reconciliation retries. */
    }
    return this.listings.detail(ownerId, row.listingId);
  }
}
