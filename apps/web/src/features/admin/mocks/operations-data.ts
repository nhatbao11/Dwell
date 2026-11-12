import 'server-only';
import { AppointmentStatus } from '@dwell/types';
import type { AdminPreviewData } from '../types';
import type {
  OperationsData,
  ServiceOrder,
  InvoiceRequest,
  ServicePackage,
} from '../operations-types';

export function createOperationsData(data: AdminPreviewData): OperationsData {
  const packages: ServicePackage[] = [];
  const subscriptions: OperationsData['subscriptions'] = [];
  const orders: ServiceOrder[] = [];
  const invoices: InvoiceRequest[] = [];
  const care = data.appointments.map((a, i) => ({
    appointmentId: a.id,
    createdAt: new Date(
      Math.min(Date.parse(a.scheduledAt) - 3 * 86400000, Date.parse(data.snapshot) - 86400000),
    ).toISOString(),
    occurredAt: a.status === AppointmentStatus.COMPLETED ? a.scheduledAt : null,
    outcome: (a.status !== AppointmentStatus.COMPLETED
      ? 'unknown'
      : i % 7 === 0
        ? 'success'
        : i % 5 === 0
          ? 'unsuccessful'
          : 'unknown') as 'success' | 'unsuccessful' | 'unknown',
    assignee: i % 3 ? 'Lê Quốc Bảo' : '',
    done: a.status === AppointmentStatus.COMPLETED && i > 0 && i % 4 === 0,
  }));
  return { packages, subscriptions, orders, invoices, care, events: [], reviews: {} };
}
