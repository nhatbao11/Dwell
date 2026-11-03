'use client';
import { AdminDialog, Badge } from './AdminUI';
import { useAdmin } from './AdminProvider';
import { adminDate, MODERATION_LABELS } from '../config';
export function ListingHistory({ listingId, onClose }: { listingId: string; onClose: () => void }) {
  const { listings, audit } = useAdmin();
  const listing = listings.find((l) => l.id === listingId);
  if (!listing) return null;
  const events = audit.filter((e) => e.listingId === listingId);
  return (
    <AdminDialog open onClose={onClose} title={`Lịch sử kiểm duyệt · ${listingId}`}>
      <p className="mb-4 text-sm font-medium">{listing.title}</p>
      <ol className="space-y-5 border-l-2 border-border pl-4">
        {events.map((e) => (
          <li key={e.id}>
            <p className="text-sm font-semibold">{e.action}</p>
            <p className="mt-1 text-sm text-muted">{e.detail}</p>
            <p className="mt-1 text-xs text-muted">
              {e.author} · {adminDate(e.createdAt, true)}
            </p>
          </li>
        ))}
        <li>
          <Badge tone="info">
            {events.length ? 'Đã gửi tin' : MODERATION_LABELS[listing.status]}
          </Badge>
          <p className="mt-2 text-sm">
            {events.length
              ? 'Tin được chủ nhà gửi vào hàng đợi.'
              : 'Trạng thái ban đầu của tin trong bản dựng giao diện.'}
          </p>
          <p className="mt-1 text-xs text-muted">
            {adminDate(listing.submittedAt, true)} · Lần gửi {listing.submissionCount}
          </p>
        </li>
      </ol>
    </AdminDialog>
  );
}
