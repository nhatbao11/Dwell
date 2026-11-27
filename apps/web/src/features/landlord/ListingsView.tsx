'use client';
import { formatListingPrice } from '@/lib/format';

import { useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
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
  MapPin,
  MessageSquare,
  ChevronLeft,
  ChevronRight,
  Plus,
  Search,
} from '@/components/ui/icons';
import { Alert } from '@/components/ui/Alert';
import { DialogSurface } from '@/components/ui/DialogSurface';
import { useToast } from '@/components/providers/ToastProvider';
import { formatDate } from '@/lib/format';
import { publicAreaLabel } from '@/lib/location-label';
import { useLandlord } from './components/LandlordProvider';
import { StateBadge, PageHeading } from './components/DashboardUI';
import { PostListingLink } from '@/components/session/PostListingLink';
import { LocalDraftsPanel } from './components/LocalDraftsPanel';
import { ownerRequest } from './data/listings.client';
import { managedListing } from './data/listing-mapping';
import type { OwnerListing } from '@dwell/types';
import type { ManagedListing } from './types';

const PAGE_SIZE = 6;

const FILTER_TABS: { value: string; label: string }[] = [
  { value: 'all', label: 'Tất cả' },
  { value: 'published', label: 'Đang hiển thị' },
  { value: 'pending', label: 'Chờ duyệt' },
  { value: 'approved', label: 'Đã duyệt' },
  { value: 'draft', label: 'Bản nháp' },
  { value: 'hidden', label: 'Đã ẩn' },
  { value: 'expired', label: 'Hết hạn' },
];

function buildPageNumbers(current: number, total: number): (number | 'ellipsis')[] {
  if (total <= 7) return Array.from({ length: total }, (_, idx) => idx + 1);
  const pages: (number | 'ellipsis')[] = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) pages.push('ellipsis');
  for (let p = start; p <= end; p++) pages.push(p);
  if (end < total - 1) pages.push('ellipsis');
  pages.push(total);
  return pages;
}

export function ListingsView() {
  const { listings, setListings, threads, loading, error, listingMeta, refreshListings } =
    useLandlord();
  const router = useRouter();
  const params = useSearchParams();
  const { notify } = useToast();

  const requested = params.get('status');
  const status = FILTER_TABS.some((tab) => tab.value === requested) ? requested! : 'all';

  const [menu, setMenu] = useState<string | null>(null);
  const [sheetListing, setSheetListing] = useState<ManagedListing | null>(null);
  const [deleting, setDeleting] = useState<ManagedListing | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedbackError, setFeedbackError] = useState('');
  const [searchKeyword, setSearchKeyword] = useState('');
  const listTopRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menu) return;
    function onPointerDown(event: PointerEvent) {
      const target = event.target as HTMLElement | null;
      if (!target?.closest('[data-listing-menu]')) setMenu(null);
    }
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [menu]);

  function navigateList(nextStatus: string, nextPage: number) {
    const query = new URLSearchParams();
    if (nextStatus !== 'all') query.set('status', nextStatus);
    if (nextPage > 1) query.set('page', String(nextPage));
    const qs = query.toString();
    setMenu(null);
    router.replace(`/landlord/listings${qs ? `?${qs}` : ''}`, { scroll: false });
  }

  function filter(value: string) {
    navigateList(value, 1);
  }

  function changePage(nextPage: number) {
    navigateList(status, nextPage);
    listTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async function mutate(item: ManagedListing, kind: 'hide' | 'copy' | 'renew') {
    setMenu(null);
    setBusyId(item.id);
    setFeedbackError('');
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
      setListings((old) =>
        action === 'copy'
          ? [next, ...old.filter((l) => l.id !== next.id)].slice(0, PAGE_SIZE)
          : old.map((l) => (l.id === next.id ? next : l)),
      );
      refreshListings();
      notify({
        id: `listing-${action}-${next.id}`,
        tone: 'success',
        message:
          action === 'copy'
            ? 'Đã nhân bản tin.'
            : action === 'publish'
              ? 'Đã công khai tin.'
              : action === 'resume'
                ? 'Đã hiện lại tin.'
                : 'Đã ẩn tin.',
      });
    } catch (cause) {
      setFeedbackError(cause instanceof Error ? cause.message : 'Không cập nhật được tin.');
    } finally {
      setBusyId(null);
    }
  }

  const normalizedKeyword = searchKeyword.trim().replace(/^#/, '').toLowerCase();
  const visibleListings = listings.filter(
    (l) =>
      (status === 'all' ||
        (status === 'pending'
          ? ['pending', 'processing', 'uploading'].includes(l.server?.moderationStatus || '') ||
            ['pending', 'processing', 'uploading'].includes(l.state)
          : l.state === status)) &&
      (!normalizedKeyword ||
        l.id.toLowerCase().includes(normalizedKeyword) ||
        l.room.title.toLowerCase().includes(normalizedKeyword) ||
        publicAreaLabel(l.room.property).toLowerCase().includes(normalizedKeyword)),
  );

  const issueListings = visibleListings.filter((l) => l.issue);
  const currentPage = listingMeta?.page ?? 1;
  const totalPages = listingMeta?.totalPages ?? 1;
  const totalItems = listingMeta?.total ?? visibleListings.length;
  const rangeStart = totalItems === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const rangeEnd = Math.min(currentPage * PAGE_SIZE, totalItems);

  function buildActions(l: ManagedListing) {
    return [
      {
        label: 'Nhân bản tin',
        icon: Copy,
        danger: false,
        run: () => mutate(l, 'copy'),
      },
      ...(l.server?.canPublish && l.state !== 'expired'
        ? [
            {
              label: ['published', 'hidden'].includes(l.state)
                ? 'Áp dụng bản cập nhật'
                : 'Công khai tin',
              icon: Eye,
              danger: false,
              run: () => mutate(l, 'renew'),
            },
          ]
        : []),
      ...(l.state === 'published' || l.state === 'hidden'
        ? [
            {
              label: l.state === 'hidden' ? 'Hiện lại tin' : 'Tạm ẩn tin',
              icon: EyeOff,
              danger: false,
              run: () => mutate(l, 'hide'),
            },
          ]
        : []),
      ...(l.state === 'expired'
        ? [
            {
              label: 'Gia hạn tin',
              icon: RefreshCw,
              danger: false,
              run: () => mutate(l, 'renew'),
            },
          ]
        : []),
      {
        label: 'Gỡ tin đăng',
        icon: Trash2,
        danger: true,
        run: () => {
          setDeleting(l);
          setMenu(null);
        },
      },
    ];
  }

  return (
    <>
      <PageHeading
        title="Tin đăng của bạn"
        description="Quản lý danh sách phòng cho thuê, theo dõi kiểm duyệt và cập nhật trạng thái hiển thị."
        action
      />

      <LocalDraftsPanel />

      {issueListings.length > 0 && (
        <div className="mt-4 flex flex-wrap items-start justify-between gap-3 rounded-xl border border-warning-border bg-warning-soft/60 px-3.5 py-2.5 sm:mt-6 sm:px-4 sm:py-3.5">
          <div className="flex items-start gap-2.5">
            <CircleAlert size={18} className="mt-0.5 shrink-0 text-warning" />
            <div>
              <p className="text-sm font-semibold text-navy">
                Có {issueListings.length} tin trong trang này cần bổ sung hoặc chỉnh sửa
              </p>
              <p className="mt-0.5 hidden text-caption text-muted sm:block">
                Kiểm tra ghi chú trên từng thẻ tin bên dưới để bổ sung chi phí, hình ảnh hoặc chỉnh
                sửa theo góp ý kiểm duyệt.
              </p>
            </div>
          </div>
        </div>
      )}

      <div
        ref={listTopRef}
        className="mt-4 scroll-mt-28 overflow-hidden rounded-xl border border-border bg-white sm:mt-6"
      >
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between xl:pr-5">
          <div
            role="group"
            aria-label="Lọc trạng thái tin đăng"
            className="quick-areas flex gap-1 overflow-x-auto border-b border-border px-2.5 pt-1.5 sm:px-5 sm:pt-2 xl:border-b-0"
          >
            {FILTER_TABS.map(({ value, label }) => {
              const active = status === value;
              const count = listingMeta?.counts?.[value] ?? 0;
              return (
                <button
                  type="button"
                  key={value}
                  aria-pressed={active}
                  onClick={() => filter(value)}
                  className={`relative flex min-h-10 shrink-0 items-center gap-1.5 px-2.5 pb-2 text-[13px] transition-colors sm:min-h-11 sm:gap-2 sm:px-3 sm:pb-2.5 sm:text-sm ${active ? 'font-semibold text-navy after:absolute after:inset-x-2 after:bottom-0 after:h-0.5 after:rounded-full after:bg-gold' : 'text-muted hover:text-navy'}`}
                >
                  <span>{label}</span>
                  <span
                    className={`rounded-md px-1.5 py-0.5 text-caption tabular-nums ${active ? 'bg-info-soft text-navy' : 'bg-surface text-muted'}`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="flex flex-col gap-2 border-t border-border/60 px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:px-5 xl:shrink-0 xl:border-t-0 xl:py-0">
            <div className="relative min-w-0 sm:w-64">
              <Search
                size={15}
                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted"
              />
              <input
                type="search"
                value={searchKeyword}
                onChange={(e) => setSearchKeyword(e.target.value)}
                placeholder="Tìm mã tin (VD: LST001) hoặc tiêu đề…"
                aria-label="Tìm theo mã bài viết hoặc tiêu đề"
                className="h-9 w-full rounded-lg border border-border bg-surface/50 pr-3 pl-8 text-xs text-navy placeholder:text-muted focus:border-navy focus:bg-white focus:outline-none sm:text-[13px]"
              />
            </div>
            <p className="hidden text-caption text-muted sm:block xl:shrink-0">
              {totalItems > 0
                ? `Hiển thị ${rangeStart}–${rangeEnd} / ${totalItems} tin · ${PAGE_SIZE} tin/trang`
                : '0 tin đăng'}
            </p>
          </div>
        </div>
      </div>

      {(feedbackError || error) && (
        <Alert tone="error" className="mt-4">
          {feedbackError || error}
        </Alert>
      )}

      <div className="mt-5" aria-busy={loading}>
        {loading && !visibleListings.length ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 xl:grid-cols-3">
            {Array.from({ length: 3 }, (_, index) => (
              <div
                key={index}
                className="h-[360px] animate-pulse rounded-xl border border-border bg-white"
              />
            ))}
          </div>
        ) : visibleListings.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 xl:grid-cols-3">
            {visibleListings.map((l) => {
              const contactCount = threads.filter((t) => t.roomId === l.id).length;
              const isPublished = l.state === 'published' && !l.id.startsWith('preview-');
              const canPublishNow = Boolean(l.server?.canPublish) && l.state !== 'published';
              const isBusy = busyId === l.id;

              const statusNote =
                l.server?.reason ||
                (l.server?.moderationStatus === 'processing' && l.state !== 'processing'
                  ? 'Bản cập nhật đang xử lý ảnh/video'
                  : l.server?.moderationStatus === 'pending' && l.state !== 'pending'
                    ? 'Bản cập nhật đang chờ kiểm duyệt'
                    : l.issue === 'fees'
                      ? 'Cần bổ sung đầy đủ thông tin các khoản phí'
                      : l.issue === 'photos'
                        ? 'Cần bổ sung hình ảnh thực tế của phòng'
                        : l.state === 'expired'
                          ? 'Tin đã hết thời hạn hiển thị công khai'
                          : null);

              return (
                <article
                  key={l.id}
                  className="flex min-w-0 flex-col rounded-xl border border-border bg-white p-3 transition-shadow hover:border-navy/30 hover:shadow-sm sm:p-0"
                >
                  <div className="flex gap-3 sm:block">
                    <div className="relative h-[100px] w-[108px] shrink-0 overflow-hidden rounded-lg bg-surface sm:h-auto sm:w-full sm:aspect-[16/10] sm:rounded-none sm:rounded-t-xl">
                      {l.state === 'draft' && l.issue === 'photos' ? (
                        <div className="flex h-full flex-col items-center justify-center gap-1 px-2 text-center text-[11px] text-muted sm:text-caption">
                          <span>Chưa tải ảnh phòng</span>
                        </div>
                      ) : (
                        <Image
                          unoptimized
                          src={l.room.image.src}
                          alt={l.room.image.alt}
                          fill
                          sizes="(max-width: 639px) 108px, (max-width: 1279px) 48vw, 350px"
                          className="object-cover"
                        />
                      )}
                      <div className="hidden rounded-md bg-white/95 p-0.5 shadow-xs backdrop-blur-xs sm:absolute sm:top-3 sm:left-3 sm:block">
                        <StateBadge state={l.state} />
                      </div>
                      {contactCount > 0 && (
                        <Link
                          href="/landlord/messages"
                          className="absolute bottom-1.5 left-1.5 inline-flex items-center gap-1 rounded-md bg-navy/90 px-1.5 py-0.5 text-[11px] font-medium text-white backdrop-blur-xs hover:bg-navy sm:bottom-3 sm:left-3 sm:gap-1.5 sm:px-2.5 sm:py-1 sm:text-caption"
                        >
                          <MessageSquare size={12} className="sm:size-[13px]" />
                          {contactCount} liên hệ
                        </Link>
                      )}
                    </div>

                    <div className="flex min-w-0 flex-1 flex-col sm:p-4 sm:pb-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="mb-1 sm:hidden">
                            <StateBadge state={l.state} />
                          </div>
                          <p className="text-[15.5px] font-semibold tabular-nums text-navy sm:text-price">
                            {formatListingPrice(l.room)}
                            <span className="ml-1 text-xs font-normal text-muted sm:text-label">
                              /tháng
                            </span>
                          </p>
                          <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-muted sm:text-caption">
                            <span className="rounded bg-surface px-1.5 py-0.5 font-mono text-[11px] font-semibold text-navy">
                              {l.id}
                            </span>
                            <span className="text-border" aria-hidden="true">
                              ·
                            </span>
                            <span>{l.room.areaSqm} m²</span>
                            <span className="text-border" aria-hidden="true">
                              ·
                            </span>
                            <span>{l.room.typeLabel}</span>
                          </p>
                        </div>

                        <div className="relative shrink-0" data-listing-menu>
                          <button
                            type="button"
                            aria-label={`Thao tác với ${l.room.title}`}
                            aria-expanded={menu === l.id}
                            disabled={isBusy}
                            onClick={() => {
                              if (menu === l.id) {
                                setMenu(null);
                              } else {
                                setSheetListing(l);
                                setMenu(l.id);
                              }
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Escape') setMenu(null);
                            }}
                            className="flex size-9 items-center justify-center rounded-lg border border-border text-navy transition-colors hover:bg-surface"
                          >
                            <MoreHorizontal size={17} />
                          </button>
                          {menu === l.id && (
                            <div className="absolute right-0 top-full z-20 mt-1.5 hidden w-52 rounded-xl border border-border bg-white p-1.5 shadow-xl sm:block">
                              {buildActions(l).map(({ label, icon: Icon, danger, run }) => (
                                <button
                                  key={label}
                                  type="button"
                                  onClick={run}
                                  className={`flex min-h-10 w-full items-center gap-2 rounded-lg px-3 text-left text-sm transition-colors hover:bg-surface ${danger ? 'text-error' : 'text-navy'}`}
                                >
                                  <Icon size={15} />
                                  {label}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>

                      <h2 className="mt-1.5 line-clamp-2 text-[14px] leading-[1.35] font-semibold text-ink sm:mt-2.5 sm:text-card-title">
                        {l.room.title}
                      </h2>

                      <p className="mt-1 flex items-start gap-1 text-xs text-muted sm:mt-1.5 sm:gap-1.5 sm:text-label">
                        <MapPin size={13} className="mt-0.5 shrink-0 sm:mt-1 sm:size-[14px]" />
                        <span className="line-clamp-1">{publicAreaLabel(l.room.property)}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col sm:px-4 sm:pb-4">
                    <div className="mt-2.5 sm:mt-3">
                      {statusNote ? (
                        <p
                          className={`rounded-lg px-2.5 py-1.5 text-xs leading-5 sm:px-3 sm:py-2 ${l.issue || l.state === 'expired' ? 'bg-warning-soft/80 text-warning' : 'bg-surface text-muted'}`}
                        >
                          {statusNote}
                        </p>
                      ) : canPublishNow ? (
                        <div className="flex items-center justify-between gap-2 rounded-lg bg-success-soft px-2.5 py-1.5 text-xs text-success sm:px-3 sm:py-2">
                          <span className="font-medium">Đã duyệt · sẵn sàng công khai</span>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => mutate(l, 'renew')}
                            className="shrink-0 font-semibold underline underline-offset-2"
                          >
                            Bật hiển thị
                          </button>
                        </div>
                      ) : (
                        <p className="hidden text-caption text-muted sm:block">
                          Cập nhật ngày {formatDate(l.room.updatedAt)}
                        </p>
                      )}
                    </div>

                    <div className="mt-auto pt-2.5 sm:pt-4">
                      <div className="grid grid-cols-2 gap-2 border-t border-border pt-2.5 sm:pt-3">
                        <Link
                          href={`/landlord/listings/new?edit=${l.id}`}
                          className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-border px-2.5 text-[13px] font-medium text-navy transition-colors hover:border-navy hover:bg-surface sm:min-h-10 sm:px-3 sm:text-sm"
                        >
                          <Pencil size={14} />
                          Sửa tin
                        </Link>
                        <Link
                          href={
                            isPublished
                              ? `/rooms/${l.id}`
                              : `/landlord/listings/new?edit=${l.id}&step=5`
                          }
                          className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg bg-surface px-2.5 text-[13px] font-medium text-navy transition-colors hover:bg-info-soft sm:min-h-10 sm:px-3 sm:text-sm"
                        >
                          <Eye size={14} />
                          {isPublished ? 'Xem tin' : 'Xem trước'}
                        </Link>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-border bg-white p-10 text-center">
            <h2 className="text-base font-semibold text-navy">
              {status === 'all'
                ? 'Bạn chưa tạo tin đăng cho thuê nào'
                : 'Chưa có tin đăng trong trạng thái này'}
            </h2>
            <p className="mt-1.5 text-sm text-muted">
              {status === 'all'
                ? 'Tạo tin mới với chi phí minh bạch và hình ảnh thực tế để tiếp cận người thuê.'
                : 'Chọn Xem tất cả tin để kiểm tra các tin ở trạng thái khác.'}
            </p>
            {status === 'all' ? (
              <PostListingLink className="button-primary mt-4">
                <Plus size={17} />
                Đăng tin cho thuê
              </PostListingLink>
            ) : (
              <button onClick={() => filter('all')} className="button-outline mt-4" type="button">
                Xem tất cả tin
              </button>
            )}
          </div>
        )}
      </div>

      {totalPages > 1 && (
        <nav
          aria-label="Phân trang tin đăng"
          className="mt-7 flex flex-col items-center justify-between gap-3 rounded-xl border border-border bg-white px-4 py-3 sm:flex-row sm:px-5"
        >
          <p className="text-sm text-muted">
            Trang <strong className="font-semibold text-navy">{currentPage}</strong> / {totalPages}{' '}
            <span>({totalItems} tin đăng)</span>
          </p>
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            <button
              type="button"
              disabled={loading || currentPage <= 1}
              onClick={() => changePage(currentPage - 1)}
              className="inline-flex min-h-10 items-center gap-1 rounded-lg border border-border px-3 text-sm font-medium text-navy transition-colors hover:bg-surface disabled:cursor-not-allowed disabled:opacity-45"
            >
              <ChevronLeft size={16} />
              <span className="hidden sm:inline">Trước</span>
            </button>

            {buildPageNumbers(currentPage, totalPages).map((entry, idx) =>
              entry === 'ellipsis' ? (
                <span key={`ellipsis-${idx}`} className="px-1.5 text-sm text-muted">
                  …
                </span>
              ) : (
                <button
                  key={entry}
                  type="button"
                  disabled={loading}
                  aria-current={entry === currentPage ? 'page' : undefined}
                  onClick={() => changePage(entry)}
                  className={`flex size-10 items-center justify-center rounded-lg border text-sm font-medium tabular-nums transition-colors ${
                    entry === currentPage
                      ? 'border-navy bg-navy text-white'
                      : 'border-border bg-white text-navy hover:bg-surface'
                  }`}
                >
                  {entry}
                </button>
              ),
            )}

            <button
              type="button"
              disabled={loading || currentPage >= totalPages}
              onClick={() => changePage(currentPage + 1)}
              className="inline-flex min-h-10 items-center gap-1 rounded-lg border border-border px-3 text-sm font-medium text-navy transition-colors hover:bg-surface disabled:cursor-not-allowed disabled:opacity-45"
            >
              <span className="hidden sm:inline">Sau</span>
              <ChevronRight size={16} />
            </button>
          </div>
        </nav>
      )}

      {/* Mobile Bottom Sheet for per-listing actions (< 640px) */}
      <div
        aria-hidden={!menu}
        onClick={() => setMenu(null)}
        className={`fixed inset-0 z-50 bg-navy/45 backdrop-blur-[1px] transition-[opacity,visibility] duration-220 ease-out sm:hidden ${
          menu ? 'visible opacity-100' : 'invisible pointer-events-none opacity-0'
        }`}
      />
      <div
        role="dialog"
        aria-modal={Boolean(menu)}
        aria-hidden={!menu}
        aria-label={
          sheetListing ? `Thao tác tin đăng: ${sheetListing.room.title}` : 'Thao tác tin đăng'
        }
        data-listing-menu
        className={`fixed inset-x-0 bottom-0 z-50 flex max-h-[82dvh] flex-col rounded-t-2xl border-t border-border bg-white pb-[env(safe-area-inset-bottom)] shadow-2xl transition-[transform,visibility] duration-280 ease-[cubic-bezier(0.22,1,0.36,1)] sm:hidden ${
          menu ? 'visible translate-y-0' : 'invisible pointer-events-none translate-y-full'
        }`}
      >
        <div className="flex justify-center pt-2.5 pb-1">
          <span className="h-1 w-10 rounded-full bg-border" />
        </div>
        {sheetListing && (
          <>
            <div className="flex items-start justify-between gap-3 border-b border-border px-4 py-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <StateBadge state={sheetListing.state} />
                  <span className="text-sm font-semibold tabular-nums text-navy">
                    {formatListingPrice(sheetListing.room)}/tháng
                  </span>
                </div>
                <p className="mt-1 line-clamp-1 text-sm font-medium text-ink">
                  {sheetListing.room.title}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMenu(null)}
                aria-label="Đóng bảng thao tác"
                className="icon-button -mr-1.5 size-9 shrink-0"
              >
                <X size={18} />
              </button>
            </div>
            <div className="divide-y divide-border/60 overflow-y-auto px-3 py-2">
              <Link
                href={`/landlord/listings/new?edit=${sheetListing.id}`}
                onClick={() => setMenu(null)}
                className="flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-medium text-navy transition-colors active:bg-surface"
              >
                <Pencil size={17} className="shrink-0 text-navy" />
                <span>Chỉnh sửa nội dung tin đăng</span>
              </Link>
              {buildActions(sheetListing).map(({ label, icon: Icon, danger, run }) => (
                <button
                  key={label}
                  type="button"
                  onClick={run}
                  className={`flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-medium transition-colors active:bg-surface ${
                    danger ? 'text-error' : 'text-navy'
                  }`}
                >
                  <Icon size={17} className="shrink-0" />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </>
        )}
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
          <div className="mt-5 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
            <button type="button" className="button-outline" onClick={() => setDeleting(null)}>
              Hủy
            </button>
            <button
              type="button"
              className="button-solid bg-error"
              onClick={async () => {
                if (!deleting) return;
                const target = deleting;
                try {
                  await ownerRequest(`/${target.id}/archive`, 'POST', {
                    version: target.version,
                  });
                  const remainingOnPage = visibleListings.length - 1;
                  setListings((old) => old.filter((l) => l.id !== target.id));
                  setDeleting(null);
                  if (remainingOnPage <= 0 && currentPage > 1) {
                    navigateList(status, currentPage - 1);
                  } else {
                    refreshListings();
                  }
                  notify({
                    id: `listing-archive-${target.id}`,
                    tone: 'success',
                    message: 'Đã gỡ tin.',
                  });
                } catch (cause) {
                  setDeleting(null);
                  setFeedbackError(cause instanceof Error ? cause.message : 'Không gỡ được tin.');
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
