'use client';
import Image from 'next/image';
import { Alert } from '@/components/ui/Alert';
import Link from 'next/link';
import { Clock3, Pencil, CircleCheck, CircleX, RotateCcw, Search } from '@/components/ui/icons';
import { useToast } from '@/components/providers/ToastProvider';
import { useAdmin } from './components/AdminProvider';
import {
  DataTable,
  ListingBadge,
  Pagination,
  Panel,
  StatCard,
  type AdminColumn,
} from './components/AdminUI';
import { adminDate, adminMoney, MODERATION_LABELS } from './config';
import type { AdminListing } from './types';
export function AdminModerationView() {
  const {
    listings,
    users,
    snapshot,
    moderationError,
    moderationLoading,
    refreshModeration,
    moderationQuery,
    moderationMeta,
    setModerationQuery,
  } = useAdmin();
  const { notify } = useToast();
  const { q: query, status, period, sort } = moderationQuery;
  const setQuery = (q: string) => setModerationQuery({ q });
  const setStatus = (status: string) => setModerationQuery({ status });
  const setPeriod = (period: string) => setModerationQuery({ period });
  const setSort = (sort: string) => setModerationQuery({ sort });
  const owner = (l: AdminListing) => users.find((u) => u.id === l.ownerId);
  const age = (l: AdminListing) =>
    Math.max(0, Math.floor((Date.parse(snapshot) - Date.parse(l.submittedAt)) / 86400000));
  const paging = {
    rows: listings,
    page: moderationQuery.page,
    pages: Math.max(1, moderationMeta.totalPages),
    total: moderationMeta.total,
    size: moderationQuery.limit,
    setPage: (page: number) => setModerationQuery({ page }),
  };
  function reset() {
    setModerationQuery({ q: '', status: 'all', period: 'all', sort: 'oldest', page: 1 });
  }
  const columns: AdminColumn<AdminListing>[] = [
    {
      key: 'listing',
      label: 'Tin đăng',
      className: 'w-[34%]',
      render: (l) => (
        <div className="flex items-center gap-3">
          <Image
            unoptimized
            src={l.image.src}
            alt={l.image.alt}
            width={48}
            height={36}
            className="h-9 w-12 shrink-0 rounded object-cover"
          />
          <div>
            <Link
              href={`/admin/moderation/${l.id}`}
              className="line-clamp-2 font-medium hover:underline"
            >
              {l.title}
            </Link>
            <p className="mt-1 text-xs text-muted">
              {l.id} · {l.typeLabel}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'owner',
      label: 'Chủ nhà',
      render: (l) => (
        <div>
          <Link href={`/admin/users/${l.ownerId}`} className="hover:underline">
            {owner(l)?.fullName}
          </Link>
          <p className="mt-1 text-xs text-muted">{l.ownerId}</p>
        </div>
      ),
    },
    {
      key: 'price',
      label: 'Giá thuê',
      render: (l) => (
        <div className="font-medium">
          {adminMoney(l.basePriceMonthly)}
          <p className="text-xs font-normal text-muted">/tháng</p>
        </div>
      ),
    },
    {
      key: 'date',
      label: 'Ngày gửi',
      render: (l) => (
        <div>
          {adminDate(l.submittedAt)}
          <p className="mt-1 text-xs text-muted">
            {age(l)} ngày trước · lần {l.submissionCount}
          </p>
        </div>
      ),
    },
    { key: 'status', label: 'Trạng thái', render: (l) => <ListingBadge value={l.status} /> },
    {
      key: 'actions',
      label: 'Thao tác',
      className: 'text-right',
      render: (l) => (
        <Link href={`/admin/moderation/${l.id}`} className="admin-link whitespace-nowrap">
          {l.status === 'pending' ? 'Kiểm tra' : 'Xem chi tiết'}
        </Link>
      ),
    },
  ];
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
        <p className="text-muted">
          Quản trị <span className="mx-2 text-border">/</span>
          <span className="font-medium text-navy">Kiểm duyệt tin</span>
        </p>
        <button
          type="button"
          disabled={moderationLoading}
          aria-label="Làm mới hàng đợi"
          title="Làm mới hàng đợi"
          className="admin-icon-button"
          onClick={() => {
            reset();
            refreshModeration();
            notify({
              tone: 'info',
              message: 'Đang tải lại hàng đợi kiểm duyệt.',
            });
          }}
        >
          <RotateCcw size={15} className={moderationLoading ? 'animate-spin' : ''} />
        </button>
      </div>
      {moderationError && <Alert tone="warning">{moderationError}</Alert>}
      {moderationLoading && (
        <p role="status" className="text-sm text-muted">
          Đang tải hàng đợi…
        </p>
      )}
      <div>
        <h1 className="text-2xl font-semibold">Kiểm duyệt tin đăng</h1>
        <p className="mt-1 text-sm text-muted">
          Quản lý và kiểm tra các tin đăng do bên cho thuê gửi lên DWELL.
        </p>
      </div>
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {(
          [
            ['pending', Clock3, 'Tin đang chờ kiểm tra'],
            ['changes_requested', Pencil, 'Đã yêu cầu chủ nhà sửa'],
            ['approved', CircleCheck, 'Đã phê duyệt, chủ nhà có thể công khai'],
            ['rejected', CircleX, 'Bị từ chối kiểm duyệt'],
          ] as const
        ).map(([state, icon, note]) => (
          <StatCard
            key={state}
            label={MODERATION_LABELS[state]}
            value={moderationMeta.counts?.[state] || 0}
            icon={icon}
            note={note}
            active={status === state}
            onClick={() => {
              setStatus(state);
            }}
          />
        ))}
      </div>
      <section aria-label="Bộ lọc kiểm duyệt" className="admin-panel p-4">
        <div className="flex flex-wrap gap-2">
          <div className="relative w-full sm:w-auto sm:min-w-52 sm:flex-1">
            <Search size={16} className="pointer-events-none absolute top-3.5 left-3 text-muted" />
            <input
              aria-label="Tìm tin kiểm duyệt"
              className="admin-input !pl-9"
              placeholder="Tìm Listing ID, tiêu đề hoặc chủ nhà…"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
              }}
            />
          </div>
          <select
            aria-label="Lọc trạng thái kiểm duyệt"
            className="admin-input sm:!w-40"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
            }}
          >
            <option value="all">Tất cả trạng thái</option>
            {['pending', 'changes_requested', 'approved', 'rejected'].map((state) => (
              <option value={state} key={state}>
                {MODERATION_LABELS[state as keyof typeof MODERATION_LABELS]}
              </option>
            ))}
          </select>
          <select
            aria-label="Lọc thời gian gửi"
            className="admin-input sm:!w-44"
            value={period}
            onChange={(e) => {
              setPeriod(e.target.value);
            }}
          >
            <option value="all">Tất cả thời gian gửi</option>
            <option value="7">Trong 7 ngày</option>
            <option value="14">Trong 14 ngày</option>
            <option value="30">Trong 30 ngày</option>
          </select>
          <select
            aria-label="Sắp xếp hàng đợi"
            className="admin-input sm:!w-40"
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
            }}
          >
            <option value="oldest">Chờ lâu nhất</option>
            <option value="newest">Mới gửi nhất</option>
            <option value="price">Giá thấp nhất</option>
          </select>
          <button type="button" className="admin-link text-sm" onClick={reset}>
            <RotateCcw size={14} />
            Xóa bộ lọc
          </button>
        </div>
        <p className="mt-3 border-t border-border pt-3 text-sm text-muted" role="status">
          {moderationMeta.total} tin ·{' '}
          {status !== 'all' && status !== 'pending' ? 0 : moderationMeta.counts?.pending || 0} tin
          đang chờ duyệt
        </p>
      </section>
      <Panel
        title="Danh sách tin đăng"
        description="Theo dõi trạng thái và tiến độ kiểm duyệt của các tin đăng."
        footer="Mọi quyết định kiểm duyệt thực hiện trong trang chi tiết của từng tin."
      >
        <DataTable
          rows={paging.rows}
          columns={columns}
          rowKey={(l) => l.id}
          minWidth="min-w-[940px]"
        />
        <Pagination {...paging} onChange={paging.setPage} noun="tin đăng" />
      </Panel>
    </div>
  );
}
