import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../../database/prisma.service.js";
import { ServicesService } from "../services/services.service.js";
import type {
  CreateFinanceSessionDto,
  ReconcileFinanceSessionDto,
  RecordUserSearchDto,
} from "./finance.dto.js";

interface FinancePkgRow {
  id: string;
  name: string;
  price: number;
  credits: number;
  term: number;
  group: string;
  status: string;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

@Injectable()
export class FinanceService {
  private initialized = false;
  private initPromise: Promise<void> | null = null;

  constructor(
    private readonly db: PrismaService,
    private readonly services: ServicesService,
  ) {}

  async ensureTablesAndSeed(): Promise<void> {
    if (this.initialized) return;
    if (this.initPromise) {
      await this.initPromise;
      return;
    }
    this.initPromise = this.doEnsureTables().finally(() => {
      this.initPromise = null;
    });
    await this.initPromise;
  }

  private async doEnsureTables(): Promise<void> {
    await this.services.ensureTablesAndSeed();

    await this.db.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "dwell"."finance_sessions" (
        "sid" VARCHAR(40) NOT NULL,
        "at" TIMESTAMPTZ(3) NOT NULL,
        "user_id" VARCHAR(60) NOT NULL,
        "user_name" VARCHAR(120) NOT NULL DEFAULT '',
        "package_id" VARCHAR(40) NOT NULL,
        "package_name" VARCHAR(100) NOT NULL,
        "package_price" INTEGER NOT NULL DEFAULT 0,
        "package_credits" INTEGER NOT NULL DEFAULT 1,
        "package_term" INTEGER NOT NULL DEFAULT 30,
        "package_group" VARCHAR(60) NOT NULL DEFAULT 'Gói đăng tin',
        "package_status" VARCHAR(30) NOT NULL DEFAULT 'Đang bán',
        "order_id" VARCHAR(40) NOT NULL DEFAULT '',
        "stopped_at" INTEGER NOT NULL DEFAULT 5,
        "pay_status" VARCHAR(40) NOT NULL DEFAULT '',
        "verified" INTEGER,
        "refund" INTEGER NOT NULL DEFAULT 0,
        "recon" VARCHAR(40) NOT NULL DEFAULT '',
        "activation" VARCHAR(40) NOT NULL DEFAULT '',
        "invoice" VARCHAR(40) NOT NULL DEFAULT '',
        "expired" BOOLEAN NOT NULL DEFAULT false,
        "used" INTEGER NOT NULL DEFAULT 0,
        "expected" INTEGER,
        "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "finance_sessions_pkey" PRIMARY KEY ("sid")
      );
    `);

    await this.db.$executeRawUnsafe(`
      CREATE INDEX IF NOT EXISTS "finance_sessions_at_sid_idx"
        ON "dwell"."finance_sessions"("at" DESC, "sid" DESC);
    `);

    await this.db.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "dwell"."user_search_logs" (
        "id" UUID NOT NULL DEFAULT gen_random_uuid(),
        "user_id" VARCHAR(60),
        "visitor_id" VARCHAR(60) NOT NULL DEFAULT '',
        "user_name" VARCHAR(120) NOT NULL DEFAULT 'Khách vãng lai',
        "user_role" VARCHAR(30) NOT NULL DEFAULT 'GUEST',
        "search_mode" VARCHAR(30) NOT NULL DEFAULT 'filter',
        "keyword" VARCHAR(200) NOT NULL DEFAULT '',
        "province" VARCHAR(100) NOT NULL DEFAULT '',
        "district" VARCHAR(100) NOT NULL DEFAULT '',
        "property_type" VARCHAR(60) NOT NULL DEFAULT '',
        "min_price" INTEGER,
        "max_price" INTEGER,
        "radius_km" DOUBLE PRECISION,
        "amenities" JSONB NOT NULL DEFAULT '[]',
        "results_count" INTEGER NOT NULL DEFAULT 0,
        "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "user_search_logs_pkey" PRIMARY KEY ("id")
      );
    `);

    await this.db.$executeRawUnsafe(`
      ALTER TABLE "dwell"."user_search_logs"
        ADD COLUMN IF NOT EXISTS "visitor_id" VARCHAR(60) NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS "user_role" VARCHAR(30) NOT NULL DEFAULT 'GUEST';
    `);

    await this.db.$executeRawUnsafe(`
      CREATE INDEX IF NOT EXISTS "user_search_logs_created_at_id_idx"
        ON "dwell"."user_search_logs"("created_at" DESC, "id" DESC);
    `);

    this.initialized = true;
  }

  async list() {
    await this.ensureTablesAndSeed();

    const [dbPackages, dbSubs, sessionRows, searchRows, activeUsers] =
      await Promise.all([
        this.db.servicePackage.findMany({
          orderBy: [{ order: "asc" }, { price: "asc" }],
        }),
        this.db.serviceSubscription.findMany({
          include: {
            user: { select: { id: true, fullName: true } },
            pkg: true,
          },
          orderBy: { createdAt: "desc" },
        }),
        this.db.financeSession.findMany({
          orderBy: [{ at: "desc" }, { sid: "desc" }],
        }),
        this.db.userSearchLog.findMany({
          where: {
            userRole: { in: ["GUEST", "TENANT"] },
            searchMode: { in: ["filter", "workplace"] },
          },
          orderBy: [{ createdAt: "desc" }, { id: "desc" }],
          take: 500,
        }),
        this.db.user.findMany({
          where: { disabledAt: null },
          select: { id: true, fullName: true, email: true, phone: true },
          orderBy: { createdAt: "desc" },
          take: 100,
        }),
      ]);

    // Sync any paid ServiceSubscriptions into dwell.finance_sessions
    for (const sub of dbSubs) {
      if (sub.price <= 0) continue;
      const syntheticSid = `CHK-SUB-${sub.id}`;
      if (!sessionRows.some((s) => s.sid === syntheticSid)) {
        const benefits = Array.isArray(sub.benefits)
          ? (sub.benefits as { kind?: string; quantity?: number }[])
          : [];
        const credits = Math.max(
          1,
          benefits
            .filter((b) => b.kind === "listing")
            .reduce((sum, b) => sum + (Number(b.quantity) || 0), 0),
        );
        const created = await this.db.financeSession.upsert({
          where: { sid: syntheticSid },
          update: {
            expired: sub.status === "expired",
            used: Math.max(0, credits - sub.remaining),
          },
          create: {
            sid: syntheticSid,
            at: sub.createdAt,
            userId: sub.userId,
            userName: sub.user.fullName,
            packageId: sub.packageId,
            packageName: sub.packageName,
            packagePrice: sub.price,
            packageCredits: credits,
            packageTerm: sub.pkg?.duration ?? 30,
            packageGroup: sub.pkg?.group || "Gói đăng tin",
            packageStatus:
              sub.pkg?.status === "active" ? "Đang bán" : "Ngừng bán",
            orderId: `ORD-SUB-${sub.id.slice(-5)}`,
            stoppedAt: 5,
            payStatus: "Đã thanh toán",
            verified: sub.price,
            refund: 0,
            recon: "Đã đối soát",
            activation: "Đã kích hoạt",
            invoice: "Đã phát hành",
            expired: sub.status === "expired",
            used: Math.max(0, credits - sub.remaining),
            expected: sub.price,
          },
        });
        sessionRows.unshift(created);
      }
    }

    // Build FinancePackage list strictly from real service_packages in DB
    const pkgMap = new Map<string, FinancePkgRow>();
    for (const sp of dbPackages) {
      const benefits = Array.isArray(sp.benefits)
        ? (sp.benefits as { kind?: string; quantity?: number }[])
        : [];
      const credits = Math.max(
        1,
        benefits
          .filter((b) => b.kind === "listing")
          .reduce((sum, b) => sum + (Number(b.quantity) || 0), 0),
      );
      pkgMap.set(sp.id, {
        id: sp.id,
        name: sp.displayName || sp.name,
        price: sp.price,
        credits,
        term: sp.duration,
        group: sp.group || "Gói đăng tin",
        status: sp.status === "active" ? "Đang bán" : "Ngừng bán",
      });
    }

    const packages = Array.from(pkgMap.values());
    const sessions = sessionRows.map((s) => ({
      sid: s.sid,
      at: s.at.toISOString(),
      userId: s.userId,
      userName: s.userName || s.userId,
      pkg: pkgMap.get(s.packageId) ?? {
        id: s.packageId,
        name: s.packageName,
        price: s.packagePrice,
        credits: s.packageCredits,
        term: s.packageTerm,
        group: s.packageGroup,
        status: s.packageStatus,
      },
      order: s.orderId,
      stoppedAt: s.stoppedAt,
      payStatus: s.payStatus,
      verified: s.verified,
      refund: s.refund,
      recon: s.recon,
      activation: s.activation,
      invoice: s.invoice,
      expired: s.expired,
      used: s.used,
      expected: s.expected,
    }));

    const searchLogs = searchRows
      .filter((l) => {
        const role = l.userRole || (l.userId ? "TENANT" : "GUEST");
        if (role !== "GUEST" && role !== "TENANT") return false;
        if (l.searchMode !== "filter" && l.searchMode !== "workplace") {
          return false;
        }
        const amenities = Array.isArray(l.amenities)
          ? (l.amenities as string[]).filter(Boolean)
          : [];
        const kw = (l.keyword || "").trim();
        if (kw === "Mở trang Tìm kiếm & Bộ lọc") return false;
        const hasCriteria = Boolean(
          (l.province && l.province.trim()) ||
          (l.district && l.district.trim()) ||
          (l.propertyType && l.propertyType.trim()) ||
          (l.minPrice !== null && l.minPrice > 0) ||
          (l.maxPrice !== null && l.maxPrice > 0) ||
          (l.radiusKm !== null && l.radiusKm > 0) ||
          amenities.length > 0 ||
          kw.startsWith("Lọc phòng:") ||
          kw.startsWith("Tìm quanh:"),
        );
        return hasCriteria;
      })
      .map((l) => ({
        id: l.id,
        userId: l.userId,
        visitorId: l.visitorId || "",
        userName: l.userName || "Khách vãng lai",
        userRole: (l.userRole || (l.userId ? "TENANT" : "GUEST")) as
          "GUEST" | "TENANT" | "LANDLORD" | "ADMIN",
        searchMode: l.searchMode as
          | "filter"
          | "workplace"
          | "view_room"
          | "save_room"
          | "contact_landlord"
          | "landlord_action",
        keyword: l.keyword,
        province: l.province,
        district: l.district,
        propertyType: l.propertyType,
        minPrice: l.minPrice,
        maxPrice: l.maxPrice,
        radiusKm: l.radiusKm,
        amenities: Array.isArray(l.amenities) ? (l.amenities as string[]) : [],
        resultsCount: l.resultsCount,
        createdAt: l.createdAt.toISOString(),
      }));

    return {
      packages,
      sessions,
      searchLogs,
      users: activeUsers,
      snapshot: new Date().toISOString(),
    };
  }

  async createSession(dto: CreateFinanceSessionDto) {
    await this.ensureTablesAndSeed();

    const dbPkg = await this.db.servicePackage.findUnique({
      where: { id: dto.packageId },
    });
    if (!dbPkg) {
      throw new NotFoundException(
        `Không tìm thấy gói dịch vụ ${dto.packageId} trong cơ sở dữ liệu.`,
      );
    }

    const pkgPrice = dbPkg.price;
    const pkgName = dbPkg.displayName || dbPkg.name;
    const pkgTerm = dbPkg.duration;
    const pkgGroup = dbPkg.group || "Gói đăng tin";
    const pkgCredits = Math.max(
      1,
      (Array.isArray(dbPkg.benefits)
        ? (dbPkg.benefits as { kind?: string; quantity?: number }[])
        : []
      )
        .filter((b) => b.kind === "listing")
        .reduce((sum, b) => sum + (Number(b.quantity) || 0), 0),
    );

    let resolvedUserName = dto.userName?.trim() || "";
    if (!resolvedUserName && UUID_REGEX.test(dto.userId)) {
      const user = await this.db.user.findUnique({
        where: { id: dto.userId },
        select: { fullName: true },
      });
      if (user) resolvedUserName = user.fullName;
    }

    const suffix = String(Math.floor(10000 + Math.random() * 89999));
    const sid = `CHK-${new Date().getFullYear()}-${suffix}`;
    const stoppedAt = dto.stoppedAt ?? 5;
    const orderId =
      stoppedAt >= 4 ? `ORD-${new Date().getFullYear()}-${suffix}` : "";
    const isPaid = dto.payStatus === "Đã thanh toán";
    const verified =
      dto.verified !== undefined
        ? dto.verified
        : isPaid
          ? pkgPrice
          : dto.payStatus === "Cần đối soát"
            ? pkgPrice
            : null;
    const recon =
      dto.recon ||
      (isPaid
        ? "Đã đối soát"
        : dto.payStatus === "Cần đối soát"
          ? "Chờ đối soát"
          : "");
    const activation =
      dto.activation || (isPaid ? "Đã kích hoạt" : "Chưa kích hoạt");
    const invoice = dto.invoice || (isPaid ? "Đã phát hành" : "Chờ thanh toán");

    const created = await this.db.$transaction(async (tx) => {
      const row = await tx.financeSession.create({
        data: {
          sid,
          at: new Date(),
          userId: dto.userId,
          userName: resolvedUserName || dto.userId,
          packageId: dto.packageId,
          packageName: pkgName,
          packagePrice: pkgPrice,
          packageCredits: pkgCredits,
          packageTerm: pkgTerm,
          packageGroup: pkgGroup,
          packageStatus: dbPkg.status === "active" ? "Đang bán" : "Ngừng bán",
          orderId,
          stoppedAt,
          payStatus: dto.payStatus,
          verified,
          refund: dto.refund ?? 0,
          recon,
          activation,
          invoice,
          expired: dto.payStatus === "Hết hạn",
          used: 0,
          expected: stoppedAt >= 4 ? pkgPrice : null,
        },
      });

      if (
        isPaid &&
        activation === "Đã kích hoạt" &&
        pkgCredits > 0 &&
        UUID_REGEX.test(dto.userId)
      ) {
        const userExists = await tx.user.findUnique({
          where: { id: dto.userId },
          select: { id: true },
        });
        if (userExists) {
          await tx.listingGrant.upsert({
            where: { userId: dto.userId },
            create: {
              userId: dto.userId,
              quantity: 3 + pkgCredits,
              consumed: 0,
              campaign: `finance-pkg-${dto.packageId.toLowerCase()}`,
            },
            update: {
              quantity: { increment: pkgCredits },
            },
          });
        }
      }

      return row;
    });

    return {
      sid: created.sid,
      at: created.at.toISOString(),
      userId: created.userId,
      userName: created.userName,
      pkg: {
        id: created.packageId,
        name: created.packageName,
        price: created.packagePrice,
        credits: created.packageCredits,
        term: created.packageTerm,
        group: created.packageGroup,
        status: created.packageStatus,
      },
      order: created.orderId,
      stoppedAt: created.stoppedAt,
      payStatus: created.payStatus,
      verified: created.verified,
      refund: created.refund,
      recon: created.recon,
      activation: created.activation,
      invoice: created.invoice,
      expired: created.expired,
      used: created.used,
      expected: created.expected,
    };
  }

  async reconcileSession(sid: string, dto: ReconcileFinanceSessionDto) {
    await this.ensureTablesAndSeed();

    const existing = await this.db.financeSession.findUnique({
      where: { sid },
    });
    if (!existing) {
      throw new NotFoundException(`Không tìm thấy giao dịch ${sid}`);
    }

    const verified =
      dto.verified !== undefined
        ? dto.verified
        : dto.recon === "Đã đối soát"
          ? (existing.expected ?? existing.packagePrice)
          : existing.verified;
    const payStatus =
      dto.payStatus ??
      (dto.recon === "Đã đối soát" ? "Đã thanh toán" : existing.payStatus);
    const activation =
      dto.activation ??
      (dto.recon === "Đã đối soát" && existing.activation === "Chưa kích hoạt"
        ? "Đã kích hoạt"
        : existing.activation);
    const invoice =
      dto.invoice ??
      (dto.recon === "Đã đối soát" && existing.invoice === "Chờ thanh toán"
        ? "Đã phát hành"
        : existing.invoice);

    const updated = await this.db.financeSession.update({
      where: { sid },
      data: {
        recon: dto.recon,
        verified,
        refund: dto.refund ?? existing.refund,
        payStatus,
        activation,
        invoice,
      },
    });

    return {
      sid: updated.sid,
      at: updated.at.toISOString(),
      userId: updated.userId,
      userName: updated.userName,
      pkg: {
        id: updated.packageId,
        name: updated.packageName,
        price: updated.packagePrice,
        credits: updated.packageCredits,
        term: updated.packageTerm,
        group: updated.packageGroup,
        status: updated.packageStatus,
      },
      order: updated.orderId,
      stoppedAt: updated.stoppedAt,
      payStatus: updated.payStatus,
      verified: updated.verified,
      refund: updated.refund,
      recon: updated.recon,
      activation: updated.activation,
      invoice: updated.invoice,
      expired: updated.expired,
      used: updated.used,
      expected: updated.expected,
    };
  }

  async logSearch(dto: RecordUserSearchDto) {
    try {
      const resolvedRole = dto.userRole || (dto.userId ? "TENANT" : "GUEST");
      if (resolvedRole !== "GUEST" && resolvedRole !== "TENANT") {
        return null;
      }
      const resolvedMode = dto.searchMode || "filter";
      if (resolvedMode !== "filter" && resolvedMode !== "workplace") {
        return null;
      }

      const province = (dto.province || "").trim();
      const district = (dto.district || "").trim();
      const propertyType = (dto.propertyType || "").trim();
      const minPrice =
        dto.minPrice !== undefined && dto.minPrice > 0 ? dto.minPrice : null;
      const maxPrice =
        dto.maxPrice !== undefined && dto.maxPrice > 0 ? dto.maxPrice : null;
      const radiusKm =
        dto.radiusKm !== undefined && dto.radiusKm > 0 ? dto.radiusKm : null;
      const amenities = Array.isArray(dto.amenities)
        ? dto.amenities.map((a) => a.trim()).filter(Boolean)
        : [];
      const keyword = (dto.keyword || "").trim();

      if (keyword === "Mở trang Tìm kiếm & Bộ lọc") {
        return null;
      }

      const hasCriteria = Boolean(
        province ||
        district ||
        propertyType ||
        minPrice !== null ||
        maxPrice !== null ||
        radiusKm !== null ||
        amenities.length > 0 ||
        keyword.startsWith("Lọc phòng:") ||
        keyword.startsWith("Tìm quanh:"),
      );
      if (!hasCriteria) {
        return null;
      }

      await this.ensureTablesAndSeed();
      const row = await this.db.userSearchLog.create({
        data: {
          userId: dto.userId || null,
          visitorId: dto.visitorId || "",
          userName: dto.userName || "Khách chưa đăng nhập",
          userRole: resolvedRole,
          searchMode: resolvedMode,
          keyword,
          province,
          district,
          propertyType,
          minPrice,
          maxPrice,
          radiusKm,
          amenities,
          resultsCount: dto.resultsCount ?? 0,
        },
      });
      return {
        id: row.id,
        userId: row.userId,
        visitorId: row.visitorId,
        userName: row.userName,
        userRole: row.userRole,
        searchMode: row.searchMode,
        keyword: row.keyword,
        province: row.province,
        district: row.district,
        propertyType: row.propertyType,
        minPrice: row.minPrice,
        maxPrice: row.maxPrice,
        radiusKm: row.radiusKm,
        amenities: Array.isArray(row.amenities)
          ? (row.amenities as string[])
          : [],
        resultsCount: row.resultsCount,
        createdAt: row.createdAt.toISOString(),
      };
    } catch {
      return null;
    }
  }
}
