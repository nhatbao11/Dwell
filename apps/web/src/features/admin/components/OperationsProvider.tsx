'use client';
import { createContext, useContext, useState, type ReactNode } from 'react';
import { ADMIN_NAME } from '../config';
import { packageChecks, dueDate } from '../operations-config';
import type {
  OperationsData,
  ServicePackage,
  OperationEvent,
  AppointmentCare,
  ListingReviewDraft,
} from '../operations-types';
interface OperationsContext extends OperationsData {
  savePackage: (value: ServicePackage) => string | null;
  setPackageStatus: (id: string, state: ServicePackage['status']) => void;
  saveCare: (
    id: string,
    outcome: AppointmentCare['outcome'],
    assignee: string,
    done: boolean,
    note: string,
  ) => void;
  handleRecord: (id: string, status: string, note: string) => void;
  saveReview: (id: string, review: ListingReviewDraft) => void;
}
const Context = createContext<OperationsContext | null>(null);
export function OperationsProvider({
  initialData,
  snapshot,
  children,
}: {
  initialData: OperationsData;
  snapshot: string;
  children: ReactNode;
}) {
  const [data, setData] = useState(initialData);
  function event(
    recordId: string,
    body: string,
    kind: OperationEvent['kind'] = 'note',
  ): OperationEvent {
    return { id: crypto.randomUUID(), recordId, body, kind, author: ADMIN_NAME, at: snapshot };
  }
  function savePackage(value: ServicePackage) {
    const original = data.packages.find((p) => p.id === value.id);
    if (
      !value.name.trim() ||
      (value.status === 'active' && packageChecks(value).some(([, ok]) => !ok))
    )
      return null;
    if (original && data.subscriptions.some((s) => s.packageId === original.id)) return null;
    const id = value.id || `SVC-PKG-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
    const saved = { ...value, id, name: value.name.trim() };
    setData((d) => ({
      ...d,
      packages: original
        ? d.packages.map((p) => (p.id === id ? saved : p))
        : [saved, ...d.packages],
      events: [
        event(id, original ? 'Cập nhật gói dịch vụ' : `Tạo gói: ${value.status}`, 'status'),
        ...d.events,
      ],
    }));
    return id;
  }
  function setPackageStatus(id: string, status: ServicePackage['status']) {
    setData((d) => {
      const p = d.packages.find((x) => x.id === id);
      if (!p || (status === 'active' && packageChecks(p).some(([, ok]) => !ok))) return d;
      return {
        ...d,
        packages: d.packages.map((p) => (p.id === id ? { ...p, status } : p)),
        events: [event(id, `Đổi trạng thái danh mục: ${status}`, 'status'), ...d.events],
      };
    });
  }
  function saveCare(
    id: string,
    outcome: AppointmentCare['outcome'],
    assignee: string,
    done: boolean,
    note: string,
  ) {
    setData((d) => {
      const care = d.care.find((c) => c.appointmentId === id);
      const due = dueDate(care?.occurredAt ?? null);
      if (!care || !due || Date.parse(due) > Date.parse(snapshot) || note.trim().length < 10)
        return d;
      return {
        ...d,
        care: d.care.map((c) => (c.appointmentId === id ? { ...c, outcome, assignee, done } : c)),
        events: [event(id, note.trim()), ...d.events],
      };
    });
  }
  function handleRecord(id: string, status: string, note: string) {
    if (note.trim().length < 10) return;
    setData((d) => ({
      ...d,
      orders: d.orders.map((o) => (o.id === id ? { ...o, handling: status } : o)),
      invoices: d.invoices.map((i) => (i.id === id ? { ...i, handling: status } : i)),
      events: [event(id, `${status}: ${note.trim()}`), ...d.events],
    }));
  }
  function saveReview(id: string, review: ListingReviewDraft) {
    setData((d) => ({ ...d, reviews: { ...d.reviews, [id]: review } }));
  }
  return (
    <Context.Provider
      value={{
        ...data,
        savePackage,
        setPackageStatus,
        saveCare,
        handleRecord,
        saveReview,
      }}
    >
      {children}
    </Context.Provider>
  );
}
export function useOperations() {
  const c = useContext(Context);
  if (!c) throw new Error('OperationsProvider is required');
  return c;
}
