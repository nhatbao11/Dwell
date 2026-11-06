import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../../database/prisma.service.js";
import { PaginatedResult } from "../../common/pagination/paginated-result.js";
import { PublicListingsService } from "../listings/public-listings.service.js";
import type {
  CreateSavedSearchDto,
  TenantSavedPageDto,
  UpdateSavedSearchDto,
} from "./tenant-saved.dto.js";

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

  async saveSearch(tenantId: string, input: CreateSavedSearchDto) {
    return this.db.savedSearch.upsert({
      where: {
        tenantId_searchHref: { tenantId, searchHref: input.searchHref },
      },
      create: { tenantId, ...input },
      update: { title: input.title, filters: input.filters },
      select: {
        id: true,
        title: true,
        searchHref: true,
        filters: true,
        notificationsEnabled: true,
        savedAt: true,
      },
    });
  }

  async searches(tenantId: string, page: TenantSavedPageDto) {
    const where = { tenantId };
    const [data, total] = await this.db.$transaction([
      this.db.savedSearch.findMany({
        where,
        orderBy: [{ savedAt: "desc" }, { id: "asc" }],
        skip: (page.page - 1) * page.limit,
        take: page.limit,
        select: {
          id: true,
          title: true,
          searchHref: true,
          filters: true,
          notificationsEnabled: true,
          savedAt: true,
        },
      }),
      this.db.savedSearch.count({ where }),
    ]);
    return new PaginatedResult(data, {
      page: page.page,
      limit: page.limit,
      total,
      totalPages: Math.ceil(total / page.limit),
    });
  }

  async updateSearch(
    tenantId: string,
    id: string,
    input: UpdateSavedSearchDto,
  ) {
    const result = await this.db.savedSearch.updateMany({
      where: { id, tenantId },
      data: input,
    });
    if (!result.count) throw new NotFoundException();
    return { id, notificationsEnabled: input.notificationsEnabled };
  }

  async removeSearch(tenantId: string, id: string) {
    await this.db.savedSearch.deleteMany({ where: { id, tenantId } });
    return { id, saved: false };
  }
}
