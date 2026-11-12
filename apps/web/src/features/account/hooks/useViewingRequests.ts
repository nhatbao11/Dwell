'use client';
import { AppointmentStatus, PropertyType } from '@dwell/types';
import { useCallback, useEffect, useState } from 'react';
import {
  createAppointment,
  getAppointments,
  getConversations,
} from '../data/communications.client';
import { useSavedRentals } from '@/features/rentals/components/state/SavedDataProvider';
import type { ViewingAppointmentItem } from '../types';
/** REST-backed viewing requests shared by tenant and landlord workspaces. */
export function useViewingRequests() {
  const [remoteRequests, setRemoteRequests] = useState<ViewingAppointmentItem[]>([]);
  const { catalog } = useSavedRentals();

  const refresh = useCallback(async () => {
    const [items, conversations] = await Promise.all([getAppointments(), getConversations()]);
    const conversationsById = new Map(conversations.map((item) => [item.id, item]));
    const catalogById = new Map(catalog.map((item) => [item.id, item.listing]));
    setRemoteRequests(
      items.flatMap((item) => {
        const conversation = conversationsById.get(item.conversationId);
        const summary = conversation?.listing;
        const room =
          catalogById.get(item.listingId) ??
          (summary
            ? {
                id: summary.id,
                title: summary.title,
                basePriceMonthly: summary.basePriceMonthly,
                property: {
                  propertyType: PropertyType.BOARDING_HOUSE,
                  province: '',
                  district: summary.locationLabel,
                  ward: '',
                },
              }
            : undefined);
        if (!room) return [];
        return [
          {
            ...item,
            roomId: item.listingId,
            listingId: item.listingId,
            physicalRoomId: item.roomId,
            ownerName: conversation?.counterpart.fullName ?? 'Bên liên hệ',
            ownerRoleLabel: conversation?.counterpart.roleLabel,
            timeLabel: new Intl.DateTimeFormat('vi-VN', {
              timeZone: 'Asia/Ho_Chi_Minh',
              dateStyle: 'short',
              timeStyle: 'short',
            }).format(new Date(item.scheduledAt)),
            room: {
              id: room.id,
              title: room.title,
              basePriceMonthly: room.basePriceMonthly,
              property: room.property,
            },
          } as ViewingAppointmentItem,
        ];
      }),
    );
  }, [catalog]);

  useEffect(() => {
    queueMicrotask(() => {
      void refresh().catch(() => undefined);
    });
  }, [refresh]);

  const requests = remoteRequests;
  async function propose(
    listingId: string,
    ownerName: string,
    conversationId: string,
    scheduledAt: string,
    note: string,
  ): Promise<{ id: string; appointment: import('@dwell/types').ViewingAppointment } | null> {
    const room = catalog.find((r) => r.id === listingId)?.listing;
    if (!Number.isFinite(Date.parse(scheduledAt)) || Date.parse(scheduledAt) <= Date.now())
      return null;
    const saved = await createAppointment(conversationId, {
      scheduledAt,
      note: note.trim() || undefined,
    });
    const id = saved.id;
    const conversationRoom = room ?? (await listingFromConversations(saved.listingId));
    if (!conversationRoom) return { id, appointment: saved };
    const request: ViewingAppointmentItem = {
      id,
      roomId: saved.listingId,
      listingId: saved.listingId,
      physicalRoomId: saved.roomId,
      proposedById: saved.proposedById,
      version: saved.version,
      ownerName,
      conversationId,
      scheduledAt,
      status: AppointmentStatus.PENDING,
      timeLabel: new Intl.DateTimeFormat('vi-VN', {
        timeZone: 'Asia/Ho_Chi_Minh',
        dateStyle: 'short',
        timeStyle: 'short',
      }).format(new Date(scheduledAt)),
      room: {
        id: conversationRoom.id,
        title: conversationRoom.title,
        basePriceMonthly: conversationRoom.basePriceMonthly,
        property: conversationRoom.property,
      },
      note: note.trim(),
    };
    setRemoteRequests((current) => [request, ...current.filter((item) => item.id !== id)]);
    return { id, appointment: saved };
  }
  return { requests, propose, refresh };

  async function listingFromConversations(targetListingId: string) {
    const summary = (await getConversations()).find(
      (conversation) => conversation.listingId === targetListingId,
    )?.listing;
    if (!summary) return undefined;
    return {
      id: summary.id,
      title: summary.title,
      basePriceMonthly: summary.basePriceMonthly,
      property: {
        propertyType: PropertyType.BOARDING_HOUSE,
        province: '',
        district: summary.locationLabel,
        ward: '',
      },
    };
  }
}
