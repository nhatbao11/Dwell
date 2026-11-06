import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../../database/prisma.service.js";
import { PaginatedResult } from "../../common/pagination/paginated-result.js";
import { PublicListingsService } from "../listings/public-listings.service.js";
import type { TenantSavedPageDto } from "./tenant-saved.dto.js";

@Injectable()
export class TenantSavedService {
  constructor(
    private readonly db: PrismaService,
    private readonly rentals: PublicListingsService,
  ) {}

  private visibleListingWhere() {
    return {
      archivedAt: null,
      owner: { disabledAt: null },
      room: { is: { status: "AVAILABLE" } },
      publications: {
        some: { status: "ACTIVE", expiresAt: { gt: new Date() } },
      },
    } as const;
  }

  async saveListing(tenantId: string, listingId: string) {
    const listing = await this.db.listing.findFirst({
      where: { id: listingId, ...this.visibleListingWhere() },
      select: { id: true },
    });
    if (!listing)
      throw new NotFoundException({
        code: "LISTING_NOT_AVAILABLE",
        message: "Tin này không còn công khai hoặc phòng đã được thuê.",
      });
    const saved = await this.db.savedListing.upsert({
      where: { tenantId_listingId: { tenantId, listingId } },
      create: { tenantId, listingId },
      update: {},
    });
    return { listingId: saved.listingId, savedAt: saved.savedAt };
  }

  async removeListing(tenantId: string, listingId: string) {
    await this.db.savedListing.deleteMany({ where: { tenantId, listingId } });
    return { listingId, saved: false };
  }

  async listings(tenantId: string, page: TenantSavedPageDto) {
    const where = {
      tenantId,
      listing: this.visibleListingWhere(),
    } as const;
    const [rows, total] = await this.db.$transaction([
      this.db.savedListing.findMany({
        where,
        orderBy: [{ savedAt: "desc" }, { listingId: "asc" }],
        skip: (page.page - 1) * page.limit,
        take: page.limit,
        select: { listingId: true, savedAt: true },
      }),
      this.db.savedListing.count({ where }),
    ]);
    const summaries = await this.rentals.summariesByIds(
      rows.map((row) => row.listingId),
    );
    const byId = new Map(summaries.map((listing) => [listing.id, listing]));
    return new PaginatedResult(
      rows.flatMap((row) => {
        const listing = byId.get(row.listingId);
        return listing
          ? [{ id: row.listingId, savedAt: row.savedAt, listing }]
          : [];
      }),
      {
        page: page.page,
        limit: page.limit,
        total,
        totalPages: Math.ceil(total / page.limit),
      },
    );
  }
}
