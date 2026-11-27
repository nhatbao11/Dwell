'use client';
import Link from 'next/link';
import Image from 'next/image';
import { useState } from 'react';
import { Bookmark, MessageCircle, CalendarDays, Search } from '@/components/ui/icons';
import { UserRole } from '@dwell/types';
import { EmptyState } from '@/components/ui/EmptyState';
import { useAdmin } from './AdminProvider';
import {
  AdminDialog,
  Badge,
  DataTable,
  DetailRows,
  Panel,
  Pagination,
  StatCard,
  usePage,
  type AdminColumn,
} from './AdminUI';
import { adminDate, adminMoney } from '../config';
import { publicAreaLabel } from '@/lib/location-label';
import type { AdminSearch, AdminUser } from '../types';

export function UserRentalActivity({ user }: { user: AdminUser }) {
  const { rentals, conversations, appointments } = useAdmin();
  const [budget, setBudget] = useState('all');
  const [searchType, setSearchType] = useState('all');
  const [detail, setDetail] = useState<AdminSearch | null>(null);
  const saved = rentals.filter((r) => user.savedRoomIds.includes(r.id));
  const filtered = saved.filter(
    (r) =>
      budget === 'all' ||
      (r.basePriceMonthly !== null &&
        (budget === 'under' ? r.basePriceMonthly < 6000000 : r.basePriceMonthly >= 6000000)),
  );
  const paging = usePage(filtered, 5);
  const searches = user.searches.filter((s) => searchType === 'all' || s.type.includes(searchType));
  const threads = conversations.filter((c) => c.userId === user.id || c.otherUserId === user.id);
  const latest = user.searches[0];
  if (!user.roles.includes(UserRole.TENANT))
    return (
      <EmptyState
        title="Tài khoản chưa có vai trò đi thuê"
        description="Hoạt động đi thuê sẽ hiển thị khi người dùng bắt đầu tìm hoặc thuê nhà."
      />
    );
  const columns: AdminColumn<(typeof saved)[number]>[] = [
    {
      key: 'room',
      label: 'Căn nhà',
      className: 'w-[38%]',
      render: (r) => (
        <div className="flex items-center gap-3">
          <Image
            src={r.image.src}
            alt={r.image.alt}
            width={48}
            height={36}
            className="h-9 w-12 shrink-0 rounded object-cover"
          />
          <div>
            <p className="font-medium">{r.title}</p>
            <p className="text-xs text-muted">
              {r.typeLabel} · {r.areaSqm} m²
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'area',
      label: 'Khu vực',
      render: (r) => <span>{publicAreaLabel(r.property)}</span>,
    },
    {
      key: 'price',
      label: 'Giá thuê',
      render: (r) => <span className="font-medium">{adminMoney(r.basePriceMonthly)}/tháng</span>,
    },
    {
      key: 'date',
      label: 'Ngày lưu',
      render: (r) =>
        adminDate(
          user.searches[saved.findIndex((v) => v.id === r.id) % Math.max(1, user.searches.length)]
            ?.createdAt || user.joinedAt,
        ),
    },
    {
      key: 'status',
      label: 'Trạng thái',
      render: () => <Badge tone="success">Đang hiển thị</Badge>,
    },
    {
      key: 'action',
      label: 'Thao tác',
      className: 'text-right',
      render: (r) => (
        <Link href={`/rooms/${r.id}`} className="admin-link whitespace-nowrap">
          Xem tin
        </Link>
      ),
    },
  ];
  const searchColumns: AdminColumn<AdminSearch>[] = [
    { key: 'date', label: 'Thời gian', render: (s) => adminDate(s.createdAt, true) },
    { key: 'area', label: 'Khu vực', render: (s) => s.area },
    { key: 'budget', label: 'Ngân sách', render: (s) => s.budget },
    { key: 'type', label: 'Loại hình', render: (s) => s.type },
    {
      key: 'filters',
      label: 'Bộ lọc khác',
      render: (s) => <span className="text-muted">+{s.filters.length} bộ lọc</span>,
    },
    {
      key: 'action',
      label: 'Thao tác',
      render: (s) => (
        <button type="button" className="admin-link whitespace-nowrap" onClick={() => setDetail(s)}>
          Xem chi tiết
        </button>
      ),
    },
  ];
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard
          label="Tin đã lưu"
          value={saved.length}
          note="Danh sách bên dưới"
          icon={Bookmark}
        />
        <StatCard
          label="Căn đã liên hệ"
          value={
            new Set(
              threads
                .filter((t) =>
                  t.userId === user.id ? t.role === UserRole.TENANT : t.role === UserRole.LANDLORD,
                )
                .map((t) => t.listingId),
            ).size
          }
          icon={MessageCircle}
        />
        <StatCard
          label="Lịch xem phòng"
          value={appointments.filter((a) => threads.some((t) => t.id === a.conversationId)).length}
          icon={CalendarDays}
        />
        <StatCard
          label="Lượt tìm kiếm"
          value={user.searches.length}
          note="Lịch sử được ghi nhận trong mẫu"
          icon={Search}
        />
      </div>
      {latest && (
        <Panel
          title="Tiêu chí tìm nhà gần đây"
          description="Tổng hợp từ lượt tìm kiếm gần nhất được ghi nhận."
          action={
            <a className="admin-link text-sm" href="#search-history">
              Xem lượt tìm kiếm →
            </a>
          }
        >
          <dl className="grid gap-5 p-5 sm:grid-cols-3">
            {[
              ['Khu vực tìm kiếm', latest.area],
              ['Khoảng ngân sách', latest.budget + ' /tháng'],
              ['Loại hình nhà', latest.type],
              ['Diện tích mong muốn', 'Từ 28 m²'],
              ['Tiện ích đã chọn', 'Máy lạnh, Internet'],
              ['Thời điểm tìm kiếm', adminDate(latest.createdAt, true)],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="text-xs text-muted">{label}</dt>
                <dd className="mt-1 text-sm font-medium">{value}</dd>
              </div>
            ))}
          </dl>
        </Panel>
      )}
      <Panel
        title="Tin đã lưu"
        description="Những căn nhà người dùng đã lưu để xem lại."
        action={
          <select
            aria-label="Lọc ngân sách tin đã lưu"
            className="admin-input !w-40"
            value={budget}
            onChange={(e) => {
              setBudget(e.target.value);
              paging.setPage(1);
            }}
          >
            <option value="all">Tất cả</option>
            <option value="under">Dưới 6 triệu</option>
            <option value="over">Từ 6 triệu</option>
          </select>
        }
      >
        <DataTable rows={paging.rows} columns={columns} rowKey={(r) => r.id} />
        <Pagination {...paging} onChange={paging.setPage} noun="tin" />
      </Panel>
      <Panel
        id="search-history"
        title="Lịch sử tìm kiếm"
        description="Các lượt tìm kiếm được ghi nhận khi người dùng sử dụng DWELL."
        action={
          <select
            aria-label="Lọc loại hình tìm kiếm"
            className="admin-input !w-40"
            value={searchType}
            onChange={(e) => setSearchType(e.target.value)}
          >
            <option value="all">Tất cả</option>
            <option>Studio</option>
            <option>Phòng trọ</option>
            <option>Căn hộ</option>
          </select>
        }
      >
        <DataTable rows={searches} columns={searchColumns} rowKey={(s) => s.id} />
      </Panel>
      {detail && (
        <AdminDialog open onClose={() => setDetail(null)} title="Chi tiết lượt tìm kiếm">
          <DetailRows
            rows={[
              ['Thời gian', adminDate(detail.createdAt, true)],
              ['Khu vực', detail.area],
              ['Ngân sách', detail.budget],
              ['Loại hình', detail.type],
              ['Bộ lọc khác', detail.filters.join(' · ')],
            ]}
          />
          <Link href={detail.href} className="admin-button mt-5" onClick={() => setDetail(null)}>
            Mở tìm kiếm với khu vực này
          </Link>
        </AdminDialog>
      )}
    </div>
  );
}
