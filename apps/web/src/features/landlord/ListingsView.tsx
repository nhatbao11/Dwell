'use client';

import { Alert } from '@/components/ui/Alert';
import { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import {
  MoreHorizontal,
  Eye,
  Pencil,
  Copy,
  EyeOff,
  RefreshCw,
  Trash2,
  X,
  CircleAlert,
} from '@/components/ui/icons';
import { DialogSurface } from '@/components/ui/DialogSurface';
import { formatMoney, formatDate } from '@/lib/format';
import { publicAreaLabel } from '@/lib/location-label';
import { useLandlord } from './components/LandlordProvider';
import { STATE_LABELS, StateBadge, PageHeading } from './components/DashboardUI';
import { LocalDraftsPanel } from './components/LocalDraftsPanel';
import { RecentContacts } from './components/RecentContacts';
import { ownerRequest } from './data/listings.client';
import { managedListing } from './data/listing-mapping';
import type { OwnerListing } from '@dwell/types';
import type { ListingState, ManagedListing } from './types';
export function ListingsView() {
  const { listings, setListings, threads, loading, error, listingMeta, refreshListings } =
    useLandlord();
  const params = useSearchParams();
  const requested = params.get('status');
  const status = requested && requested in STATE_LABELS ? requested : 'all';
  const [menu, setMenu] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<ManagedListing | null>(null);
  const [feedback, setFeedback] = useState('');
  function filter(value: string) {
    window.history.replaceState(
      null,
      '',
      `/landlord/listings${value === 'all' ? '' : `?status=${value}`}`,
    );
    setMenu(null);
  }
  function changePage(page: number) {
    const query = new URLSearchParams();
    if (status !== 'all') query.set('status', status);
    query.set('page', String(page));
    window.history.replaceState(null, '', `/landlord/listings?${query}`);
    setMenu(null);
  }
  async function mutate(item: ManagedListing, kind: 'hide' | 'copy' | 'renew') {
    setMenu(null);
    try {
      const action =
        kind === 'copy'
          ? 'copy'
          : kind === 'renew'
            ? 'publish'
            : item.state === 'hidden'
              ? 'resume'
              : 'hide';
      const result = await ownerRequest<OwnerListing>(`/${item.id}/${action}`, 'POST', {
        version: item.version,
        ...(action === 'publish' ? { renew: item.state === 'expired' } : {}),
      });
      const next = managedListing(result.data!);
      setListings((old) => [next, ...old.filter((l) => l.id !== next.id)]);
      refreshListings();
      setFeedback('Đã cập nhật tin đăng.');
    } catch (cause) {
      setFeedback(cause instanceof Error ? cause.message : 'Không cập nhật được tin.');
    }
  }
  return (
    <>
      <PageHeading
        title="Tin đăng của bạn"
        description="Quản lý tin, bổ sung chi phí còn thiếu và trả lời người thuê."
        action
      />
      <LocalDraftsPanel />
      <div className="my-6 flex flex-wrap gap-x-8 gap-y-3 border-y border-border py-4 text-sm text-muted">
        <p>
          <strong className="block text-lg text-navy">{listingMeta?.counts?.published ?? 0}</strong>
          đang hiển thị
        </p>
        <p>
          <strong className="block text-lg text-navy">
            {listings.reduce((s, l) => s + l.views, 0)}
          </strong>
          lượt xem trong 7 ngày
        </p>
        <p>
          <strong className="block text-lg text-navy">
            {
              threads.filter(
                (t) =>
                  t.messages.filter((m) => m.delivery !== 'preview').at(-1)?.sender === 'tenant',
              ).length
            }
          </strong>
          liên hệ chưa trả lời
        </p>
        <p className="self-center text-caption xl:ml-auto">Số liệu tin đăng hiện tại</p>
      </div>
      <div className="rounded-xl border border-border bg-white p-4">
        <p className="flex items-center gap-2 text-sm font-semibold text-navy">
          <CircleAlert size={17} className="text-warning" />
          Cần xử lý · {listings.filter((l) => l.issue).length} việc
        </p>
        <p className="mt-2 text-sm text-muted">
          Bổ sung thông tin phí hoặc ảnh tại từng tin bên dưới. Tin chờ duyệt chưa được hiển thị
          công khai.
        </p>
      </div>
      <div
        role="group"
        aria-label="Lọc trạng thái tin đăng"
        className="mt-6 flex gap-4 overflow-x-auto border-b border-border"
      >
        {(['all', ...Object.keys(STATE_LABELS)] as string[]).map((value) => (
          <button
            type="button"
            key={value}
            aria-pressed={status === value}
            onClick={() => filter(value)}
            className={`min-h-12 shrink-0 border-b-2 px-1 py-3 text-sm ${status === value ? 'border-gold font-medium text-navy' : 'border-transparent text-muted'}`}
          >
            {value === 'all' ? 'Tất cả' : STATE_LABELS[value as ListingState]}{' '}
            <span className="ml-1 text-caption">{listingMeta?.counts?.[value] ?? 0}</span>
          </button>
        ))}
      </div>
      {(feedback || error) && <Alert className="mt-3">{feedback || error}</Alert>}
      <div className="mt-2">
        {listings
          .filter(
            (l) =>
              status === 'all' ||
              (status === 'pending'
                ? ['pending', 'processing', 'uploading'].includes(
                    l.server?.moderationStatus || '',
                  ) || ['pending', 'processing', 'uploading'].includes(l.state)
                : l.state === status),
          )
          .map((l) => (
            <article
              key={l.id}
              className="relative grid items-start gap-4 border-b border-border py-5 xl:grid-cols-[minmax(0,2fr)_120px_minmax(0,1fr)_auto]"
            >
              <div className="flex min-w-0 items-center gap-3">
                <div className="relative size-20 shrink-0 overflow-hidden rounded-lg bg-white">
                  {l.state === 'draft' && l.issue === 'photos' ? (
                    <span className="flex h-full items-center justify-center text-caption text-muted">
                      Chưa có ảnh
                    </span>
                  ) : (
                    <Image
                      unoptimized
                      src={l.room.image.src}
                      alt={l.room.image.alt}
                      fill
                      sizes="80px"
                      className="object-cover"
                    />
                  )}
                </div>
                <div className="min-w-0">
                  <h2 className="text-body font-medium text-navy">{l.room.title}</h2>
                  <p className="mt-1 text-sm text-muted">{publicAreaLabel(l.room.property)}</p>
                  <p className="mt-1 text-sm font-medium tabular-nums">
                    {formatMoney(l.room.basePriceMonthly)}/tháng
                  </p>
                </div>
              </div>
              <div>
                <StateBadge state={l.state} />
                {l.server?.moderationStatus === 'processing' && l.state !== 'processing' && (
                  <p className="mt-1 text-caption text-muted">Bản sửa đang xử lý ảnh/video</p>
                )}
                {l.server?.moderationStatus === 'pending' && l.state !== 'pending' && (
                  <p className="mt-1 text-caption text-muted">Bản sửa đang chờ duyệt</p>
                )}
                <p className="mt-2 text-caption text-muted">{formatDate(l.room.updatedAt)}</p>
              </div>
              <div>
                <p className={`text-sm ${l.issue ? 'text-warning' : 'text-muted'}`}>
                  {l.server?.reason ||
                    (l.server?.canPublish
                      ? 'Phiên bản đã được duyệt, có thể công khai'
                      : l.issue === 'fees'
                        ? 'Chưa có thông tin phí khác'
                        : l.issue === 'photos'
                          ? 'Thiếu ảnh và phí nước'
                          : l.state === 'expired'
                            ? 'Tin đã hết hạn, không còn hiển thị'
                            : 'Xem chi phí và điều kiện đã khai báo')}
                </p>
                <p className="mt-2 text-caption text-muted">
                  {l.views} lượt xem · {threads.filter((t) => t.roomId === l.id).length} liên hệ
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <Link
                  href={
                    l.state === 'published' && !l.id.startsWith('preview-')
                      ? `/rooms/${l.id}`
                      : `/landlord/listings/new?edit=${l.id}&step=6`
                  }
                  className="text-link text-sm text-navy"
                >
                  <Eye size={14} />
                  {l.state === 'published' ? 'Xem tin' : 'Xem trước'}
                </Link>
                <Link
                  href={`/landlord/listings/new?edit=${l.id}`}
                  className="text-link text-sm text-navy"
                >
                  <Pencil size={14} />
                  Sửa tin
                </Link>
                <div className="relative">
                  <button
                    type="button"
                    aria-label={`Thao tác với ${l.room.title}`}
                    aria-expanded={menu === l.id}
                    onClick={() => setMenu(menu === l.id ? null : l.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') setMenu(null);
                    }}
                    className="icon-button"
                  >
                    <MoreHorizontal size={19} />
                  </button>
                  {menu === l.id && (
                    <div className="absolute right-0 top-full z-20 w-56 rounded-xl border border-border bg-white p-2 shadow-xl">
                      {[
                        { label: 'Nhân bản tin', icon: Copy, run: () => mutate(l, 'copy') },
                        ...(l.server?.canPublish && l.state !== 'expired'
                          ? [
                              {
                                label: ['published', 'hidden'].includes(l.state)
                                  ? 'Áp dụng bản cập nhật'
                                  : 'Công khai tin',
                                icon: Eye,
                                run: () => mutate(l, 'renew'),
                              },
                            ]
                          : []),
                        ...(l.state === 'published' || l.state === 'hidden'
                          ? [
                              {
                                label: l.state === 'hidden' ? 'Hiện lại tin' : 'Tạm ẩn tin',
                                icon: EyeOff,
                                run: () => mutate(l, 'hide'),
                              },
                            ]
                          : []),
                        ...(l.state === 'expired'
                          ? [
                              {
                                label: 'Gia hạn tin',
                                icon: RefreshCw,
                                run: () => mutate(l, 'renew'),
                              },
                            ]
                          : []),
                        {
                          label: 'Xóa tin',
                          icon: Trash2,
                          run: () => {
                            setDeleting(l);
                            setMenu(null);
                          },
                        },
                      ].map(({ label, icon: Icon, run }) => (
                        <button
                          key={label}
                          type="button"
                          onClick={run}
                          className={`flex min-h-11 w-full items-center gap-2 rounded-lg px-3 text-left text-sm hover:bg-surface ${label === 'Xóa tin' ? 'text-error' : 'text-navy'}`}
                        >
                          <Icon size={15} />
                          {label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </article>
          ))}
        {!listings.some(
          (l) =>
            status === 'all' ||
            (status === 'pending'
              ? ['pending', 'processing', 'uploading'].includes(l.server?.moderationStatus || '') ||
                ['pending', 'processing', 'uploading'].includes(l.state)
              : l.state === status),
        ) && (
          <div className="rounded-xl border border-dashed border-border bg-white p-8 text-center">
            <h2 className="font-medium text-navy">
              {loading ? 'Đang tải tin đăng…' : 'Chưa có tin trong trạng thái này'}
            </h2>
            <button onClick={() => filter('all')} className="button-outline mt-4" type="button">
              Xem tất cả tin
            </button>
          </div>
        )}
      </div>
      {(listingMeta?.totalPages || 0) > 1 && (
        <nav
          aria-label="Phân trang tin đăng"
          className="mt-6 flex items-center justify-center gap-4"
        >
          <button
            className="button-outline"
            type="button"
            disabled={loading || listingMeta!.page <= 1}
            onClick={() => changePage(listingMeta!.page - 1)}
          >
            Trang trước
          </button>
          <span className="text-sm">
            Trang {listingMeta!.page}/{listingMeta!.totalPages}
          </span>
          <button
            className="button-outline"
            type="button"
            disabled={loading || listingMeta!.page >= listingMeta!.totalPages}
            onClick={() => changePage(listingMeta!.page + 1)}
          >
            Trang sau
          </button>
        </nav>
      )}
      <div className="mt-8">
        <RecentContacts />
      </div>
      <DialogSurface
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        labelledBy="delete-listing-title"
      >
        <div className="p-5">
          <div className="flex items-start justify-between gap-3">
            <h2 id="delete-listing-title" className="text-lg font-semibold text-navy">
              Gỡ tin đăng?
            </h2>
            <button
              type="button"
              className="icon-button"
              onClick={() => setDeleting(null)}
              aria-label="Đóng"
            >
              <X size={18} />
            </button>
          </div>
          <p className="mt-2 text-sm text-muted">
            <strong className="text-navy">{deleting?.room.title}</strong> sẽ ngừng hiển thị và
            chuyển vào kho lưu trữ.
          </p>
          <div className="mt-5 flex justify-end gap-2.5">
            <button type="button" className="button-outline" onClick={() => setDeleting(null)}>
              Hủy
            </button>
            <button
              type="button"
              className="button-solid bg-error"
              onClick={async () => {
                if (!deleting) return;
                try {
                  await ownerRequest(`/${deleting.id}/archive`, 'POST', {
                    version: deleting.version,
                  });
                  setListings((old) => old.filter((l) => l.id !== deleting.id));
                  setDeleting(null);
                  refreshListings();
                  setFeedback('Đã gỡ tin đăng.');
                } catch (cause) {
                  setFeedback(cause instanceof Error ? cause.message : 'Không gỡ được tin.');
                }
              }}
            >
              Gỡ tin
            </button>
          </div>
        </div>
      </DialogSurface>
    </>
  );
}
