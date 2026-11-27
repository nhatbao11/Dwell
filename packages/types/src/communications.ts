export type ConversationStatus = "ACTIVE" | "CLOSED" | "BLOCKED";
export type ConversationMessageType = "TEXT" | "APPOINTMENT_EVENT" | "SYSTEM";
export type ViewingAppointmentStatus =
  | "PENDING"
  | "RESCHEDULE_PROPOSED"
  | "CONFIRMED"
  | "DECLINED"
  | "CANCELLED"
  | "COMPLETED";

export interface ConversationMessage {
  id: string;
  conversationId: string;
  senderId: string;
  clientMessageId?: string;
  type: ConversationMessageType;
  content: string;
  createdAt: string;
}

export interface ConversationSummary {
  id: string;
  listingId: string;
  roomId: string;
  tenantId: string;
  landlordId: string;
  status: ConversationStatus;
  lastMessageAt?: string;
  /** Last time the other participant acknowledged reading this conversation. */
  counterpartLastReadAt?: string | null;
  unreadCount: number;
  counterpart: {
    id: string;
    fullName: string;
    roleLabel: "Chủ nhà" | "Người thuê";
  };
  listing: {
    id: string;
    title: string;
    basePriceMonthly: number | null;
    priceLabel?: string | null;
    areaSqm: number;
    locationLabel: string;
    imageUrl: string | null;
    imageAlt: string;
    isActive: boolean;
  };
  lastMessage?: ConversationMessage;
  latestAppointment?: ViewingAppointment;
  appointments?: ViewingAppointment[];
}

export interface ViewingAppointment {
  id: string;
  conversationId: string;
  listingId: string;
  roomId: string;
  tenantId: string;
  landlordId: string;
  proposedById: string;
  scheduledAt: string;
  note?: string;
  status: ViewingAppointmentStatus;
  version: number;
  createdAt: string;
  updatedAt: string;
  updatedById?: string;
}

export interface CreateConversationInput {
  listingId: string;
  initialMessage?: string;
  clientMessageId?: string;
}

export interface SendMessageInput {
  content: string;
  clientMessageId: string;
}

export interface CreateViewingAppointmentInput {
  scheduledAt: string;
  note?: string;
}

export type CommunicationsRealtimeEvent =
  | {
      type: "message.created";
      conversationId: string;
      data: ConversationMessage;
    }
  | {
      type: "conversation.read";
      conversationId: string;
      userId: string;
      readAt: string;
    }
  | {
      type: "appointment.created" | "appointment.updated";
      conversationId: string;
      data: ViewingAppointment;
    };
