import { validateListingMedia } from "./listing-media-validation.js";
import { readDraft, storedDraft } from "./listing-draft.js";
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import {
  Prisma,
  type Listing,
  type MediaAsset,
  type ListingRevision,
  type ListingPublication,
} from "../../generated/prisma/client.js";
import { PrismaService } from "../../database/prisma.service.js";
import { PaginatedResult } from "../../common/pagination/paginated-result.js";
import { generateNextListingId } from "../../common/listing-id.js";
import { MediaService } from "./media.service.js";
import { GeocodingService } from "./geocoding.service.js";
import { validateSubmission } from "./listing-validation.js";
import type {
  ListingDraftDto,
  ListingWriteDto,
  MediaRefDto,
  PageDto,
  DecisionDto,
  ModerationQueryDto,
} from "./listings.dto.js";

import { ownerListQuery } from "./owner-list-query.js";
import { moderationQuery } from "./moderation-query.js";
type ListingSummary = Pick<
  Listing,
  "id" | "ownerId" | "version" | "draft" | "media" | "cover" | "updatedAt"
>;
type RevisionSummary = { id: string; status: string; reason: string | null };
type PublicationSummary = {
  revisionId: string;
  status: string;
  expiresAt: Date;
};
type OwnerReadRow = Omit<ListingSummary, "updatedAt"> & {
  updatedAt: string;
  revision: RevisionSummary | null;
  publication:
    (Omit<PublicationSummary, "expiresAt"> & { expiresAt: string }) | null;
};
type DescribedAsset = Awaited<ReturnType<MediaService["describe"]>>;
type QueueRow = Omit<
  Pick<
    ListingRevision,
    | "revision"
    | "submittedAt"
    | "status"
    | "draft"
    | "media"
    | "cover"
    | "checks"
    | "reason"
  >,
  "submittedAt"
> & {
  id: string;
  ownerId: string;
  submittedAt: string;
  owner: { id: string; fullName: string; email: string; phone: string };
};
const json = (value: unknown) =>
  JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
const stale = () =>
  new ConflictException({
    code: "LISTING_VERSION_CONFLICT",
    message: "Tin đã thay đổi. Tải lại phiên bản mới nhất trước khi lưu.",
  });
@Injectable()
export class ListingsService {
  constructor(
    private readonly db: PrismaService,
    private readonly media: MediaService,
    private readonly geo: GeocodingService,
  ) {}
  async summary(ownerId: string) {
    const grant = await this.db.listingGrant.findUnique({
      where: { userId: ownerId },
    });
    const usedCredits = grant?.consumed ?? 0;
    const totalCredits = Math.max(grant?.quantity ?? 3, usedCredits + 1);
    return {
      totalCredits,
      usedCredits,
      remainingCredits: Math.max(1, totalCredits - usedCredits),
    };
  }
  private async own(
    ownerId: string,
    id: string,
    tx: Prisma.TransactionClient = this.db,
  ) {
    const row = await tx.listing.findFirst({
      where: { id, ownerId, archivedAt: null },
    });
    if (!row) throw new NotFoundException();
    return row;
  }
  private async lock(tx: Prisma.TransactionClient, id: string) {
    await tx.$queryRaw`SELECT id FROM dwell.listings WHERE id=${id} FOR UPDATE`;
  }
  private async assets(
    ownerId: string,
    refs: MediaRefDto[],
    tx: Prisma.TransactionClient = this.db,
    requireReady = true,
  ) {
    const rows = await tx.mediaAsset.findMany({
      where: {
        id: { in: refs.map((r) => r.assetId) },
        ownerId,
        ...(requireReady ? { status: "READY" as const } : {}),
      },
    });
    if (rows.length !== refs.length)
      throw new BadRequestException(
        "Có tệp chưa sẵn sàng hoặc không thuộc tài khoản này.",
      );
    if (
      requireReady &&
      rows.some(
        (row) => !row.mediaKey || (row.kind === "IMAGE" && !row.thumbnailKey),
      )
    )
      throw new BadRequestException(
        "Media chưa được tối ưu hoặc chưa tạo thumbnail hoàn tất. Vui lòng đợi worker xử lý trước khi thực hiện.",
      );
    for (const ref of refs) {
      const row = rows.find((r) => r.id === ref.assetId)!;
      if ((ref.slot === "video") !== (row.kind === "VIDEO"))
        throw new BadRequestException("Vị trí media không hợp lệ.");
    }
    return rows;
  }
  private async serialize(
    row: ListingSummary,
    loaded?: {
      revision: RevisionSummary | null;
      publication: PublicationSummary | null;
      assets: MediaAsset[];
      descriptions?: Map<string, DescribedAsset>;
    },
  ) {
    const [revision, publication, assets] = loaded
      ? [loaded.revision, loaded.publication, loaded.assets]
      : await Promise.all([
          this.db.listingRevision.findFirst({
            where: { listingId: row.id },
            orderBy: { revision: "desc" },
          }),
          this.db.listingPublication.findFirst({
            where: { listingId: row.id, status: { in: ["ACTIVE", "PAUSED"] } },
            orderBy: { startsAt: "desc" },
          }),
          this.db.mediaAsset.findMany({
            where: {
              id: {
                in: (row.media as unknown as MediaRefDto[]).map(
                  (m) => m.assetId,
                ),
              },
              ownerId: row.ownerId,
            },
          }),
        ]);
    const state = publication
      ? publication.expiresAt <= new Date()
        ? "expired"
        : publication.status === "PAUSED"
          ? "hidden"
          : "published"
      : ["pending", "processing", "uploading"].includes(revision?.status || "")
        ? revision!.status
        : revision?.status === "approved"
          ? "approved"
          : "draft";
    return {
      id: row.id,
      version: row.version,
      draft: readDraft(row.draft),
      media: row.media,
      cover: row.cover,
      updatedAt: row.updatedAt,
      state,
      moderationStatus: revision?.status || "draft",
      canPublish:
        revision?.status === "approved" &&
        (!publication ||
          publication.expiresAt <= new Date() ||
          publication.revisionId !== revision.id),
      reason: revision?.reason || null,
      assets: await Promise.all(
        assets.map(
          (a) => loaded?.descriptions?.get(a.id) ?? this.media.describe(a),
        ),
      ),
    };
  }
  async create(ownerId: string, input: ListingWriteDto) {
    if (input.version !== 0) throw stale();
    await this.assets(ownerId, input.media, this.db, false);
    const createListing = async (
      client: Pick<PrismaService, "listing"> & {
        $executeRaw?: PrismaService["$executeRaw"];
      },
    ) => {
      const id = await generateNextListingId(client);
      return client.listing.create({
        data: {
          id,
          ownerId,
          draft: json(storedDraft(input.draft)),
          media: json(input.media),
          cover: input.cover,
        },
      });
    };
    const row =
      typeof this.db.$transaction === "function"
        ? await this.db.$transaction((tx) => createListing(tx))
        : await createListing(this.db);
    return this.serialize(row);
  }
  async detail(ownerId: string, id: string) {
    return this.serialize(await this.own(ownerId, id));
  }
  async update(ownerId: string, id: string, input: ListingWriteDto) {
    const row = await this.db.$transaction(async (tx) => {
      await this.lock(tx, id);
      await this.own(ownerId, id, tx);
      await this.assets(ownerId, input.media, tx, false);
      const result = await tx.listing.updateMany({
        where: { id, ownerId, version: input.version, archivedAt: null },
        data: {
          draft: json(storedDraft(input.draft)),
          media: json(input.media),
          cover: input.cover,
          version: { increment: 1 },
        },
      });
      if (!result.count) throw stale();
      return tx.listing.findUniqueOrThrow({ where: { id } });
    });
    return this.serialize(row);
  }
  async list(ownerId: string, page: PageDto) {
    const [result] = await this.db.$queryRaw<
      { rows: OwnerReadRow[]; total: number; counts: Record<string, number> }[]
    >(ownerListQuery(ownerId, page));
    const rows = result.rows.map((r) => ({
      ...r,
      updatedAt: new Date(r.updatedAt),
      publication: r.publication
        ? { ...r.publication, expiresAt: new Date(r.publication.expiresAt) }
        : null,
    }));
    const ids = [
      ...new Set(
        rows.flatMap((r) =>
          (r.media as unknown as MediaRefDto[]).map((m) => m.assetId),
        ),
      ),
    ];
    const assets = ids.length
      ? await this.db.mediaAsset.findMany({
          where: { ownerId, id: { in: ids } },
        })
      : [];
    const byId = new Map(assets.map((a) => [a.id, a]));
    const descriptions = await this.describeAssets(assets);
    return new PaginatedResult(
      await Promise.all(
        rows.map((r) =>
          this.serialize(r, {
            revision: r.revision,
            publication: r.publication,
            assets: (r.media as unknown as MediaRefDto[]).flatMap((m) => {
              const asset = byId.get(m.assetId);
              return asset ? [asset] : [];
            }),
            descriptions,
          }),
        ),
      ),
      {
        page: page.page,
        limit: page.limit,
        total: result.total,
        totalPages: Math.ceil(result.total / page.limit),
        counts: result.counts,
      },
    );
  }
  async submit(ownerId: string, id: string, version: number) {
    const row = await this.own(ownerId, id);
    if (row.version !== version) throw stale();
    const draft = readDraft(row.draft);
    validateSubmission(draft);
    const refs = row.media as unknown as MediaRefDto[];
    validateListingMedia(
      draft.type,
      refs.map((ref) => ref.slot),
      row.cover,
    );
    if (
      await this.db.listingRevision.findFirst({
        where: {
          listingId: id,
          status: { in: ["pending", "processing", "uploading"] },
        },
      })
    )
      throw new ConflictException("Tin đang chờ duyệt.");
    const readyAssets = await this.assets(ownerId, refs);
    const images = readyAssets.filter((asset) => asset.kind === "IMAGE");
    if (
      new Set(images.map((asset) => asset.fingerprint)).size !== images.length
    )
      throw new BadRequestException("Các góc ảnh phải khác nhau.");
    const location = await this.geo.locate(draft);
    await this.db.$transaction(async (tx) => {
      await this.lock(tx, id);
      const current = await this.own(ownerId, id, tx);
      if (current.version !== version) throw stale();
      if (
        await tx.listingRevision.findFirst({
          where: {
            listingId: id,
            status: { in: ["pending", "processing", "uploading"] },
          },
        })
      )
        throw new ConflictException("Tin đang chờ duyệt.");
      const assets = await this.assets(ownerId, refs, tx);
      if (
        new Set(
          assets.filter((a) => a.kind === "IMAGE").map((a) => a.fingerprint),
        ).size !== assets.filter((a) => a.kind === "IMAGE").length
      )
        throw new BadRequestException("Các góc ảnh phải khác nhau.");
      const latestRevision = await tx.listingRevision.findFirst({
        where: { listingId: id },
        orderBy: { revision: "desc" },
        select: { revision: true },
      });
      const nextRevision = Math.max(
        version,
        (latestRevision?.revision ?? 0) + 1,
      );
      const nextVersion = Math.max(version + 1, nextRevision + 1);
      await tx.listingRevision.create({
        data: {
          listingId: id,
          revision: nextRevision,
          draft: json(storedDraft(draft)),
          media: json(row.media),
          cover: row.cover,
          ...location,
        },
      });
      await tx.listing.update({
        where: { id },
        data: { version: nextVersion },
      });
    });
    return this.detail(ownerId, id);
  }
  async action(
    ownerId: string,
    id: string,
    version: number,
    action: "archive" | "hide" | "resume" | "copy",
  ) {
    if (action === "copy") {
      const original = await this.own(ownerId, id);
      if (original.version !== version) throw stale();
      return this.create(ownerId, {
        version: 0,
        draft: original.draft as unknown as ListingDraftDto,
        media: original.media as unknown as MediaRefDto[],
        cover: original.cover,
      });
    }
    await this.db.$transaction(async (tx) => {
      await this.lock(tx, id);
      const row = await this.own(ownerId, id, tx);
      if (row.version !== version) throw stale();
      if (action === "archive") {
        await tx.listingRevision.updateMany({
          where: {
            listingId: id,
            status: { in: ["uploading", "processing", "pending"] },
          },
          data: { status: "withdrawn" },
        });
        await tx.listingPublication.updateMany({
          where: { listingId: id, status: { in: ["ACTIVE", "PAUSED"] } },
          data: { status: "ENDED" },
        });
        await tx.listing.update({
          where: { id },
          data: { archivedAt: new Date(), version: { increment: 1 } },
        });
      } else {
        const changed = await tx.listingPublication.updateMany({
          where: {
            listingId: id,
            status: action === "hide" ? "ACTIVE" : "PAUSED",
            expiresAt: { gt: new Date() },
          },
          data: { status: action === "hide" ? "PAUSED" : "ACTIVE" },
        });
        if (!changed.count)
          throw new ConflictException("Tin không ở trạng thái phù hợp.");
        await tx.listing.update({
          where: { id },
          data: { version: { increment: 1 } },
        });
      }
    });
    return action === "archive" ? { archived: true } : this.detail(ownerId, id);
  }
  private async describeAssets(assets: MediaAsset[]) {
    return new Map(
      await Promise.all(
        assets.map(async (a) => [a.id, await this.media.describe(a)] as const),
      ),
    );
  }
  async queue(page: ModerationQueryDto) {
    const [result] = await this.db.$queryRaw<
      { counts: Record<string, number>; rows: QueueRow[] }[]
    >(moderationQuery(page));
    const total =
      page.status && page.status !== "all"
        ? result.counts[page.status] || 0
        : Object.values(result.counts).reduce((sum, count) => sum + count, 0);
    const ids = [
      ...new Set(
        result.rows.flatMap((r) =>
          (r.media as unknown as MediaRefDto[]).map((m) => m.assetId),
        ),
      ),
    ];
    const assets = ids.length
      ? await this.db.mediaAsset.findMany({ where: { id: { in: ids } } })
      : [];
    const byId = new Map(assets.map((a) => [a.id, a]));
    // Reuse media descriptions across listings within this request.
    // This map lives only for the request; it never caches permissions or listing visibility.
    const descriptions = await this.describeAssets(assets);
    return new PaginatedResult(
      await Promise.all(
        result.rows.map((r) =>
          this.reviewResult(
            r.id,
            { ...r, submittedAt: new Date(r.submittedAt) },
            r.owner,
            (r.media as unknown as MediaRefDto[]).flatMap((m) => {
              const asset = byId.get(m.assetId);
              return asset?.ownerId === r.ownerId ? [asset] : [];
            }),
            descriptions,
          ),
        ),
      ),
      {
        page: page.page,
        limit: page.limit,
        total,
        totalPages: Math.ceil(total / page.limit),
        counts: result.counts,
      },
    );
  }
  async review(id: string) {
    const row = await this.db.listingRevision.findFirst({
      where: { listingId: id, listing: { archivedAt: null } },
      orderBy: { revision: "desc" },
      include: {
        listing: {
          include: {
            owner: {
              select: { id: true, fullName: true, email: true, phone: true },
            },
          },
        },
      },
    });
    if (!row) throw new NotFoundException();
    const assets = await this.db.mediaAsset.findMany({
      where: {
        ownerId: row.listing.ownerId,
        id: {
          in: (row.media as unknown as MediaRefDto[]).map((m) => m.assetId),
        },
      },
    });
    return this.reviewResult(id, row, row.listing.owner, assets);
  }
  private async reviewResult(
    id: string,
    row: {
      revision: number;
      submittedAt: Date;
      status: string;
      draft: Prisma.JsonValue;
      media: Prisma.JsonValue;
      cover: number;
      checks: string[];
      reason: string | null;
    },
    owner: { id: string; fullName: string; email: string; phone: string },
    assets: MediaAsset[],
    descriptions?: Map<string, DescribedAsset>,
  ) {
    const ids = new Set(
      (row.media as unknown as MediaRefDto[]).map((m) => m.assetId),
    );
    return {
      id,
      revision: row.revision,
      submittedAt: row.submittedAt,
      status: row.status,
      draft: readDraft(row.draft),
      media: row.media,
      cover: row.cover,
      assets: await Promise.all(
        assets
          .filter((a) => ids.has(a.id))
          .map((a) => descriptions?.get(a.id) ?? this.media.describe(a)),
      ),
      owner,
      checks: row.checks,
      reason: row.reason,
    };
  }
  async decide(actorId: string, id: string, input: DecisionDto) {
    if (input.checks.length !== 6)
      throw new BadRequestException("Cần đủ 6 nhóm kiểm duyệt.");
    if (input.decision === "approved" && input.checks.some((c) => c !== "pass"))
      throw new BadRequestException("Phải đạt đủ 6 nhóm trước khi duyệt.");
    if (
      input.decision === "changes_requested" &&
      !input.checks.includes("changes")
    )
      throw new BadRequestException("Chọn ít nhất một nhóm cần sửa.");
    await this.db.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(437705942)`;
      const actor = await tx.user.findFirst({
        where: {
          id: actorId,
          disabledAt: null,
          roles: { some: { roleCode: "ADMIN" } },
        },
      });
      if (!actor) throw new ConflictException("Quyền quản trị đã thay đổi.");
      await this.lock(tx, id);
      const changed = await tx.listingRevision.updateMany({
        where: {
          listingId: id,
          revision: input.revision,
          status: "pending",
          listing: { archivedAt: null },
        },
        data: {
          status: input.decision,
          reason: input.reason.trim(),
          checks: input.checks,
          decidedBy: actorId,
          decidedAt: new Date(),
        },
      });
      if (!changed.count)
        throw new ConflictException(
          "Phiên bản đã được xử lý hoặc không còn chờ duyệt.",
        );
      if (input.decision === "approved") {
        const current = await tx.listing.findUniqueOrThrow({ where: { id } });
        const revision = await tx.listingRevision.findFirst({
          where: { listingId: id },
          orderBy: { revision: "desc" },
        });
        if (!revision || revision.revision !== input.revision)
          throw new ConflictException(
            "Có phiên bản mới hơn cần được kiểm duyệt.",
          );
        await this.assets(
          current.ownerId,
          revision.media as unknown as MediaRefDto[],
          tx,
        );
        const committed = await tx.listingPublication.findFirst({
          where: {
            listingId: id,
            status: { in: ["ACTIVE", "PAUSED"] },
            expiresAt: { gt: new Date() },
          },
        });
        await this.publishRevision(tx, current, revision, committed, true);
      }
    });
    return this.review(id);
  }
  async publish(ownerId: string, id: string, version: number, renew = false) {
    const row = await this.own(ownerId, id);
    const revision = await this.db.listingRevision.findFirst({
      where: { listingId: id },
      orderBy: { revision: "desc" },
    });
    if (!revision || revision.status !== "approved")
      throw new ConflictException(
        "Phiên bản gửi duyệt mới nhất chưa được phê duyệt.",
      );
    await this.assets(ownerId, revision.media as unknown as MediaRefDto[]);
    const previousTerm = await this.db.listingPublication.findFirst({
      where: { listingId: id },
      orderBy: { startsAt: "desc" },
    });
    const active =
      previousTerm &&
      ["ACTIVE", "PAUSED"].includes(previousTerm.status) &&
      previousTerm.expiresAt > new Date()
        ? previousTerm
        : null;
    if (previousTerm && !active && !renew)
      throw new ConflictException(
        "Tin đã hết hạn. Chọn gia hạn để bắt đầu kỳ đăng mới.",
      );
    if (active?.revisionId === revision.id) return this.detail(ownerId, id);
    if (row.version !== version) throw stale();
    await this.db.$transaction(async (tx) => {
      await this.lock(tx, id);
      const current = await this.own(ownerId, id, tx);
      const latest = await tx.listingRevision.findFirst({
        where: { listingId: id },
        orderBy: { revision: "desc" },
      });
      if (latest?.id !== revision.id || latest.status !== "approved")
        throw stale();
      const committed = await tx.listingPublication.findFirst({
        where: {
          listingId: id,
          status: { in: ["ACTIVE", "PAUSED"] },
          expiresAt: { gt: new Date() },
        },
      });
      if (committed?.revisionId === revision.id) return;
      // An edit must never silently become a paid renewal if its term expired
      // while waiting for the transaction. Reload and explicitly renew instead.
      if (active && committed?.id !== active.id)
        throw new ConflictException(
          "Kỳ đăng tin đã hết hạn. Tải lại để gia hạn.",
        );
      if (current.version !== version) throw stale();
      await this.publishRevision(tx, current, revision, committed);
    });
    return this.detail(ownerId, id);
  }

  private async publishRevision(
    tx: Prisma.TransactionClient,
    current: Listing,
    revision: ListingRevision,
    committed: ListingPublication | null,
    activate = false,
  ) {
    const id = current.id;
    const ownerId = current.ownerId;
    const d = revision.draft as unknown as ListingDraftDto;
    if (!committed) {
      await tx.listingGrant.upsert({
        where: { userId: ownerId },
        create: { userId: ownerId },
        update: {},
      });
      await tx.$queryRaw<
        { user_id: string }[]
      >`UPDATE dwell.listing_grants SET consumed=consumed+1, quantity=GREATEST(quantity, consumed+1) WHERE user_id=${ownerId} RETURNING user_id`;
      await tx.listingPublication.updateMany({
        where: { listingId: id, status: { in: ["ACTIVE", "PAUSED"] } },
        data: { status: "ENDED" },
      });
    }
    if (!current.roomId) {
      const property = await tx.property.create({
        data: {
          landlordId: ownerId,
          address: d.address,
          ward: d.ward,
          district: d.district,
          province: d.province,
          latitude: revision.latitude,
          longitude: revision.longitude,
        },
      });
      const room = await tx.room.create({
        data: {
          propertyId: property.id,
          roomNumber: "1",
          areaSqm: d.area,
          basePriceMonthly: d.rent,
          depositAmount: d.deposit || null,
          maxTenants: d.type === "Mặt bằng" ? null : Number(d.maxTenants),
        },
      });
      await tx.listing.update({ where: { id }, data: { roomId: room.id } });
    }
    if (current.roomId) {
      const room = await tx.room.update({
        where: { id: current.roomId },
        data: {
          areaSqm: d.area,
          basePriceMonthly: d.rent,
          depositAmount: d.deposit || null,
          maxTenants: d.type === "Mặt bằng" ? null : Number(d.maxTenants),
        },
      });
      await tx.property.update({
        where: { id: room.propertyId },
        data: {
          address: d.address,
          ward: d.ward,
          district: d.district,
          province: d.province,
          latitude: revision.latitude,
          longitude: revision.longitude,
        },
      });
    }
    if (committed) {
      await tx.listingPublication.update({
        where: { id: committed.id },
        data: {
          revisionId: revision.id,
          ...(activate ? { status: "ACTIVE" } : {}),
        },
      });
    } else {
      const publication = await tx.listingPublication.create({
        data: {
          listingId: id,
          revisionId: revision.id,
          expiresAt: new Date(Date.now() + 30 * 86400000),
        },
      });
      await tx.listingUsage.create({
        data: { publicationId: publication.id, userId: ownerId },
      });
    }
    if (!activate)
      await tx.listing.update({
        where: { id },
        data: { version: { increment: 1 } },
      });
  }
}
