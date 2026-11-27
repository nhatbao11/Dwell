import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { PrismaService } from "../../database/prisma.service.js";
import type { AuthPrincipal } from "../auth/auth.interface.js";
import type {
  GrantServiceSubscriptionDto,
  PackageBenefitDto,
  SaveServicePackageDto,
  UpdateServicePackageStatusDto,
} from "./services.dto.js";

const DEFAULT_PACKAGES: SaveServicePackageDto[] = [
  {
    id: "SVC-PKG-0101",
    name: "Gói đăng tin Cơ bản",
    reference: "BASIC-5",
    audience: "landlord",
    group: "Đăng tin",
    description:
      "Gói cơ bản phù hợp cho chủ nhà có từ 1–5 phòng trống cần tìm người thuê nhanh.",
    free: false,
    price: 500000,
    duration: 30,
    startsOn: "2026-09-01",
    endsOn: "",
    benefits: [
      {
        id: "b-0",
        kind: "listing",
        quantity: 5,
        days: 30,
        condition: "Áp dụng cho mọi loại hình phòng trọ",
        description: "5 lượt đăng tin công khai, mỗi tin hiển thị 30 ngày",
      },
    ],
    once: false,
    conditions:
      "Lượt đăng chỉ trừ khi tin được duyệt và bật hiển thị công khai.",
    displayName: "Gói Cơ bản 5 lượt",
    badge: "Phổ biến",
    details:
      "Bao gồm 5 lượt đăng tin chuẩn SEO và bản đồ bán kính khu vực trên DWELL.",
    highlights: [
      "5 lượt đăng tin công khai",
      "Hiển thị 30 ngày / tin",
      "Hỗ trợ kiểm duyệt ưu tiên",
    ],
    order: 1,
    status: "active",
  },
  {
    id: "SVC-PKG-0102",
    name: "Gói đăng tin Tiết kiệm",
    reference: "SAVE-12",
    audience: "landlord",
    group: "Đăng tin",
    description:
      "Giải pháp tiết kiệm chi phí trên mỗi lượt đăng dành cho chủ dãy trọ quy mô vừa.",
    free: false,
    price: 1000000,
    duration: 90,
    startsOn: "2026-09-01",
    endsOn: "",
    benefits: [
      {
        id: "b-1",
        kind: "listing",
        quantity: 12,
        days: 30,
        condition: "Sử dụng linh hoạt trong 90 ngày",
        description: "12 lượt đăng tin công khai, mỗi tin hiển thị 30 ngày",
      },
    ],
    once: false,
    conditions: "Thời hạn sử dụng gói 90 ngày kể từ thời điểm kích hoạt.",
    displayName: "Gói Tiết kiệm 12 lượt",
    badge: "Tiết kiệm",
    details: "Tiết kiệm hơn 16% chi phí mỗi lượt đăng so với gói Cơ bản.",
    highlights: [
      "12 lượt đăng tin công khai",
      "Thời hạn gói 90 ngày",
      "Tiết kiệm chi phí theo lượt",
    ],
    order: 2,
    status: "active",
  },
  {
    id: "SVC-PKG-0103",
    name: "Gói tin nổi bật 7 ngày",
    reference: "FEAT-7",
    audience: "landlord",
    group: "Tin nổi bật",
    description:
      "Đẩy tin lên khu vực nổi bật trang chủ và ưu tiên trên kết quả tìm kiếm.",
    free: false,
    price: 300000,
    duration: 30,
    startsOn: "2026-09-01",
    endsOn: "",
    benefits: [
      {
        id: "b-2",
        kind: "featured",
        quantity: 5,
        days: 7,
        condition: "Áp dụng cho tin đã được kiểm duyệt công khai",
        description: "5 lượt gắn nhãn nổi bật trong 7 ngày",
      },
    ],
    once: false,
    conditions: "Áp dụng cho các tin đang ở trạng thái Đang hiển thị.",
    displayName: "Combo 5 lượt Tin nổi bật",
    badge: "Đề xuất",
    details: "Tăng độ phủ tiếp cận người thuê đang tìm phòng quanh khu vực.",
    highlights: ["5 lượt đẩy tin nổi bật", "Hiển thị ưu tiên 7 ngày / lượt"],
    order: 3,
    status: "active",
  },
  {
    id: "SVC-PKG-0104",
    name: "Gói quản lý nhiều tin",
    reference: "MULTI-30",
    audience: "landlord",
    group: "Quản lý nhiều tin",
    description:
      "Gói 30 lượt đăng dành cho hệ thống nhà trọ nhiều cơ sở hoặc căn hộ dịch vụ.",
    free: false,
    price: 2400000,
    duration: 180,
    startsOn: "2026-09-01",
    endsOn: "",
    benefits: [
      {
        id: "b-3",
        kind: "listing",
        quantity: 30,
        days: 30,
        condition: "",
        description: "30 lượt đăng tin trong 180 ngày",
      },
    ],
    once: false,
    conditions: "",
    displayName: "Gói Quản lý 30 lượt",
    badge: "Tiết kiệm",
    details: "Phù hợp cho chủ nhà vận hành nhiều khu trọ cùng lúc.",
    highlights: ["30 lượt đăng tin", "Hiệu lực sử dụng 180 ngày"],
    order: 4,
    status: "draft",
  },
  {
    id: "SVC-PKG-0105",
    name: "Gói đăng tin thử nghiệm",
    reference: "TRIAL-2",
    audience: "landlord",
    group: "Đăng tin",
    description:
      "Gói trải nghiệm ngắn hạn cho chiến dịch thử nghiệm khu vực mới.",
    free: true,
    price: 0,
    duration: 14,
    startsOn: "2026-09-01",
    endsOn: "",
    benefits: [
      {
        id: "b-4",
        kind: "listing",
        quantity: 2,
        days: 30,
        condition: "",
        description: "2 lượt đăng tin thử nghiệm",
      },
    ],
    once: false,
    conditions: "",
    displayName: "Gói Thử nghiệm 2 lượt",
    badge: "",
    details: "",
    highlights: ["2 lượt đăng miễn phí", "Hiệu lực 14 ngày"],
    order: 5,
    status: "stopped",
  },
  {
    id: "SVC-PKG-0106",
    name: "Gói chủ nhà chuyên nghiệp",
    reference: "PRO-50",
    audience: "landlord",
    group: "Quản lý nhiều tin",
    description: "Gói 50 lượt đăng cả năm cho đối tác chủ nhà quy mô lớn.",
    free: false,
    price: 3500000,
    duration: 365,
    startsOn: "2026-09-01",
    endsOn: "",
    benefits: [
      {
        id: "b-5",
        kind: "listing",
        quantity: 50,
        days: 30,
        condition: "",
        description: "50 lượt đăng tin trong 365 ngày",
      },
    ],
    once: false,
    conditions: "",
    displayName: "Gói Chuyên nghiệp 50 lượt",
    badge: "",
    details: "",
    highlights: ["50 lượt đăng tin", "Thời hạn 365 ngày"],
    order: 6,
    status: "stopped",
  },
  {
    id: "SVC-PKG-0107",
    name: "Hỗ trợ tìm phòng",
    reference: "FIND-1",
    audience: "tenant",
    group: "Tìm phòng",
    description:
      "Đội ngũ DWELL lọc danh sách phòng trống theo bán kính nơi làm việc và ngân sách.",
    free: false,
    price: 200000,
    duration: 30,
    startsOn: "2026-09-01",
    endsOn: "",
    benefits: [
      {
        id: "b-6",
        kind: "consultation",
        quantity: 2,
        days: 30,
        condition: "Hỗ trợ đề xuất và xác minh lịch xem phòng",
        description: "2 lượt tư vấn & gợi ý danh sách phòng phù hợp",
      },
    ],
    once: false,
    conditions: "",
    displayName: "Gói Hỗ trợ tìm phòng",
    badge: "Phổ biến",
    details: "Tiết kiệm thời gian tìm trọ quanh KCN và trường đại học.",
    highlights: ["2 phiên tư vấn chọn lọc phòng", "Hỗ trợ đặt lịch xem phòng"],
    order: 7,
    status: "active",
  },
  {
    id: "SVC-PKG-0108",
    name: "Tư vấn thuê nhà 1-1",
    reference: "ADV-1",
    audience: "tenant",
    group: "Tư vấn thuê nhà",
    description:
      "Tư vấn kiểm tra điều khoản hợp đồng, chi phí điện nước và cọc trước khi ký.",
    free: false,
    price: 500000,
    duration: 30,
    startsOn: "2026-09-01",
    endsOn: "",
    benefits: [
      {
        id: "b-7",
        kind: "consultation",
        quantity: 3,
        days: 30,
        condition: "",
        description: "3 lượt rà soát thông tin hợp đồng & chi phí",
      },
    ],
    once: false,
    conditions: "",
    displayName: "Tư vấn thuê nhà 1-1",
    badge: "Đề xuất",
    details: "",
    highlights: ["3 lượt tư vấn 1-1", "Rà soát minh bạch chi phí"],
    order: 8,
    status: "active",
  },
  {
    id: "SVC-PKG-0109",
    name: "Hỗ trợ sau thuê",
    reference: "AFTER-30",
    audience: "tenant",
    group: "Hỗ trợ sau thuê",
    description:
      "Đồng hành xử lý thắc mắc phát sinh trong 60 ngày đầu lưu trú.",
    free: false,
    price: 150000,
    duration: 60,
    startsOn: "2026-09-01",
    endsOn: "",
    benefits: [
      {
        id: "b-8",
        kind: "support",
        quantity: 3,
        days: 30,
        condition: "",
        description: "3 lượt hỗ trợ xử lý phản ánh sau khi nhận phòng",
      },
    ],
    once: false,
    conditions: "",
    displayName: "Gói Hỗ trợ sau thuê",
    badge: "",
    details: "",
    highlights: ["3 lượt hỗ trợ trực tiếp", "Hiệu lực 60 ngày"],
    order: 9,
    status: "draft",
  },
  {
    id: "SVC-PKG-0110",
    name: "3 lượt đăng miễn phí",
    reference: "FREE-3",
    audience: "landlord",
    group: "Đăng tin",
    description:
      "Quyền lợi chào mừng mặc định cấp một lần cho mọi tài khoản chủ nhà trên DWELL.",
    free: true,
    price: 0,
    duration: 0,
    startsOn: "2026-09-01",
    endsOn: "",
    benefits: [
      {
        id: "b-9",
        kind: "listing",
        quantity: 3,
        days: 30,
        condition: "Tự động kích hoạt khi tạo tài khoản chủ nhà",
        description: "3 lượt đăng tin miễn phí không giới hạn thời hạn",
      },
    ],
    once: true,
    conditions: "Mỗi tài khoản chỉ nhận 1 lần mặc định.",
    displayName: "Gói Chào mừng Chủ nhà (3 lượt)",
    badge: "Đề xuất",
    details:
      "Gói mặc định giúp chủ nhà trải nghiệm đăng tin minh bạch trên DWELL.",
    highlights: ["3 lượt đăng tin miễn phí", "Không giới hạn thời hạn sử dụng"],
    order: 0,
    status: "active",
  },
  {
    id: "SVC-PKG-0111",
    name: "Tư vấn nâng cao",
    reference: "ADV-PLUS",
    audience: "tenant",
    group: "Tư vấn thuê nhà",
    description:
      "Gói tư vấn chuyên sâu dành cho nhóm người thuê hoặc gia đình.",
    free: false,
    price: 800000,
    duration: 60,
    startsOn: "2026-09-01",
    endsOn: "",
    benefits: [
      {
        id: "b-10",
        kind: "consultation",
        quantity: 5,
        days: 30,
        condition: "",
        description: "5 lượt tư vấn chuyên sâu",
      },
    ],
    once: false,
    conditions: "",
    displayName: "Gói Tư vấn nâng cao",
    badge: "",
    details: "",
    highlights: ["5 lượt tư vấn", "Hiệu lực 60 ngày"],
    order: 10,
    status: "stopped",
  },
  {
    id: "SVC-PKG-0112",
    name: "Quản lý tòa nhà",
    reference: "BUILDING",
    audience: "landlord",
    group: "Quản lý nhiều tin",
    description:
      "Gói 100 lượt đăng dành cho đơn vị vận hành tòa nhà trọ và ký túc xá tư nhân.",
    free: false,
    price: 5000000,
    duration: 365,
    startsOn: "2026-09-01",
    endsOn: "",
    benefits: [
      {
        id: "b-11",
        kind: "listing",
        quantity: 100,
        days: 30,
        condition: "",
        description: "100 lượt đăng tin công khai trong 365 ngày",
      },
    ],
    once: false,
    conditions: "",
    displayName: "Gói Quản lý Tòa nhà (100 lượt)",
    badge: "Tiết kiệm",
    details: "",
    highlights: ["100 lượt đăng tin", "Hiệu lực 365 ngày"],
    order: 11,
    status: "draft",
  },
];

function validatePackageForActive(pkg: SaveServicePackageDto): string[] {
  const allowedKinds =
    pkg.audience === "landlord"
      ? ["listing", "featured"]
      : ["consultation", "support"];
  const allowedGroups =
    pkg.audience === "landlord"
      ? ["Đăng tin", "Tin nổi bật", "Quản lý nhiều tin"]
      : ["Tìm phòng", "Tư vấn thuê nhà", "Hỗ trợ sau thuê"];

  const missing: string[] = [];
  if (!pkg.name.trim() || pkg.name.trim().length > 100) {
    missing.push("đã nhập tên gói");
  }
  if (!["landlord", "tenant"].includes(pkg.audience)) {
    missing.push("đã chọn đối tượng");
  }
  if (!allowedGroups.includes(pkg.group ?? "")) {
    missing.push("đã chọn nhóm dịch vụ");
  }
  if (
    pkg.free ? pkg.price !== 0 : !Number.isFinite(pkg.price) || pkg.price <= 0
  ) {
    missing.push("giá bán hợp lệ");
  }
  if (
    !Number.isInteger(pkg.duration) ||
    pkg.duration < 0 ||
    Boolean(pkg.endsOn && pkg.startsOn && pkg.endsOn < pkg.startsOn)
  ) {
    missing.push("thời hạn và lịch cung cấp hợp lệ");
  }
  if (!Array.isArray(pkg.benefits) || pkg.benefits.length === 0) {
    missing.push("có ít nhất một quyền lợi");
  }
  if (
    !Array.isArray(pkg.benefits) ||
    pkg.benefits.length === 0 ||
    !pkg.benefits.every(
      (b) =>
        allowedKinds.includes(b.kind) &&
        Number.isInteger(b.quantity) &&
        b.quantity > 0 &&
        (!["listing", "featured"].includes(b.kind) ||
          (Number.isInteger(b.days) && b.days > 0)),
    )
  ) {
    missing.push("các quyền lợi có số lượng hợp lệ");
  }
  if (
    !Number.isInteger(pkg.order) ||
    pkg.order < 0 ||
    (pkg.description ?? "").length > 200 ||
    (pkg.highlights ?? []).length > 5
  ) {
    missing.push("không có lỗi cấu hình chưa xử lý");
  }
  return missing;
}

function serializePackage(row: {
  id: string;
  name: string;
  reference: string;
  audience: string;
  group: string;
  description: string;
  free: boolean;
  price: number;
  duration: number;
  startsOn: string;
  endsOn: string;
  benefits: unknown;
  once: boolean;
  conditions: string;
  displayName: string;
  badge: string;
  details: string;
  highlights: unknown;
  order: number;
  status: string;
  updatedAt: Date;
}) {
  const benefits = Array.isArray(row.benefits)
    ? (row.benefits as PackageBenefitDto[]).map((b, i) => ({
        id: typeof b.id === "string" && b.id ? b.id : `b-${i}`,
        kind: b.kind,
        quantity: Number(b.quantity) || 0,
        days: Number(b.days) || 30,
        condition: typeof b.condition === "string" ? b.condition : "",
        description: typeof b.description === "string" ? b.description : "",
      }))
    : [];
  const highlights = Array.isArray(row.highlights)
    ? row.highlights.filter((h): h is string => typeof h === "string")
    : [""];
  return {
    id: row.id,
    name: row.name,
    reference: row.reference,
    audience:
      row.audience === "tenant" ? ("tenant" as const) : ("landlord" as const),
    group: row.group,
    description: row.description,
    free: row.free,
    price: row.price,
    duration: row.duration,
    startsOn: row.startsOn,
    endsOn: row.endsOn,
    benefits,
    once: row.once,
    conditions: row.conditions,
    displayName: row.displayName,
    badge: row.badge,
    details: row.details,
    highlights: highlights.length > 0 ? highlights : [""],
    order: row.order,
    status: (["draft", "active", "stopped"].includes(row.status)
      ? row.status
      : "draft") as "draft" | "active" | "stopped",
    updatedAt: row.updatedAt.toISOString(),
  };
}

@Injectable()
export class ServicesService {
  private tablesEnsured = false;
  private initPromise: Promise<void> | null = null;

  constructor(private readonly prisma: PrismaService) {}

  async ensureTablesAndSeed(): Promise<void> {
    if (this.tablesEnsured) return;
    if (this.initPromise) {
      await this.initPromise;
      return;
    }
    this.initPromise = this.doEnsureTablesAndSeed().finally(() => {
      this.initPromise = null;
    });
    await this.initPromise;
  }

  private async doEnsureTablesAndSeed(): Promise<void> {
    if (!this.tablesEnsured) {
      await this.prisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS "dwell"."service_packages" (
          "id" VARCHAR(40) NOT NULL,
          "name" VARCHAR(100) NOT NULL,
          "reference" VARCHAR(40) NOT NULL DEFAULT '',
          "audience" VARCHAR(20) NOT NULL DEFAULT 'landlord',
          "group" VARCHAR(60) NOT NULL DEFAULT '',
          "description" VARCHAR(200) NOT NULL DEFAULT '',
          "free" BOOLEAN NOT NULL DEFAULT false,
          "price" INTEGER NOT NULL DEFAULT 0,
          "duration" INTEGER NOT NULL DEFAULT 30,
          "starts_on" VARCHAR(20) NOT NULL DEFAULT '',
          "ends_on" VARCHAR(20) NOT NULL DEFAULT '',
          "benefits" JSONB NOT NULL DEFAULT '[]',
          "once" BOOLEAN NOT NULL DEFAULT false,
          "conditions" VARCHAR(1000) NOT NULL DEFAULT '',
          "display_name" VARCHAR(100) NOT NULL DEFAULT '',
          "badge" VARCHAR(40) NOT NULL DEFAULT '',
          "details" VARCHAR(2000) NOT NULL DEFAULT '',
          "highlights" JSONB NOT NULL DEFAULT '[]',
          "display_order" INTEGER NOT NULL DEFAULT 0,
          "status" VARCHAR(20) NOT NULL DEFAULT 'draft',
          "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          CONSTRAINT "service_packages_pkey" PRIMARY KEY ("id")
        );
      `);
      await this.prisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS "dwell"."service_package_events" (
          "id" UUID NOT NULL DEFAULT gen_random_uuid(),
          "package_id" VARCHAR(40) NOT NULL,
          "actor_id" VARCHAR(40),
          "author" VARCHAR(100) NOT NULL,
          "kind" VARCHAR(20) NOT NULL DEFAULT 'status',
          "body" VARCHAR(500) NOT NULL,
          "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          CONSTRAINT "service_package_events_pkey" PRIMARY KEY ("id")
        );
      `);
      await this.prisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS "dwell"."service_subscriptions" (
          "id" VARCHAR(40) NOT NULL,
          "user_id" VARCHAR(40) NOT NULL,
          "package_id" VARCHAR(40) NOT NULL,
          "package_name" VARCHAR(100) NOT NULL,
          "price" INTEGER NOT NULL DEFAULT 0,
          "starts_at" TIMESTAMPTZ(3),
          "ends_at" TIMESTAMPTZ(3),
          "status" VARCHAR(20) NOT NULL DEFAULT 'active',
          "benefits" JSONB NOT NULL DEFAULT '[]',
          "remaining" INTEGER NOT NULL DEFAULT 0,
          "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          CONSTRAINT "service_subscriptions_pkey" PRIMARY KEY ("id")
        );
      `);
    }

    const existingCount = await this.prisma.servicePackage.count();
    if (existingCount === 0) {
      for (const pkg of DEFAULT_PACKAGES) {
        await this.prisma.servicePackage.upsert({
          where: { id: pkg.id! },
          update: {},
          create: {
            id: pkg.id!,
            name: pkg.name,
            reference: pkg.reference ?? "",
            audience: pkg.audience,
            group: pkg.group ?? "",
            description: pkg.description ?? "",
            free: pkg.free,
            price: pkg.price,
            duration: pkg.duration,
            startsOn: pkg.startsOn ?? "",
            endsOn: pkg.endsOn ?? "",
            benefits: pkg.benefits as unknown as object,
            once: pkg.once,
            conditions: pkg.conditions ?? "",
            displayName: pkg.displayName ?? "",
            badge: pkg.badge ?? "",
            details: pkg.details ?? "",
            highlights: (pkg.highlights ?? [""]) as unknown as object,
            order: pkg.order,
            status: pkg.status,
          },
        });
      }
    }
    this.tablesEnsured = true;
  }

  async list() {
    await this.ensureTablesAndSeed();

    const [pkgRows, subRows, eventRows, grantRows, userRows] =
      await Promise.all([
        this.prisma.servicePackage.findMany({
          orderBy: [{ order: "asc" }, { updatedAt: "desc" }],
        }),
        this.prisma.serviceSubscription.findMany({
          orderBy: [{ createdAt: "desc" }],
          include: {
            user: {
              select: { id: true, fullName: true, email: true, phone: true },
            },
          },
        }),
        this.prisma.servicePackageEvent.findMany({
          orderBy: [{ createdAt: "desc" }],
          take: 200,
        }),
        this.prisma.listingGrant.findMany({
          include: {
            user: {
              select: {
                id: true,
                fullName: true,
                email: true,
                phone: true,
                createdAt: true,
              },
            },
          },
        }),
        this.prisma.user.findMany({
          where: { disabledAt: null },
          orderBy: { createdAt: "desc" },
          take: 100,
          select: {
            id: true,
            fullName: true,
            email: true,
            phone: true,
            roles: { select: { roleCode: true } },
          },
        }),
      ]);

    const serializedSubs = subRows.map((s) => ({
      id: s.id,
      userId: s.userId,
      userName: s.user.fullName,
      userEmail: s.user.email,
      userPhone: s.user.phone,
      packageId: s.packageId,
      packageName: s.packageName,
      price: s.price,
      createdAt: s.createdAt.toISOString(),
      startsAt: s.startsAt ? s.startsAt.toISOString() : null,
      endsAt: s.endsAt ? s.endsAt.toISOString() : null,
      status: (["active", "pending", "expired"].includes(s.status)
        ? s.status
        : "active") as "active" | "pending" | "expired",
      benefits:
        Array.isArray(s.benefits) && s.benefits.length > 0
          ? (s.benefits as unknown as PackageBenefitDto[])
          : [
              {
                id: "b-default",
                kind: "listing" as const,
                quantity: s.remaining,
                days: 30,
                condition: "",
                description: "",
              },
            ],
      remaining: s.remaining,
    }));

    // Also include real ListingGrant records from dwell.listing_grants so Admin sees every real landlord's quota
    for (const g of grantRows) {
      const syntheticId = `SUB-GRANT-${g.userId.slice(0, 8).toUpperCase()}`;
      if (!serializedSubs.some((s) => s.id === syntheticId)) {
        const remaining = Math.max(0, g.quantity - g.consumed);
        serializedSubs.push({
          id: syntheticId,
          userId: g.userId,
          userName: g.user.fullName,
          userEmail: g.user.email,
          userPhone: g.user.phone,
          packageId: "SVC-PKG-0110",
          packageName:
            g.quantity > 3
              ? `Hạn mức đăng tin (${g.quantity} lượt)`
              : "3 lượt đăng miễn phí",
          price: 0,
          createdAt: g.user.createdAt.toISOString(),
          startsAt: g.user.createdAt.toISOString(),
          endsAt: null,
          status: remaining > 0 ? "active" : "expired",
          benefits: [
            {
              id: "b-grant",
              kind: "listing",
              quantity: g.quantity,
              days: 30,
              condition: g.campaign,
              description: `Đã dùng ${g.consumed}/${g.quantity} lượt`,
            },
          ],
          remaining,
        });
      }
    }

    return {
      packages: pkgRows.map(serializePackage),
      subscriptions: serializedSubs,
      events: eventRows.map((e) => ({
        id: e.id,
        recordId: e.packageId,
        at: e.createdAt.toISOString(),
        author: e.author,
        kind: (["note", "reply", "status"].includes(e.kind)
          ? e.kind
          : "status") as "note" | "reply" | "status",
        body: e.body,
      })),
      users: userRows.map((u) => ({
        id: u.id,
        fullName: u.fullName,
        email: u.email,
        phone: u.phone,
        roles: u.roles.map((r) => r.roleCode),
      })),
      snapshot: new Date().toISOString(),
    };
  }

  async savePackage(principal: AuthPrincipal, dto: SaveServicePackageDto) {
    await this.ensureTablesAndSeed();

    const trimmedName = dto.name.trim();
    if (!trimmedName) {
      throw new BadRequestException("Nhập tên gói trước khi lưu.");
    }

    const normalized: SaveServicePackageDto = {
      ...dto,
      name: trimmedName,
      reference: (dto.reference ?? "").trim(),
      group: (dto.group ?? "").trim(),
      description: (dto.description ?? "").trim(),
      price: dto.free ? 0 : Math.max(0, Math.trunc(dto.price)),
      duration: Math.max(0, Math.trunc(dto.duration)),
      startsOn: (dto.startsOn ?? "").trim(),
      endsOn: (dto.endsOn ?? "").trim(),
      conditions: (dto.conditions ?? "").trim(),
      displayName: (dto.displayName ?? "").trim(),
      badge: (dto.badge ?? "").trim(),
      details: (dto.details ?? "").trim(),
      highlights: (dto.highlights ?? [""]).map((h) => h.trim()).slice(0, 5),
      order: Math.max(0, Math.trunc(dto.order)),
    };

    if (normalized.status === "active") {
      const missing = validatePackageForActive(normalized);
      if (missing.length > 0) {
        throw new BadRequestException(`Cần bổ sung: ${missing.join("; ")}.`);
      }
    }

    const existing = normalized.id
      ? await this.prisma.servicePackage.findUnique({
          where: { id: normalized.id },
        })
      : null;

    if (existing) {
      const activeSubCount = await this.prisma.serviceSubscription.count({
        where: { packageId: existing.id },
      });
      if (activeSubCount > 0 || existing.id === "SVC-PKG-0110") {
        // Check if user is trying to mutate price or benefits of a locked package
        const samePrice =
          existing.price === normalized.price &&
          existing.free === normalized.free;
        if (!samePrice) {
          throw new ConflictException(
            "Gói đã có người đăng ký. Giá và quyền lợi được giữ nguyên; vui lòng dùng tính năng Nhân bản để tạo gói mới.",
          );
        }
      }
    }

    const id =
      existing?.id ||
      (normalized.id && normalized.id.startsWith("SVC-PKG-")
        ? normalized.id
        : `SVC-PKG-${randomUUID().slice(0, 8).toUpperCase()}`);

    const saved = await this.prisma.$transaction(async (tx) => {
      const pkg = await tx.servicePackage.upsert({
        where: { id },
        update: {
          name: normalized.name,
          reference: normalized.reference ?? "",
          audience: normalized.audience,
          group: normalized.group ?? "",
          description: normalized.description ?? "",
          free: normalized.free,
          price: normalized.price,
          duration: normalized.duration,
          startsOn: normalized.startsOn ?? "",
          endsOn: normalized.endsOn ?? "",
          benefits: normalized.benefits as unknown as object,
          once: normalized.once,
          conditions: normalized.conditions ?? "",
          displayName: normalized.displayName ?? "",
          badge: normalized.badge ?? "",
          details: normalized.details ?? "",
          highlights: (normalized.highlights ?? [""]) as unknown as object,
          order: normalized.order,
          status: normalized.status,
        },
        create: {
          id,
          name: normalized.name,
          reference: normalized.reference ?? "",
          audience: normalized.audience,
          group: normalized.group ?? "",
          description: normalized.description ?? "",
          free: normalized.free,
          price: normalized.price,
          duration: normalized.duration,
          startsOn: normalized.startsOn ?? "",
          endsOn: normalized.endsOn ?? "",
          benefits: normalized.benefits as unknown as object,
          once: normalized.once,
          conditions: normalized.conditions ?? "",
          displayName: normalized.displayName ?? "",
          badge: normalized.badge ?? "",
          details: normalized.details ?? "",
          highlights: (normalized.highlights ?? [""]) as unknown as object,
          order: normalized.order,
          status: normalized.status,
        },
      });

      const event = await tx.servicePackageEvent.create({
        data: {
          packageId: id,
          actorId: principal.user.id,
          author: principal.user.fullName,
          kind: "status",
          body: existing
            ? `Cập nhật cấu hình gói dịch vụ (${normalized.status === "active" ? "Đang cung cấp" : normalized.status === "stopped" ? "Ngừng cung cấp" : "Bản nháp"})`
            : `Tạo gói dịch vụ mới (${normalized.status === "active" ? "Đang cung cấp" : "Bản nháp"})`,
        },
      });

      return { pkg, event };
    });

    return {
      pkg: serializePackage(saved.pkg),
      event: {
        id: saved.event.id,
        recordId: saved.event.packageId,
        at: saved.event.createdAt.toISOString(),
        author: saved.event.author,
        kind: "status" as const,
        body: saved.event.body,
      },
    };
  }

  async updateStatus(
    principal: AuthPrincipal,
    id: string,
    dto: UpdateServicePackageStatusDto,
  ) {
    await this.ensureTablesAndSeed();

    const existing = await this.prisma.servicePackage.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new NotFoundException("Không tìm thấy gói dịch vụ.");
    }

    const serialized = serializePackage(existing);
    if (dto.status === "active") {
      const missing = validatePackageForActive(serialized);
      if (missing.length > 0) {
        throw new BadRequestException(
          `Mở chi tiết gói để bổ sung cấu hình trước khi công bố (${missing.join(", ")}).`,
        );
      }
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const pkg = await tx.servicePackage.update({
        where: { id },
        data: { status: dto.status },
      });
      const stateLabel =
        dto.status === "active"
          ? "Đang cung cấp"
          : dto.status === "stopped"
            ? "Ngừng cung cấp"
            : "Bản nháp";
      const event = await tx.servicePackageEvent.create({
        data: {
          packageId: id,
          actorId: principal.user.id,
          author: principal.user.fullName,
          kind: "status",
          body: `Đổi trạng thái gói sang: ${stateLabel}`,
        },
      });
      return { pkg, event };
    });

    return {
      pkg: serializePackage(updated.pkg),
      event: {
        id: updated.event.id,
        recordId: updated.event.packageId,
        at: updated.event.createdAt.toISOString(),
        author: updated.event.author,
        kind: "status" as const,
        body: updated.event.body,
      },
    };
  }

  async grantSubscription(
    principal: AuthPrincipal,
    dto: GrantServiceSubscriptionDto,
  ) {
    await this.ensureTablesAndSeed();

    const [pkgRow, userRow] = await Promise.all([
      this.prisma.servicePackage.findUnique({ where: { id: dto.packageId } }),
      this.prisma.user.findUnique({
        where: { id: dto.userId },
        select: { id: true, fullName: true, email: true, phone: true },
      }),
    ]);

    if (!pkgRow) {
      throw new NotFoundException("Không tìm thấy gói dịch vụ.");
    }
    if (!userRow) {
      throw new NotFoundException("Không tìm thấy người dùng.");
    }
    if (pkgRow.status !== "active") {
      throw new BadRequestException(
        "Chỉ có thể cấp gói đang ở trạng thái Đang cung cấp.",
      );
    }

    const pkg = serializePackage(pkgRow);
    if (pkg.once) {
      const existingOnce = await this.prisma.serviceSubscription.count({
        where: { userId: userRow.id, packageId: pkg.id },
      });
      if (existingOnce > 0) {
        throw new ConflictException(
          "Tài khoản này đã được cấp gói giới hạn 1 lần trước đó.",
        );
      }
    }

    const totalBenefitQty = pkg.benefits.reduce(
      (sum, b) => sum + (Number(b.quantity) || 0),
      0,
    );
    const listingCreditsToAdd = pkg.benefits
      .filter((b) => b.kind === "listing")
      .reduce((sum, b) => sum + (Number(b.quantity) || 0), 0);

    const now = new Date();
    const endsAt =
      pkg.duration > 0
        ? new Date(now.getTime() + pkg.duration * 86400000)
        : null;
    const subId = `SUB-${randomUUID().slice(0, 8).toUpperCase()}`;

    const result = await this.prisma.$transaction(async (tx) => {
      const sub = await tx.serviceSubscription.create({
        data: {
          id: subId,
          userId: userRow.id,
          packageId: pkg.id,
          packageName: pkg.name,
          price: pkg.price,
          startsAt: now,
          endsAt,
          status: "active",
          benefits: pkg.benefits as unknown as object,
          remaining: totalBenefitQty,
        },
      });

      if (listingCreditsToAdd > 0) {
        await tx.listingGrant.upsert({
          where: { userId: userRow.id },
          update: {
            quantity: { increment: listingCreditsToAdd },
          },
          create: {
            userId: userRow.id,
            quantity: 3 + listingCreditsToAdd,
            consumed: 0,
            campaign: `service-pkg-${pkg.id.toLowerCase()}`,
          },
        });
      }

      const event = await tx.servicePackageEvent.create({
        data: {
          packageId: pkg.id,
          actorId: principal.user.id,
          author: principal.user.fullName,
          kind: "note",
          body: `Cấp gói "${pkg.name}" cho ${userRow.fullName} (${userRow.email})${dto.note?.trim() ? ` · Ghi chú: ${dto.note.trim()}` : ""}`,
        },
      });

      return { sub, event };
    });

    return {
      subscription: {
        id: result.sub.id,
        userId: userRow.id,
        userName: userRow.fullName,
        userEmail: userRow.email,
        userPhone: userRow.phone,
        packageId: pkg.id,
        packageName: pkg.name,
        price: pkg.price,
        createdAt: result.sub.createdAt.toISOString(),
        startsAt: result.sub.startsAt
          ? result.sub.startsAt.toISOString()
          : null,
        endsAt: result.sub.endsAt ? result.sub.endsAt.toISOString() : null,
        status: "active" as const,
        benefits: pkg.benefits,
        remaining: totalBenefitQty,
      },
      event: {
        id: result.event.id,
        recordId: result.event.packageId,
        at: result.event.createdAt.toISOString(),
        author: result.event.author,
        kind: "note" as const,
        body: result.event.body,
      },
    };
  }
}
