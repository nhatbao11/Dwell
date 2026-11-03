'use client';
import { AppointmentStatus } from '@dwell/types';
import { usePreviewCollection } from '@/lib/use-preview-collection';
import { useSavedRentals } from '@/features/rentals/components/state/SavedDataProvider';
import type { ViewingAppointmentItem } from '../types';
const EMPTY: ViewingAppointmentItem[] = [];
/** Local preview requests; server validation and notifications belong to the REST API. */
export function useViewingRequests() {
  const [requests, setRequests] = usePreviewCollection('viewing-requests', EMPTY, 'tenant');
  const { catalog } = useSavedRentals();
  function propose(
    roomId: string,
    ownerName: string,
    conversationId: string,
    scheduledAt: string,
    note: string,
  ) {
    const room = catalog.find((r) => r.id === roomId)?.listing;
    if (!room || !Number.isFinite(Date.parse(scheduledAt)) || Date.parse(scheduledAt) <= Date.now())
      return null;
    const duplicate = requests.find(
      (r) =>
        r.roomId === roomId &&
        r.scheduledAt === scheduledAt &&
        r.status === AppointmentStatus.PENDING,
    );
    if (duplicate) return duplicate.id;
    const id = `viewing-${crypto.randomUUID()}`;
    const request: ViewingAppointmentItem = {
      id,
      roomId,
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
        id: room.id,
        title: room.title,
        basePriceMonthly: room.basePriceMonthly,
        property: room.property,
      },
      note: note.trim(),
    };
    setRequests((current) => [request, ...current]);
    return id;
  }
  return { requests, propose };
}
