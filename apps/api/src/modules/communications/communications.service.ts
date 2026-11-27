import { rentalPriceAmount } from "@dwell/types";
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { PrismaService } from "../../database/prisma.service.js";
import type {
  AdminAppointmentCareDto,
  AppointmentActionDto,
  CreateAppointmentDto,
  CreateConversationDto,
  CursorPageDto,
  SendMessageDto,
} from "./communications.dto.js";
import { CommunicationsGateway } from "./communications.gateway.js";
import { StorageService } from "../listings/storage.service.js";
import type { ListingDraftDto, MediaRefDto } from "../listings/listings.dto.js";
import { Prisma } from "../../generated/prisma/client.js";

@Injectable()
export class CommunicationsService {
  constructor(
    private readonly db: PrismaService,
    private readonly realtime: CommunicationsGateway,
    private readonly storage: StorageService,
  ) {}

  private async contactable(
    listingId: string,
    tx: Prisma.TransactionClient = this.db,
  ) {
    const listing = await tx.listing.findFirst({
      where: {
        id: listingId,
        archivedAt: null,
        owner: { disabledAt: null },
        room: { is: { status: "AVAILABLE" } },
        publications: {
          some: { status: "ACTIVE", expiresAt: { gt: new Date() } },
        },
      },
      select: { id: true, roomId: true, ownerId: true },
    });
    if (!listing?.roomId)
      throw new NotFoundException({
        code: "LISTING_NOT_CONTACTABLE",
        message: "Tin không còn nhận liên hệ hoặc phòng đã được thuê.",
      });
    return { ...listing, roomId: listing.roomId };
  }

  private activeConversation(status: string) {
    if (status !== "ACTIVE")
      throw new ConflictException({
        code: "CONVERSATION_NOT_ACTIVE",
        message: "Hội thoại đã đóng.",
      });
  }

  private checkMessageRetry(
    message: { conversationId: string; content: string },
    conversationId: string,
    content: string,
  ) {
    if (
      message.conversationId !== conversationId ||
      message.content !== content
    )
      throw new ConflictException({
        code: "MESSAGE_ID_CONFLICT",
        message: "Mã gửi tin đã được sử dụng cho nội dung hoặc hội thoại khác.",
      });
  }

  private async saveMessage(
    tx: Prisma.TransactionClient,
    senderId: string,
    conversationId: string,
    content: string,
    clientMessageId: string = crypto.randomUUID(),
  ) {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`${senderId}:${clientMessageId}`}, 0))`;
    const previous = await tx.conversationMessage.findUnique({
      where: { senderId_clientMessageId: { senderId, clientMessageId } },
    });
    if (previous) {
      this.checkMessageRetry(previous, conversationId, content);
      return { message: previous, created: false };
    }
    const message = await tx.conversationMessage.create({
      data: { conversationId, senderId, clientMessageId, content },
    });
    await tx.conversation.updateMany({
      where: {
        id: conversationId,
        OR: [
          { lastMessageAt: null },
          { lastMessageAt: { lt: message.createdAt } },
        ],
      },
      data: { lastMessageAt: message.createdAt },
    });
    return { message, created: true };
  }

  private async participant(conversationId: string, userId: string) {
    const conversation = await this.db.conversation.findUnique({
      where: { id: conversationId },
    });
    if (!conversation)
      throw new NotFoundException({
        code: "CONVERSATION_NOT_FOUND",
        message: "Không tìm thấy hội thoại.",
      });
    if (conversation.tenantId !== userId && conversation.landlordId !== userId)
      throw new ForbiddenException({
        code: "CONVERSATION_FORBIDDEN",
        message: "Bạn không thuộc hội thoại này.",
      });
    return conversation;
  }

  async create(userId: string, input: CreateConversationDto) {
    const listing = await this.contactable(input.listingId);
    const roomId = listing.roomId;
    if (listing.ownerId === userId)
      throw new BadRequestException({
        code: "SELF_CONVERSATION",
        message: "Không thể tự liên hệ tin của bạn.",
      });

    const result = await this.db.$transaction(async (tx) => {
      const opened = await tx.conversation.upsert({
        where: {
          listingId_tenantId: { listingId: listing.id, tenantId: userId },
        },
        create: {
          listingId: listing.id,
          roomId,
          tenantId: userId,
          landlordId: listing.ownerId,
        },
        update: {},
      });
      // An empty upsert update can only read an existing row. Lock it explicitly
      // before saveMessage's advisory lock, matching send() even when reopening.
      await tx.$queryRaw`SELECT id FROM dwell.conversations WHERE id=${opened.id}::uuid FOR UPDATE`;
      const conversation = await tx.conversation.findUniqueOrThrow({
        where: { id: opened.id },
      });
      this.activeConversation(conversation.status);
      let message = null;
      let created = false;
      const content = input.initialMessage?.trim();
      if (content) {
        const saved = await this.saveMessage(
          tx,
          userId,
          conversation.id,
          content,
          input.clientMessageId,
        );
        message = saved.message;
        created = saved.created;
      }
      return { conversation, message, created };
    });
    if (result.message && result.created)
      await this.realtime.emitToParticipants(
        result.conversation.tenantId,
        result.conversation.landlordId,
        "message.created",
        result.message,
      );
    return { conversation: result.conversation, message: result.message };
  }

  async list(userId: string, page: CursorPageDto) {
    const rows = await this.db.conversation.findMany({
      where: { OR: [{ tenantId: userId }, { landlordId: userId }] },
      orderBy: [{ lastMessageAt: "desc" }, { id: "desc" }],
      take: page.limit + 1,
      ...(page.cursor ? { cursor: { id: page.cursor }, skip: 1 } : {}),
      include: {
        tenant: { select: { id: true, fullName: true } },
        landlord: { select: { id: true, fullName: true } },
        listing: {
          select: {
            id: true,
            draft: true,
            media: true,
            cover: true,
            archivedAt: true,
            owner: { select: { disabledAt: true } },
            room: {
              select: {
                status: true,
                areaSqm: true,
                basePriceMonthly: true,
                property: {
                  select: { ward: true, district: true, province: true },
                },
              },
            },
            publications: {
              orderBy: { startsAt: "desc" },
              take: 1,
              include: {
                revision: {
                  select: { draft: true, media: true, cover: true },
                },
              },
            },
          },
        },
        messages: {
          orderBy: [{ createdAt: "desc" }, { id: "desc" }],
          take: 1,
        },
        appointments: { orderBy: [{ createdAt: "asc" }, { id: "asc" }] },
      },
    });
    const hasMore = rows.length > page.limit;
    const pageRows = rows.slice(0, page.limit);
    const unreadRows = pageRows.length
      ? await this.db.$queryRaw<
          { conversationId: string; unreadCount: bigint }[]
        >(
          Prisma.sql`
            SELECT m.conversation_id AS "conversationId", COUNT(*)::bigint AS "unreadCount"
            FROM dwell.conversation_messages m
            JOIN dwell.conversations c ON c.id = m.conversation_id
            WHERE c.id IN (${Prisma.join(pageRows.map((row) => Prisma.sql`${row.id}::uuid`))})
              AND m.sender_id <> ${userId}
              AND m.type = 'TEXT'
              AND m.created_at > COALESCE(
                CASE
                  WHEN c.tenant_id = ${userId} THEN c.tenant_last_read_at
                  ELSE c.landlord_last_read_at
                END,
                '-infinity'::timestamptz
              )
            GROUP BY m.conversation_id
          `,
        )
      : [];
    const unreadByConversation = new Map(
      unreadRows.map((row) => [row.conversationId, Number(row.unreadCount)]),
    );
    const items = pageRows.map((row) => {
      const published = row.listing.publications[0];
      const draft = (published?.revision.draft ??
        row.listing.draft) as unknown as ListingDraftDto;
      const media = (published?.revision.media ??
        row.listing.media) as unknown as MediaRefDto[];
      const cover = published?.revision.cover ?? row.listing.cover;
      const coverRef =
        media.find((item) => item.slot === `photo-${cover}`) ??
        media.find((item) => item.slot !== "video");
      const counterpart = row.tenantId === userId ? row.landlord : row.tenant;
      const room = row.listing.room;
      return {
        ...row,
        counterpart: {
          ...counterpart,
          roleLabel: row.tenantId === userId ? "Chủ nhà" : "Người thuê",
        },
        counterpartLastReadAt:
          row.tenantId === userId
            ? row.landlordLastReadAt
            : row.tenantLastReadAt,
        listing: {
          id: row.listing.id,
          title: draft.title || "Tin cho thuê",
          basePriceMonthly: rentalPriceAmount(draft.rent || ""),
          priceLabel: draft.rent || null,
          areaSqm: Number(room?.areaSqm ?? draft.area ?? 0),
          locationLabel: [
            room?.property.ward ?? draft.ward,
            room?.property.district ?? draft.district,
            room?.property.province ?? draft.province,
          ]
            .filter(Boolean)
            .join(", "),
          imageUrl: coverRef
            ? this.storage.publicUrl(`media/${coverRef.assetId}.thumb.webp`)
            : null,
          imageAlt: draft.title || "Ảnh tin cho thuê",
          isActive:
            !row.listing.archivedAt &&
            !row.listing.owner.disabledAt &&
            room?.status === "AVAILABLE" &&
            published?.status === "ACTIVE" &&
            published.expiresAt > new Date(),
        },
        lastMessage: row.messages[0],
        latestAppointment: row.appointments.at(-1),
        appointments: row.appointments,
        unreadCount: unreadByConversation.get(row.id) ?? 0,
        tenant: undefined,
        landlord: undefined,
        messages: undefined,
      };
    });
    return { items, nextCursor: hasMore ? items.at(-1)?.id : undefined };
  }

  async messages(userId: string, conversationId: string, page: CursorPageDto) {
    await this.participant(conversationId, userId);
    const rows = await this.db.conversationMessage.findMany({
      where: { conversationId },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: page.limit + 1,
      ...(page.cursor ? { cursor: { id: page.cursor }, skip: 1 } : {}),
    });
    return {
      items: rows.slice(0, page.limit),
      nextCursor:
        rows.length > page.limit ? rows[page.limit - 1]?.id : undefined,
    };
  }

  async send(userId: string, conversationId: string, input: SendMessageDto) {
    const conversation = await this.participant(conversationId, userId);
    this.activeConversation(conversation.status);
    const content = input.content.trim();
    if (!content)
      throw new BadRequestException({
        code: "EMPTY_MESSAGE",
        message: "Tin nhắn không được để trống.",
      });
    const { message, created } = await this.db.$transaction(async (tx) => {
      // Match create()'s lock order: conversation, then idempotency key.
      await tx.$queryRaw`SELECT id FROM dwell.conversations WHERE id=${conversationId}::uuid FOR UPDATE`;
      const current = await tx.conversation.findUniqueOrThrow({
        where: { id: conversationId },
      });
      this.activeConversation(current.status);
      return this.saveMessage(
        tx,
        userId,
        conversationId,
        content,
        input.clientMessageId,
      );
    });
    if (created)
      await this.realtime.emitToParticipants(
        conversation.tenantId,
        conversation.landlordId,
        "message.created",
        message,
      );
    return message;
  }

  async markRead(userId: string, conversationId: string) {
    const conversation = await this.participant(conversationId, userId);
    const readAt = new Date();
    await this.db.conversation.update({
      where: { id: conversationId },
      data:
        conversation.tenantId === userId
          ? { tenantLastReadAt: readAt }
          : { landlordLastReadAt: readAt },
    });
    const payload = { conversationId, userId, readAt };
    await this.realtime.emitToParticipants(
      conversation.tenantId,
      conversation.landlordId,
      "conversation.read",
      payload,
    );
    return payload;
  }

  async createAppointment(
    userId: string,
    conversationId: string,
    input: CreateAppointmentDto,
  ) {
    const conversation = await this.participant(conversationId, userId);
    this.activeConversation(conversation.status);
    const scheduledAt = this.futureDate(input.scheduledAt);
    const appointment = await this.db.$transaction(async (tx) => {
      await this.contactable(conversation.listingId, tx);
      const created = await tx.roomViewingAppointment.create({
        data: {
          conversationId,
          listingId: conversation.listingId,
          roomId: conversation.roomId,
          tenantId: conversation.tenantId,
          landlordId: conversation.landlordId,
          proposedById: userId,
          scheduledAt,
          note: input.note?.trim() || null,
        },
      });
      const event = await tx.conversationMessage.create({
        data: {
          conversationId,
          senderId: userId,
          type: "APPOINTMENT_EVENT",
          content: JSON.stringify({
            appointmentId: created.id,
            action: "CREATED",
            scheduledAt: created.scheduledAt,
          }),
        },
      });
      await tx.conversation.update({
        where: { id: conversationId },
        data: { lastMessageAt: event.createdAt },
      });
      return created;
    });
    await this.realtime.emitToParticipants(
      conversation.tenantId,
      conversation.landlordId,
      "appointment.created",
      { ...appointment, updatedById: userId },
    );
    return appointment;
  }

  async appointments(userId: string, page: CursorPageDto) {
    const rows = await this.db.roomViewingAppointment.findMany({
      where: { OR: [{ tenantId: userId }, { landlordId: userId }] },
      orderBy: [{ scheduledAt: "asc" }, { id: "asc" }],
      take: page.limit + 1,
      ...(page.cursor ? { cursor: { id: page.cursor }, skip: 1 } : {}),
    });
    return {
      items: rows.slice(0, page.limit),
      nextCursor:
        rows.length > page.limit ? rows[page.limit - 1]?.id : undefined,
    };
  }

  async act(
    userId: string,
    appointmentId: string,
    input: AppointmentActionDto,
  ) {
    const current = await this.db.roomViewingAppointment.findUnique({
      where: { id: appointmentId },
    });
    if (!current)
      throw new NotFoundException({
        code: "APPOINTMENT_NOT_FOUND",
        message: "Không tìm thấy lịch hẹn.",
      });
    if (current.tenantId !== userId && current.landlordId !== userId)
      throw new ForbiddenException();
    const data = this.transition(current, userId, input);
    const updated = await this.db.$transaction(async (tx) => {
      if (["CONFIRM", "RESCHEDULE"].includes(input.action)) {
        const conversation = await tx.conversation.findUniqueOrThrow({
          where: { id: current.conversationId },
        });
        this.activeConversation(conversation.status);
        await this.contactable(current.listingId, tx);
      }
      const changed = await tx.roomViewingAppointment.updateMany({
        where: { id: appointmentId, version: input.version },
        data: { ...data, version: { increment: 1 } },
      });
      if (changed.count !== 1)
        throw new ConflictException({
          code: "APPOINTMENT_CHANGED",
          message: "Lịch hẹn vừa thay đổi. Vui lòng tải lại.",
        });
      const appointment = await tx.roomViewingAppointment.findUniqueOrThrow({
        where: { id: appointmentId },
      });
      const event = await tx.conversationMessage.create({
        data: {
          conversationId: current.conversationId,
          senderId: userId,
          type: "APPOINTMENT_EVENT",
          content: JSON.stringify({
            appointmentId,
            action: input.action,
            scheduledAt: appointment.scheduledAt,
          }),
        },
      });
      await tx.conversation.update({
        where: { id: current.conversationId },
        data: { lastMessageAt: event.createdAt },
      });
      return appointment;
    });
    await this.realtime.emitToParticipants(
      current.tenantId,
      current.landlordId,
      "appointment.updated",
      { ...updated, updatedById: userId },
    );
    return updated;
  }

  private transition(
    current: {
      status: string;
      proposedById: string;
      landlordId: string;
      tenantId: string;
      scheduledAt: Date;
    },
    userId: string,
    input: AppointmentActionDto,
  ) {
    const open = ["PENDING", "RESCHEDULE_PROPOSED", "CONFIRMED"];
    if (!open.includes(current.status))
      throw new ConflictException({
        code: "APPOINTMENT_FINAL",
        message: "Lịch hẹn đã kết thúc.",
      });
    if (input.action === "RESCHEDULE")
      return {
        status: "RESCHEDULE_PROPOSED",
        proposedById: userId,
        scheduledAt: this.futureDate(input.scheduledAt),
        note: input.note?.trim() || null,
        confirmedAt: null,
      };
    if (input.action === "CONFIRM") {
      if (!["PENDING", "RESCHEDULE_PROPOSED"].includes(current.status))
        throw new ConflictException({
          code: "APPOINTMENT_NOT_PENDING",
          message: "Chỉ lịch đang chờ mới có thể xác nhận.",
        });
      if (current.proposedById === userId)
        throw new ForbiddenException({
          code: "CANNOT_CONFIRM_OWN_PROPOSAL",
          message: "Bên còn lại phải xác nhận thời gian này.",
        });
      this.futureDate(current.scheduledAt.toISOString());
      return { status: "CONFIRMED", confirmedAt: new Date() };
    }
    if (input.action === "COMPLETE") {
      if (current.landlordId !== userId || current.status !== "CONFIRMED")
        throw new ForbiddenException();
      return { status: "COMPLETED", completedAt: new Date() };
    }
    if (input.action === "DECLINE") {
      if (
        !["PENDING", "RESCHEDULE_PROPOSED"].includes(current.status) ||
        current.proposedById === userId
      )
        throw new ForbiddenException({
          code: "CANNOT_DECLINE_APPOINTMENT",
          message: "Chỉ bên nhận đề xuất mới có thể từ chối lịch đang chờ.",
        });
      return { status: "DECLINED" };
    }
    if (
      current.status !== "CONFIRMED" &&
      (!["PENDING", "RESCHEDULE_PROPOSED"].includes(current.status) ||
        current.proposedById !== userId)
    )
      throw new ForbiddenException({
        code: "CANNOT_CANCEL_APPOINTMENT",
        message: "Chỉ bên đề xuất được hủy lịch đang chờ.",
      });
    return { status: "CANCELLED", cancelledAt: new Date() };
  }

  private futureDate(value?: string): Date {
    if (!value)
      throw new BadRequestException({
        code: "SCHEDULE_REQUIRED",
        message: "Cần chọn thời gian hẹn.",
      });
    const date = new Date(value);
    if (!Number.isFinite(date.valueOf()) || date <= new Date())
      throw new BadRequestException({
        code: "SCHEDULE_IN_PAST",
        message: "Thời gian hẹn phải ở tương lai.",
      });
    return date;
  }

  async adminAppointments() {
    const [rows, admins] = await Promise.all([
      this.db.roomViewingAppointment.findMany({
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        take: 300,
        include: {
          listing: { select: { id: true, draft: true } },
          tenant: {
            select: { id: true, fullName: true, email: true, phone: true },
          },
          landlord: {
            select: { id: true, fullName: true, email: true, phone: true },
          },
          proposedBy: { select: { id: true, fullName: true } },
          careEvents: { orderBy: [{ createdAt: "desc" }, { id: "desc" }] },
        },
      }),
      this.db.user.findMany({
        where: {
          disabledAt: null,
          roles: { some: { roleCode: "ADMIN" } },
        },
        orderBy: { fullName: "asc" },
        select: { id: true, fullName: true },
      }),
    ]);

    return {
      items: rows.map((row) => this.serializeAdminAppointment(row)),
      admins: admins.map((a) => ({ id: a.id, fullName: a.fullName })),
      snapshot: new Date().toISOString(),
    };
  }

  async adminUpdateCare(
    actor: { id: string; fullName: string },
    appointmentId: string,
    input: AdminAppointmentCareDto,
  ) {
    const note = input.note.trim();
    if (note.length < 10) {
      throw new BadRequestException(
        "Nội dung trao đổi chăm sóc cần ít nhất 10 ký tự.",
      );
    }

    const updated = await this.db.$transaction(async (tx) => {
      const locked = await tx.$queryRaw<
        Array<{ id: string }>
      >`SELECT id FROM dwell.room_viewing_appointments WHERE id = ${appointmentId}::uuid FOR UPDATE`;
      if (!locked.length) {
        throw new NotFoundException("Không tìm thấy lịch hẹn xem phòng.");
      }

      await tx.appointmentCareEvent.create({
        data: {
          appointmentId,
          actorId: actor.id,
          author: actor.fullName,
          body: note,
        },
      });

      return tx.roomViewingAppointment.update({
        where: { id: appointmentId },
        data: {
          careOutcome: input.outcome,
          careAssignee: (input.assignee ?? "").trim(),
          careDone: input.done,
          careUpdatedAt: new Date(),
        },
        include: {
          listing: { select: { id: true, draft: true } },
          tenant: {
            select: { id: true, fullName: true, email: true, phone: true },
          },
          landlord: {
            select: { id: true, fullName: true, email: true, phone: true },
          },
          proposedBy: { select: { id: true, fullName: true } },
          careEvents: { orderBy: [{ createdAt: "desc" }, { id: "desc" }] },
        },
      });
    });

    return this.serializeAdminAppointment(updated);
  }

  private serializeAdminAppointment(row: {
    id: string;
    conversationId: string;
    listingId: string;
    roomId: string;
    tenantId: string;
    landlordId: string;
    proposedById: string;
    scheduledAt: Date;
    note: string | null;
    status: string;
    version: number;
    confirmedAt: Date | null;
    cancelledAt: Date | null;
    completedAt: Date | null;
    careOutcome: string;
    careAssignee: string;
    careDone: boolean;
    careUpdatedAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
    listing: { id: string; draft: unknown };
    tenant: { id: string; fullName: string; email: string; phone: string };
    landlord: { id: string; fullName: string; email: string; phone: string };
    proposedBy: { id: string; fullName: string };
    careEvents: Array<{
      id: string;
      appointmentId: string;
      actorId: string | null;
      author: string;
      body: string;
      createdAt: Date;
    }>;
  }) {
    const draft = (row.listing.draft ?? {}) as Partial<ListingDraftDto>;
    const location = [draft.ward, draft.district, draft.province]
      .filter(Boolean)
      .join(", ");
    return {
      id: row.id,
      conversationId: row.conversationId,
      listingId: row.listingId,
      roomId: row.roomId,
      scheduledAt: row.scheduledAt.toISOString(),
      note: row.note ?? "",
      status: row.status,
      version: row.version,
      confirmedAt: row.confirmedAt ? row.confirmedAt.toISOString() : null,
      cancelledAt: row.cancelledAt ? row.cancelledAt.toISOString() : null,
      completedAt: row.completedAt ? row.completedAt.toISOString() : null,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
      listing: {
        id: row.listing.id,
        title: draft.title?.trim() || "Tin đăng phòng trọ",
        locationLabel: location,
        basePriceMonthly: rentalPriceAmount(draft.rent || ""),
        priceLabel: draft.rent || null,
      },
      tenant: row.tenant,
      landlord: row.landlord,
      proposedBy: row.proposedBy,
      care: {
        outcome: row.careOutcome as "unknown" | "success" | "unsuccessful",
        assignee: row.careAssignee,
        done: row.careDone,
        updatedAt: row.careUpdatedAt ? row.careUpdatedAt.toISOString() : null,
      },
      careEvents: row.careEvents.map((e) => ({
        id: e.id,
        recordId: e.appointmentId,
        at: e.createdAt.toISOString(),
        author: e.author,
        kind: "note" as const,
        body: e.body,
      })),
    };
  }
}
