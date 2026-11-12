'use client';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { accessRequest, useSession } from '@/lib/auth-session';
import { ADMIN_NAME } from '../config';
import { packageChecks, dueDate } from '../operations-config';
import type {
  OperationsData,
  ServicePackage,
  Subscription,
  ServiceUserSummary,
  OperationEvent,
  AppointmentCare,
  ListingReviewDraft,
} from '../operations-types';

interface ServicesApiPayload {
  packages: ServicePackage[];
  subscriptions: Subscription[];
  events: OperationEvent[];
  users: ServiceUserSummary[];
  snapshot: string;
}

interface OperationsContext extends OperationsData {
  serviceUsers: ServiceUserSummary[];
  servicesLoading: boolean;
  servicesError: string;
  refreshServices: () => Promise<void>;
  savePackage: (value: ServicePackage) => Promise<string | null>;
  setPackageStatus: (id: string, state: ServicePackage['status']) => Promise<boolean>;
  grantSubscription: (input: {
    userId: string;
    packageId: string;
    note?: string;
  }) => Promise<Subscription>;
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
  const [serviceUsers, setServiceUsers] = useState<ServiceUserSummary[]>([]);
  const [servicesLoading, setServicesLoading] = useState(false);
  const [servicesError, setServicesError] = useState('');
  const path = usePathname();
  const { session, ready } = useSession();

  function event(
    recordId: string,
    body: string,
    kind: OperationEvent['kind'] = 'note',
  ): OperationEvent {
    return {
      id: crypto.randomUUID(),
      recordId,
      body,
      kind,
      author: session?.name || ADMIN_NAME,
      at: new Date().toISOString(),
    };
  }

  const refreshServices = useCallback(async () => {
    if (!session) return;
    setServicesLoading(true);
    setServicesError('');
    try {
      const response = await accessRequest<ServicesApiPayload>('', 'GET', undefined, {
        resource: 'admin/services',
        cache: false,
      });
      const payload = response.data;
      if (payload && Array.isArray(payload.packages)) {
        setData((current) => ({
          ...current,
          packages: payload.packages,
          subscriptions: Array.isArray(payload.subscriptions)
            ? payload.subscriptions
            : current.subscriptions,
          events: [
            ...(Array.isArray(payload.events) ? payload.events : []),
            ...current.events.filter((e) => !payload.events?.some((pe) => pe.id === e.id)),
          ],
        }));
        if (Array.isArray(payload.users)) {
          setServiceUsers(payload.users);
        }
      }
    } catch (cause) {
      setServicesError(
        cause instanceof Error ? cause.message : 'Không tải được dữ liệu dịch vụ từ máy chủ.',
      );
    } finally {
      setServicesLoading(false);
    }
  }, [session]);

  useEffect(() => {
    if (!ready || !session || !path.startsWith('/admin/services')) return;
    queueMicrotask(() => {
      void refreshServices();
    });
  }, [ready, session, path, refreshServices]);

  async function savePackage(value: ServicePackage): Promise<string | null> {
    const original = data.packages.find((p) => p.id === value.id);
    if (
      !value.name.trim() ||
      (value.status === 'active' && packageChecks(value).some(([, ok]) => !ok))
    )
      return null;
    if (
      original &&
      data.subscriptions.some((s) => s.packageId === original.id) &&
      (original.price !== value.price || original.free !== value.free)
    )
      return null;

    try {
      const response = await accessRequest<{
        pkg: ServicePackage;
        event: OperationEvent;
      }>(
        '',
        'POST',
        {
          id: value.id || undefined,
          name: value.name.trim(),
          reference: value.reference,
          audience: value.audience,
          group: value.group,
          description: value.description,
          free: value.free,
          price: value.free ? 0 : Number(value.price) || 0,
          duration: Number(value.duration) || 0,
          startsOn: value.startsOn,
          endsOn: value.endsOn,
          benefits: value.benefits.map((b) => ({
            id: b.id,
            kind: b.kind,
            quantity: Number(b.quantity) || 0,
            days: Number(b.days) || 30,
            condition: b.condition || '',
            description: b.description || '',
          })),
          once: value.once,
          conditions: value.conditions,
          displayName: value.displayName,
          badge: value.badge,
          details: value.details,
          highlights: value.highlights,
          order: Number(value.order) || 0,
          status: value.status,
        },
        { resource: 'admin/services' },
      );

      if (response.data?.pkg) {
        const savedPkg = response.data.pkg;
        const savedEvent = response.data.event;
        setData((d) => ({
          ...d,
          packages: d.packages.some((p) => p.id === savedPkg.id)
            ? d.packages.map((p) => (p.id === savedPkg.id ? savedPkg : p))
            : [savedPkg, ...d.packages],
          events: savedEvent ? [savedEvent, ...d.events] : d.events,
        }));
        return savedPkg.id;
      }
    } catch {
      // Fallback to local state if offline
    }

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

  async function setPackageStatus(id: string, status: ServicePackage['status']): Promise<boolean> {
    const target = data.packages.find((x) => x.id === id);
    if (!target || (status === 'active' && packageChecks(target).some(([, ok]) => !ok))) {
      return false;
    }

    try {
      const response = await accessRequest<{
        pkg: ServicePackage;
        event: OperationEvent;
      }>(`/${id}/status`, 'PATCH', { status }, { resource: 'admin/services' });
      if (response.data?.pkg) {
        const updatedPkg = response.data.pkg;
        const updatedEvent = response.data.event;
        setData((d) => ({
          ...d,
          packages: d.packages.map((p) => (p.id === id ? updatedPkg : p)),
          events: updatedEvent ? [updatedEvent, ...d.events] : d.events,
        }));
        return true;
      }
    } catch {
      // Fallback to local state if offline
    }

    setData((d) => ({
      ...d,
      packages: d.packages.map((p) => (p.id === id ? { ...p, status } : p)),
      events: [event(id, `Đổi trạng thái danh mục: ${status}`, 'status'), ...d.events],
    }));
    return true;
  }

  async function grantSubscription(input: {
    userId: string;
    packageId: string;
    note?: string;
  }): Promise<Subscription> {
    const response = await accessRequest<{
      subscription: Subscription;
      event: OperationEvent;
    }>('/subscriptions', 'POST', input, { resource: 'admin/services' });

    if (!response.data?.subscription) {
      throw new Error('Không thể cấp gói dịch vụ.');
    }

    const { subscription: createdSub, event: createdEvent } = response.data;
    setData((d) => ({
      ...d,
      subscriptions: [createdSub, ...d.subscriptions],
      events: createdEvent ? [createdEvent, ...d.events] : d.events,
    }));
    void refreshServices();
    return createdSub;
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
        serviceUsers,
        servicesLoading,
        servicesError,
        refreshServices,
        savePackage,
        setPackageStatus,
        grantSubscription,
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
