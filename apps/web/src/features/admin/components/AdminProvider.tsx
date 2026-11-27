'use client';
import { rentalPriceAmount } from '@dwell/types';
import { usePathname } from 'next/navigation';
import { accessRequest, useSession } from '@/lib/auth-session';
import type { ModerationListing, PaginationMeta } from '@dwell/types';
import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import { ADMIN_NAME } from '../config';
import type { AdminPreviewData, AdminAuditEntry, AdminUser, ModerationState } from '../types';

interface AdminContextValue extends AdminPreviewData {
  listingReviews: Record<string, ModerationListing>;
  moderationError: string;
  moderationLoading: boolean;
  refreshModeration: () => void;
  moderationQuery: {
    page: number;
    limit: number;
    q: string;
    status: string;
    period: string;
    sort: string;
  };
  moderationMeta: PaginationMeta;
  setModerationQuery: (patch: Partial<AdminContextValue['moderationQuery']>) => void;
  updateUser: (
    id: string,
    change: 'suspend' | 'activate' | 'verify' | 'reset_verification',
    reason: string,
  ) => void;
  addNote: (userId: string, body: string) => void;
  moderate: (
    id: string,
    status: ModerationState,
    reason: string,
    checks?: string[],
  ) => Promise<void>;
}
const Context = createContext<AdminContextValue | null>(null);
export function AdminProvider({
  initialData,
  children,
}: {
  initialData: AdminPreviewData;
  children: ReactNode;
}) {
  const [data, setData] = useState<AdminPreviewData>({ ...initialData, listings: [] });
  const [listingReviews, setListingReviews] = useState<Record<string, ModerationListing>>({});
  const [moderationError, setModerationError] = useState('');
  const [moderationLoading, setModerationLoading] = useState(true);
  const [refresh, setRefresh] = useState(0);
  const [moderationQuery, setQuery] = useState({
    page: 1,
    limit: 10,
    q: '',
    status: 'all',
    period: 'all',
    sort: 'oldest',
  });
  const [moderationMeta, setMeta] = useState<PaginationMeta>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
  });
  const path = usePathname();
  const { session } = useSession();
  const sessionId = session?.id;
  useEffect(() => {
    if (!path.startsWith('/admin/moderation') || !sessionId) return;
    let active = true;
    const controller = new AbortController();
    const id = path.split('/')[3];
    const load = id
      ? accessRequest<ModerationListing>(`/${id}`, 'GET', undefined, {
          resource: 'admin/listings',
          cache: false,
          signal: controller.signal,
        }).then((r) => ({ rows: [r.data!], meta: undefined }))
      : accessRequest<ModerationListing[]>(
          `?${new URLSearchParams(Object.entries(moderationQuery).map(([key, value]) => [key, String(value)]))}`,
          'GET',
          undefined,
          {
            resource: 'admin/listings',
            cache: false,
            signal: controller.signal,
          },
        ).then((r) => ({ rows: r.data || [], meta: r.meta }));
    load
      .then(({ rows, meta }) => {
        if (meta && active) setMeta(meta);
        if (!active) return;
        setListingReviews(Object.fromEntries(rows.map((r) => [r.id, r])));
        setData((current) => ({
          ...current,
          listings: rows.map((r) => ({
            id: r.id,
            ownerId: r.owner.id,
            publicRoomId: r.id,
            title: r.draft.title,
            image: {
              src:
                r.assets.find(
                  (a) => a.id === r.media.find((m) => m.slot === `photo-${r.cover}`)?.assetId,
                )?.url || '/images/listing-placeholder.svg',
              alt: r.draft.title,
              credit: 'Chủ nhà cung cấp',
            },
            basePriceMonthly: rentalPriceAmount(r.draft.rent),
            area: [r.draft.ward, r.draft.district, r.draft.province].filter(Boolean).join(', '),
            areaSqm: Number(r.draft.area),
            typeLabel: r.draft.type,
            status: r.status as ModerationState,
            submittedAt: r.submittedAt,
            submissionCount: r.revision,
            inQueue: true,
            description: r.draft.description,
          })),
          users: rows.map((r) => ({
            id: r.owner.id,
            fullName: r.owner.fullName,
            displayName: r.owner.fullName,
            initials: r.owner.fullName.slice(0, 2),
            roles: [],
            status: 'active',
            verification: 'unverified',
            email: r.owner.email,
            phone: r.owner.phone,
            joinedAt: '',
            lastActiveAt: null,
            savedRoomIds: [],
            searches: [],
          })),
          snapshot: new Date().toISOString(),
        }));
        setModerationError('');
      })
      .catch((cause) => {
        if (active)
          setModerationError(cause instanceof Error ? cause.message : 'Không tải được hàng đợi.');
      })
      .finally(() => {
        if (active) setModerationLoading(false);
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [path, sessionId, refresh, moderationQuery]);
  function audit(
    userId: string,
    action: string,
    detail: string,
    listingId?: string,
  ): AdminAuditEntry {
    return {
      id: crypto.randomUUID(),
      userId,
      listingId,
      action,
      detail,
      author: ADMIN_NAME,
      createdAt: new Date().toISOString(),
    };
  }
  function updateUser(
    id: string,
    change: 'suspend' | 'activate' | 'verify' | 'reset_verification',
    reason: string,
  ) {
    const record = audit(
      id,
      {
        suspend: 'Tạm khóa tài khoản',
        activate: 'Mở khóa tài khoản',
        verify: 'Xác minh tài khoản',
        reset_verification: 'Yêu cầu xác minh lại',
      }[change],
      reason,
    );
    setData((current) => ({
      ...current,
      users: current.users.map((user) => {
        if (user.id !== id) return user;
        const patch: Partial<AdminUser> =
          change === 'suspend'
            ? { status: 'suspended' }
            : change === 'activate'
              ? { status: 'active' }
              : change === 'verify'
                ? { verification: 'verified', verifiedAt: record.createdAt }
                : { verification: 'pending', verifiedAt: undefined };
        return { ...user, ...patch };
      }),
      audit: [record, ...current.audit],
    }));
  }
  function addNote(userId: string, body: string) {
    const record = audit(userId, 'Thêm ghi chú nội bộ', body);
    setData((current) => ({
      ...current,
      notes: [
        { id: crypto.randomUUID(), userId, body, author: ADMIN_NAME, createdAt: record.createdAt },
        ...current.notes,
      ],
      audit: [record, ...current.audit],
    }));
  }
  async function moderate(id: string, status: ModerationState, reason: string, checks?: string[]) {
    const revision = listingReviews[id];
    if (!revision) throw new Error('Chưa tải được phiên bản gửi duyệt.');
    const result = await accessRequest<ModerationListing>(
      `/${id}/decision`,
      'POST',
      { revision: revision.revision, decision: status, reason, checks: checks || [] },
      { resource: 'admin/listings' },
    );
    setListingReviews((old) => ({ ...old, [id]: result.data! }));
    setData((old) => ({
      ...old,
      listings: old.listings.map((l) => (l.id === id ? { ...l, status } : l)),
    }));
  }
  return (
    <Context.Provider
      value={{
        ...data,
        listingReviews,
        moderationError,
        moderationLoading,
        moderationQuery,
        moderationMeta,
        setModerationQuery: (patch) => {
          setModerationLoading(true);
          setModerationError('');
          setQuery((old) => ({ ...old, page: 1, ...patch }));
        },
        refreshModeration: () => {
          setModerationLoading(true);
          setRefresh((v) => v + 1);
        },
        updateUser,
        addNote,
        moderate,
      }}
    >
      {children}
    </Context.Provider>
  );
}
export function useAdmin() {
  const context = useContext(Context);
  if (!context) throw new Error('AdminProvider is required');
  return context;
}
