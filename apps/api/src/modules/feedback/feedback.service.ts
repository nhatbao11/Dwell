import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { PrismaService } from "../../database/prisma.service.js";
import type { AuthPrincipal } from "../auth/auth.interface.js";
import type {
  AdminUpdateFeedbackDto,
  CreateFeedbackDto,
  FeedbackReferenceDto,
  UpdateUserFeedbackDto,
} from "./feedback.dto.js";

const STATE_LABELS: Record<string, string> = {
  new: "Đã tiếp nhận",
  in_progress: "Đang xử lý",
  waiting_for_user: "Cần bổ sung thông tin",
  resolved: "Đã giải quyết",
  closed: "Đã đóng",
};

const PLATFORM_FEATURE_REFERENCES: FeedbackReferenceDto[] = [
  {
    type: "FEATURE",
    id: "FEAT-SEARCH",
    name: "Tìm kiếm & bộ lọc phòng trọ",
    extra: "Tính năng tìm nhà",
  },
  {
    type: "FEATURE",
    id: "FEAT-LISTING",
    name: "Đăng tin & quản lý phòng cho thuê",
    extra: "Tính năng chủ nhà",
  },
  {
    type: "FEATURE",
    id: "FEAT-CHAT",
    name: "Nhắn tin & đặt lịch xem phòng",
    extra: "Tính năng trao đổi",
  },
  {
    type: "FEATURE",
    id: "FEAT-ACCOUNT",
    name: "Hồ sơ & bảo mật tài khoản",
    extra: "Tính năng tài khoản",
  },
];

function extractTitle(draft: unknown): string {
  if (draft && typeof draft === "object" && "title" in draft) {
    const title = (draft as { title?: unknown }).title;
    if (typeof title === "string" && title.trim()) return title.trim();
  }
  return "Tin đăng phòng trọ";
}

function serializeRecord(row: {
  id: string;
  userId: string;
  role: string;
  category: string;
  subject: string;
  description: string;
  expected: string;
  status: string;
  priority: string;
  assignee: string;
  refs: unknown;
  attachments: unknown;
  satisfaction: number | null;
  satisfactionComment: string | null;
  satisfactionAt: Date | null;
  resolvedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  user?: { fullName: string };
}) {
  const refs = Array.isArray(row.refs)
    ? (row.refs as FeedbackReferenceDto[])
    : [];
  return {
    id: row.id,
    userId: row.userId,
    senderName: row.user?.fullName,
    role: row.role === "landlord" ? ("landlord" as const) : ("tenant" as const),
    category: row.category,
    subject: row.subject,
    description: row.description,
    expected: row.expected,
    status: row.status,
    priority: row.priority,
    assignee: row.assignee,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    resolvedAt: row.resolvedAt ? row.resolvedAt.toISOString() : null,
    satisfaction: row.satisfaction,
    satisfactionComment: row.satisfactionComment ?? undefined,
    satisfactionAt: row.satisfactionAt
      ? row.satisfactionAt.toISOString()
      : undefined,
    referenceId: refs[0]?.id ?? null,
    refs,
    attachments: Array.isArray(row.attachments) ? row.attachments : [],
  };
}

function serializeEvent(row: {
  id: string;
  recordId: string;
  userId: string | null;
  author: string;
  kind: string;
  title: string | null;
  body: string;
  createdAt: Date;
}) {
  return {
    id: row.id,
    recordId: row.recordId,
    at: row.createdAt.toISOString(),
    author: row.author,
    kind: row.kind as "note" | "reply" | "status",
    body: row.body,
    userId: row.userId ?? undefined,
    title: row.title ?? undefined,
  };
}

@Injectable()
export class FeedbackService {
  constructor(private readonly prisma: PrismaService) {}

  async list(principal: AuthPrincipal) {
    const isAdmin = principal.user.roles.includes("ADMIN");
    const userId = principal.user.id;

    const [rows, ownedListings, savedListings, conversations, appointments] =
      await Promise.all([
        this.prisma.feedback.findMany({
          where: isAdmin ? undefined : { userId },
          orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
          take: isAdmin ? 200 : 100,
          include: {
            user: { select: { fullName: true } },
            events: { orderBy: [{ createdAt: "asc" }, { id: "asc" }] },
          },
        }),
        this.prisma.listing.findMany({
          where: { ownerId: userId, archivedAt: null },
          orderBy: { updatedAt: "desc" },
          take: 20,
          select: { id: true, draft: true },
        }),
        this.prisma.savedListing.findMany({
          where: { tenantId: userId },
          orderBy: { savedAt: "desc" },
          take: 20,
          include: { listing: { select: { id: true, draft: true } } },
        }),
        this.prisma.conversation.findMany({
          where: { OR: [{ tenantId: userId }, { landlordId: userId }] },
          orderBy: { updatedAt: "desc" },
          take: 20,
          include: {
            listing: { select: { id: true, draft: true } },
            tenant: { select: { fullName: true } },
            landlord: { select: { fullName: true } },
          },
        }),
        this.prisma.roomViewingAppointment.findMany({
          where: { OR: [{ tenantId: userId }, { landlordId: userId }] },
          orderBy: { scheduledAt: "desc" },
          take: 20,
          include: { listing: { select: { id: true, draft: true } } },
        }),
      ]);

    const listingRefs = new Map<string, FeedbackReferenceDto>();
    for (const item of ownedListings) {
      listingRefs.set(item.id, {
        type: "LISTING",
        id: item.id,
        name: extractTitle(item.draft),
        extra: "Tin đăng của bạn",
        href: `/rooms/${item.id}`,
      });
    }
    for (const saved of savedListings) {
      if (!listingRefs.has(saved.listing.id)) {
        listingRefs.set(saved.listing.id, {
          type: "LISTING",
          id: saved.listing.id,
          name: extractTitle(saved.listing.draft),
          extra: "Tin đã lưu",
          href: `/rooms/${saved.listing.id}`,
        });
      }
    }

    const conversationRefs: FeedbackReferenceDto[] = conversations.map(
      (conv) => {
        const counterpart =
          conv.tenantId === userId
            ? conv.landlord.fullName
            : conv.tenant.fullName;
        return {
          type: "CONVERSATION",
          id: conv.id,
          name: `Trao đổi với ${counterpart}`,
          extra: extractTitle(conv.listing.draft),
        };
      },
    );

    const appointmentRefs: FeedbackReferenceDto[] = appointments.map((apt) => ({
      type: "APPOINTMENT",
      id: apt.id,
      name: `Lịch xem phòng · ${extractTitle(apt.listing.draft)}`,
      extra: new Intl.DateTimeFormat("vi-VN", {
        timeZone: "Asia/Ho_Chi_Minh",
        dateStyle: "short",
        timeStyle: "short",
      }).format(apt.scheduledAt),
    }));

    return {
      records: rows.map(serializeRecord),
      events: rows.flatMap((row) => row.events.map(serializeEvent)),
      references: [
        ...listingRefs.values(),
        ...conversationRefs,
        ...appointmentRefs,
        ...PLATFORM_FEATURE_REFERENCES,
      ],
      snapshot: new Date().toISOString(),
    };
  }

  async create(principal: AuthPrincipal, dto: CreateFeedbackDto) {
    if (!dto.consent) {
      throw new BadRequestException(
        "Vui lòng xác nhận trước khi gửi phản hồi.",
      );
    }
    const subject = dto.subject.trim();
    const description = dto.description.trim();
    const expected = (dto.expected ?? "").trim();
    if (subject.length < 10 || subject.length > 150) {
      throw new BadRequestException("Tiêu đề cần từ 10 đến 150 ký tự.");
    }
    if (description.length < 20 || description.length > 5000) {
      throw new BadRequestException("Mô tả cần từ 20 đến 5.000 ký tự.");
    }

    const hasLandlord = principal.user.roles.includes("LANDLORD");
    const hasTenant = principal.user.roles.includes("TENANT");
    const role: "tenant" | "landlord" =
      dto.role === "landlord" && hasLandlord
        ? "landlord"
        : dto.role === "tenant" && hasTenant
          ? "tenant"
          : hasLandlord && !hasTenant
            ? "landlord"
            : "tenant";

    const datePart = new Date().toISOString().slice(0, 10).replaceAll("-", "");
    const id = `FB-${datePart}-${randomUUID().slice(0, 8).toUpperCase()}`;

    const created = await this.prisma.$transaction(async (tx) => {
      const record = await tx.feedback.create({
        data: {
          id,
          userId: principal.user.id,
          role,
          category: dto.category,
          subject,
          description,
          expected,
          status: "new",
          priority: "normal",
          assignee: "",
          refs: (dto.refs ?? []) as unknown as object,
          attachments: [],
        },
        include: {
          user: { select: { fullName: true } },
        },
      });
      const event = await tx.feedbackEvent.create({
        data: {
          recordId: id,
          userId: principal.user.id,
          author: principal.user.fullName,
          kind: "status",
          title: "Bạn gửi phản hồi",
          body: "Bạn gửi phản hồi",
        },
      });
      return { record, events: [event] };
    });

    return {
      record: serializeRecord(created.record),
      events: created.events.map(serializeEvent),
    };
  }

  async userUpdate(
    principal: AuthPrincipal,
    id: string,
    dto: UpdateUserFeedbackDto,
  ) {
    const body = (dto.body ?? "").trim();

    const updated = await this.prisma.$transaction(async (tx) => {
      const locked = await tx.$queryRaw<
        Array<{ id: string; user_id: string; status: string }>
      >`SELECT id, user_id, status FROM dwell.feedbacks WHERE id = ${id} FOR UPDATE`;
      const row = locked[0];
      if (!row) {
        throw new NotFoundException("Không tìm thấy phản hồi.");
      }
      if (row.user_id !== principal.user.id) {
        throw new ForbiddenException(
          "Không tìm thấy phản hồi thuộc tài khoản hiện tại.",
        );
      }
      if (dto.kind === "supplement" && row.status !== "waiting_for_user") {
        throw new BadRequestException(
          "Phản hồi hiện không chờ bổ sung thông tin.",
        );
      }
      if (
        (dto.kind === "reopen" || dto.kind === "rate") &&
        row.status !== "resolved"
      ) {
        throw new BadRequestException(
          "Thao tác chỉ áp dụng với phản hồi đã giải quyết.",
        );
      }
      if (
        dto.kind === "supplement" &&
        (body.length < 20 || body.length > 2000)
      ) {
        throw new BadRequestException(
          "Thông tin bổ sung cần từ 20 đến 2.000 ký tự.",
        );
      }
      if (dto.kind === "reopen" && (body.length < 10 || body.length > 1000)) {
        throw new BadRequestException(
          "Lý do mở lại cần từ 10 đến 1.000 ký tự.",
        );
      }
      if (
        dto.kind === "rate" &&
        (![1, 3, 5].includes(dto.rating ?? 0) || body.length > 500)
      ) {
        throw new BadRequestException(
          "Chọn mức hài lòng; góp ý tối đa 500 ký tự.",
        );
      }

      const now = new Date();
      const record = await tx.feedback.update({
        where: { id },
        data: {
          updatedAt: now,
          ...(dto.kind === "reopen"
            ? { status: "in_progress", resolvedAt: null }
            : dto.kind === "rate"
              ? {
                  satisfaction: dto.rating!,
                  satisfactionComment: body,
                  satisfactionAt: now,
                }
              : {}),
        },
        include: { user: { select: { fullName: true } } },
      });

      const title =
        dto.kind === "supplement"
          ? "Bạn bổ sung thông tin"
          : dto.kind === "reopen"
            ? "Bạn yêu cầu mở lại phản hồi"
            : "Bạn đánh giá kết quả hỗ trợ";

      const createdEvents = [];
      if (dto.kind !== "rate") {
        const replyEvent = await tx.feedbackEvent.create({
          data: {
            recordId: id,
            userId: principal.user.id,
            author: principal.user.fullName,
            kind: "reply",
            body,
          },
        });
        createdEvents.push(replyEvent);
      }
      const statusEvent = await tx.feedbackEvent.create({
        data: {
          recordId: id,
          userId: principal.user.id,
          author: principal.user.fullName,
          kind: "status",
          title,
          body: title,
        },
      });
      createdEvents.push(statusEvent);

      return { record, events: createdEvents };
    });

    return {
      record: serializeRecord(updated.record),
      events: updated.events.map(serializeEvent),
    };
  }

  async adminUpdate(
    _principal: AuthPrincipal,
    id: string,
    dto: AdminUpdateFeedbackDto,
  ) {
    const body = dto.body.trim();
    if (body.length < 10) {
      throw new BadRequestException(
        "Nội dung phản hồi quản trị tối thiểu 10 ký tự.",
      );
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const locked = await tx.$queryRaw<
        Array<{ id: string; status: string; resolved_at: Date | null }>
      >`SELECT id, status, resolved_at FROM dwell.feedbacks WHERE id = ${id} FOR UPDATE`;
      const row = locked[0];
      if (!row) {
        throw new NotFoundException("Không tìm thấy phản hồi.");
      }
      if (
        row.status === "closed" ||
        (dto.status === "closed" && row.status !== "resolved")
      ) {
        throw new BadRequestException(
          "Không thể chuyển trạng thái phản hồi này.",
        );
      }

      const now = new Date();
      const changed = dto.status !== row.status;
      const record = await tx.feedback.update({
        where: { id },
        data: {
          status: dto.status,
          priority: dto.priority,
          assignee: (dto.assignee ?? "").trim(),
          updatedAt: now,
          resolvedAt:
            dto.status === "resolved"
              ? (row.resolved_at ?? now)
              : dto.status === "closed"
                ? row.resolved_at
                : null,
        },
        include: { user: { select: { fullName: true } } },
      });

      const createdEvents = [];
      const mainEvent = await tx.feedbackEvent.create({
        data: {
          recordId: id,
          author: "DWELL",
          kind: dto.kind,
          body,
        },
      });
      createdEvents.push(mainEvent);

      if (changed) {
        const label = STATE_LABELS[dto.status] ?? dto.status;
        const statusEvent = await tx.feedbackEvent.create({
          data: {
            recordId: id,
            author: "DWELL",
            kind: "status",
            title: label,
            body: label,
          },
        });
        createdEvents.push(statusEvent);
      }

      return { record, events: createdEvents };
    });

    return {
      record: serializeRecord(updated.record),
      events: updated.events.map(serializeEvent),
    };
  }
}
