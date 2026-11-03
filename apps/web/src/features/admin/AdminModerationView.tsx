'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { Clock3, Pencil, CircleCheck, CircleX, RotateCcw, Search } from '@/components/ui/icons';
import { useToast } from '@/components/providers/ToastProvider';
import { useAdmin } from './components/AdminProvider';
import {
  DataTable,
  ListingBadge,
  Pagination,
  Panel,
  StatCard,
  usePage,
  type AdminColumn,
} from './components/AdminUI';
import { adminDate, adminMoney, MODERATION_LABELS, normalizeSearch } from './config';
import type { AdminListing } from './types';
export function AdminModerationView() {
  const { listings, users, snapshot } = useAdmin();
  const { notify } = useToast();
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');
  const [period, setPeriod] = useState('all');
  const [sort, setSort] = useState('oldest');
  const queue = listings.filter((l) => l.inQueue);
  const owner = (l: AdminListing) => users.find((u) => u.id === l.ownerId);
  const age = (l: AdminListing) =>
    Math.max(0, Math.floor((Date.parse(snapshot) - Date.parse(l.submittedAt)) / 86400000));
  const filtered = queue
    .filter(
      (l) =>
        normalizeSearch(`${l.id} ${l.title} ${owner(l)?.fullName || ''}`).includes(
          normalizeSearch(query),
        ) &&
        (status === 'all' || l.status === status) &&
        (period === 'all' || age(l) <= Number(period)),
    )
    .sort((a, b) =>
      sort === 'newest'
        ? b.submittedAt.localeCompare(a.submittedAt)
        : sort === 'price'
          ? a.basePriceMonthly - b.basePriceMonthly
          : sort === 'oldest'
            ? Number(b.status === 'pending') - Number(a.status === 'pending') ||
              a.submittedAt.localeCompare(b.submittedAt)
            : a.submittedAt.localeCompare(b.submittedAt),
    );
  const paging = usePage(filtered, 10);
  function reset() {
    setQuery('');
    setStatus('all');
    setPeriod('all');
    setSort('oldest');
    paging.setPage(1);
  }
  const columns: AdminColumn<AdminListing>[] = [
    {
      key: 'listing',
      label: 'Tin đăng',
      className: 'w-[34%]',
      render: (l) => (
        <div className="flex items-center gap-3">
          <Image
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
          {['pending', 'changes_requested'].includes(l.status) ? 'Kiểm tra' : 'Xem chi tiết'}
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
          className="admin-link"
          onClick={() => {
            reset();
            notify({
              tone: 'info',
              message: 'Đã làm mới bộ lọc hàng đợi mẫu. Các quyết định trong phiên vẫn được giữ.',
            });
          }}
        >
          <RotateCcw size={14} />
          Làm mới hàng đợi
        </button>
      </div>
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
            ['approved', CircleCheck, 'Đã phê duyệt và xuất bản'],
            ['rejected', CircleX, 'Bị từ chối kiểm duyệt'],
          ] as const
        ).map(([state, icon, note]) => (
          <StatCard
            key={state}
            label={MODERATION_LABELS[state]}
            value={queue.filter((l) => l.status === state).length}
            icon={icon}
            note={note}
            active={status === state}
            onClick={() => {
              setStatus(state);
              paging.setPage(1);
            }}
          />
        ))}
      </div>
      <section aria-label="Bộ lọc kiểm duyệt" className="admin-panel p-4">
        <div className="flex flex-wrap gap-2">
          <div className="relative min-w-52 flex-1">
            <Search size={16} className="absolute top-3.5 left-3 text-muted" />
            <input
              aria-label="Tìm tin kiểm duyệt"
              className="admin-input !pl-9"
              placeholder="Tìm Listing ID, tiêu đề hoặc chủ nhà…"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                paging.setPage(1);
              }}
            />
          </div>
          <select
            aria-label="Lọc trạng thái kiểm duyệt"
            className="admin-input sm:!w-40"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              paging.setPage(1);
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
              paging.setPage(1);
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
              paging.setPage(1);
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
          {filtered.length} tin · {filtered.filter((l) => l.status === 'pending').length} tin đang
          chờ duyệt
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
