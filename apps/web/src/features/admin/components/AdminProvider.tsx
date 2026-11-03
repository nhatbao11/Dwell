'use client';
import { createContext, useContext, useState, type ReactNode } from 'react';
import { ADMIN_NAME, MODERATION_LABELS } from '../config';
import type { AdminPreviewData, AdminAuditEntry, AdminUser, ModerationState } from '../types';

interface AdminContextValue extends AdminPreviewData {
  updateUser: (
    id: string,
    change: 'suspend' | 'activate' | 'verify' | 'reset_verification',
    reason: string,
  ) => void;
  addNote: (userId: string, body: string) => void;
  moderate: (id: string, status: ModerationState, reason: string) => void;
}
const Context = createContext<AdminContextValue | null>(null);
export function AdminProvider({
  initialData,
  children,
}: {
  initialData: AdminPreviewData;
  children: ReactNode;
}) {
  const [data, setData] = useState(initialData);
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
  function moderate(id: string, status: ModerationState, reason: string) {
    const listing = data.listings.find((l) => l.id === id);
    if (!listing || !['pending', 'changes_requested'].includes(listing.status)) return;
    const record = audit(listing.ownerId, `Kiểm duyệt: ${MODERATION_LABELS[status]}`, reason, id);
    setData((current) => ({
      ...current,
      listings: current.listings.map((l) => (l.id === id ? { ...l, status } : l)),
      audit: [record, ...current.audit],
    }));
  }
  return (
    <Context.Provider value={{ ...data, updateUser, addNote, moderate }}>
      {children}
    </Context.Provider>
  );
}
export function useAdmin() {
  const context = useContext(Context);
  if (!context) throw new Error('AdminProvider is required');
  return context;
}
