'use client';

import type {
  ApiResponse,
  ConversationMessage,
  ConversationSummary,
  CreateViewingAppointmentInput,
  ViewingAppointment,
} from '@dwell/types';
import { io, type Socket } from 'socket.io-client';
import { accessRequest, invalidateAccessCache } from '@/lib/auth-session';
import { collectCursorPages, type CursorResult } from './cursor-pages';

export async function openConversation(listingId: string, initialMessage?: string) {
  const response = await accessRequest<{ conversation: { id: string } }>(
    '/conversations',
    'POST',
    {
      listingId,
      ...(initialMessage ? { initialMessage, clientMessageId: crypto.randomUUID() } : {}),
    },
    { resource: 'communications' },
  );
  if (!response.data?.conversation.id) throw new Error('Không mở được hội thoại.');
  return response.data.conversation.id;
}

export async function getConversations(options?: { cache?: boolean }) {
  return collectCursorPages<ConversationSummary>(async (cursor) => {
    const response = await accessRequest<CursorResult<ConversationSummary>>(
      `/conversations?limit=50${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`,
      'GET',
      undefined,
      { resource: 'communications', cache: options?.cache ?? true },
    );
    if (!response.data) throw new Error('Không tải được hội thoại.');
    return response.data;
  });
}

export async function getMessagePage(
  conversationId: string,
  cursor?: string,
  signal?: AbortSignal,
) {
  const response = await accessRequest<CursorResult<ConversationMessage>>(
    `/conversations/${conversationId}/messages?limit=50${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`,
    'GET',
    undefined,
    { resource: 'communications', cache: false, signal },
  );
  if (!response.data) throw new Error('Không tải được tin nhắn.');
  return { ...response.data, items: [...response.data.items].reverse() };
}

export async function sendMessage(
  conversationId: string,
  content: string,
  clientMessageId = crypto.randomUUID(),
) {
  const response = await accessRequest<ConversationMessage>(
    `/conversations/${conversationId}/messages`,
    'POST',
    { content, clientMessageId },
    { resource: 'communications' },
  );
  if (!response.data) throw new Error('Không nhận được tin nhắn vừa gửi.');
  return response.data;
}

export async function markConversationRead(conversationId: string) {
  await accessRequest(
    `/conversations/${conversationId}/read`,
    'POST',
    {},
    { resource: 'communications' },
  );
  if (typeof window !== 'undefined') window.dispatchEvent(new Event('dwell:communications:read'));
}

export async function createAppointment(
  conversationId: string,
  input: CreateViewingAppointmentInput,
) {
  const response = await accessRequest<ViewingAppointment>(
    `/conversations/${conversationId}/appointments`,
    'POST',
    input,
    { resource: 'communications' },
  );
  if (!response.data) throw new Error('Không nhận được lịch vừa tạo.');
  return response.data;
}

export async function getAppointments(options?: { cache?: boolean }) {
  return collectCursorPages<ViewingAppointment>(async (cursor) => {
    const response = await accessRequest<CursorResult<ViewingAppointment>>(
      `/appointments?limit=100${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`,
      'GET',
      undefined,
      { resource: 'communications', cache: options?.cache ?? true },
    );
    if (!response.data) throw new Error('Không tải được lịch hẹn.');
    return response.data;
  });
}

export async function updateAppointment(
  appointmentId: string,
  input: {
    action: 'CONFIRM' | 'RESCHEDULE' | 'DECLINE' | 'CANCEL' | 'COMPLETE';
    version: number;
    scheduledAt?: string;
    note?: string;
  },
) {
  const response = await accessRequest<ViewingAppointment>(
    `/appointments/${appointmentId}`,
    'PATCH',
    input,
    { resource: 'communications' },
  );
  if (!response.data) throw new Error('Không nhận được lịch hẹn đã cập nhật.');
  return response.data;
}

async function issueWebSocketTicket() {
  const response = await fetch('/api/auth/websocket-ticket', {
    method: 'POST',
    credentials: 'same-origin',
    cache: 'no-store',
    headers: { 'X-Dwell-Auth': '1', 'Content-Type': 'application/json' },
    body: '{}',
  });
  const json = (await response.json()) as ApiResponse<{
    ticket: string;
    expiresIn: number;
    webSocketUrl: string;
  }>;
  if (!response.ok || !json.success || !json.data?.ticket)
    throw new Error(json.error?.message || 'Không thể kết nối cập nhật trực tiếp.');
  return json.data;
}

export async function connectCommunications(): Promise<Socket> {
  const initial = await issueWebSocketTicket();
  const base = initial.webSocketUrl || process.env.NEXT_PUBLIC_API_WS_URL;
  if (!base) throw new Error('Chưa cấu hình máy chủ tin nhắn.');
  let firstTicket: string | undefined = initial.ticket;
  const socket = io(`${base.replace(/\/$/, '')}/communications`, {
    transports: ['websocket'],
    auth: (callback) => {
      if (firstTicket) {
        const token = firstTicket;
        firstTicket = undefined;
        callback({ token });
      } else {
        void issueWebSocketTicket()
          .then(({ ticket }) => callback({ token: ticket }))
          .catch(() => callback({ token: '' }));
      }
    },
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 10000,
    timeout: 10000,
  });
  socket.onAny(() => invalidateAccessCache());
  return socket;
}
