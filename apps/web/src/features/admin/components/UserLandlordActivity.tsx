'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { Files, Eye, Clock3, Pencil } from '@/components/ui/icons';
import { UserRole } from '@dwell/types';
import { EmptyState } from '@/components/ui/EmptyState';
import { useAdmin } from './AdminProvider';
import {
  DataTable,
  ListingBadge,
  Panel,
  Pagination,
  StatCard,
  usePage,
  type AdminColumn,
} from './AdminUI';
import { ListingHistory } from './ListingHistory';
import { MODERATION_LABELS, adminDate, adminMoney } from '../config';
import type { AdminListing, AdminUser } from '../types';
export function UserLandlordActivity({ user }: { user: AdminUser }) {
  const { listings } = useAdmin();
  const [filter, setFilter] = useState('all');
  const [history, setHistory] = useState<string | null>(null);
  const owned = listings.filter((l) => l.ownerId === user.id);
  const filtered = owned.filter((l) => filter === 'all' || l.status === filter);
  const paging = usePage(filtered, 5);
  if (!user.roles.includes(UserRole.LANDLORD))
    return (
      <EmptyState
        title="Tài khoản chưa có vai trò cho thuê"
        description="Tin đăng và quyền lợi đăng tin sẽ hiển thị khi người dùng tham gia cho thuê."
      />
    );
  const used = owned.filter((l) => ['approved', 'expired'].includes(l.status)).length;
  const columns: AdminColumn<AdminListing>[] = [
    {
      key: 'listing',
      label: 'Tin đăng',
      className: 'w-[45%]',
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
            <p className="font-medium">{l.title}</p>
            <p className="text-xs text-muted">{l.id}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'price',
      label: 'Giá thuê',
      render: (l) => <span className="font-medium">{adminMoney(l.basePriceMonthly)}/tháng</span>,
    },
    { key: 'date', label: 'Ngày gửi', render: (l) => adminDate(l.submittedAt) },
    {
      key: 'status',
      label: 'Trạng thái',
      render: (l) => <ListingBadge value={l.status} published />,
    },
    {
      key: 'action',
      label: 'Thao tác',
      render: (l) => (
        <div className="flex justify-end gap-3 whitespace-nowrap">
          <Link href={`/admin/moderation/${l.id}`} className="admin-link">
            Xem tin
          </Link>
          <button type="button" onClick={() => setHistory(l.id)} className="admin-link">
            Xem lịch sử duyệt
          </button>
        </div>
      ),
    },
  ];
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard label="Tổng tin đăng" value={owned.length} icon={Files} />
        <StatCard
          label="Đang hiển thị"
          value={owned.filter((l) => l.status === 'approved').length}
          icon={Eye}
        />
        <StatCard
          label="Chờ duyệt"
          value={owned.filter((l) => l.status === 'pending').length}
          icon={Clock3}
        />
        <StatCard
          label="Cần chỉnh sửa"
          value={owned.filter((l) => l.status === 'changes_requested').length}
          icon={Pencil}
        />
      </div>
      <Panel
        title="Quyền lợi đăng tin"
        description="Thông tin lượt đăng và quyền lợi hiện có của tài khoản."
        footer="Lượt chỉ được trừ khi tin được duyệt và công khai; tin đang chờ duyệt chưa tính là lượt đã dùng. Mỗi tin hiển thị 30 ngày kể từ khi công khai."
      >
        <dl className="grid gap-5 p-5 sm:grid-cols-3">
          {[
            ['Gói đăng tin hiện tại', '3 lượt miễn phí'],
            ['Lượt đăng miễn phí ban đầu', '3 lượt'],
            ['Lượt đăng đã sử dụng', `${used} lượt`],
            ['Lượt đăng còn lại', `${Math.max(0, 3 - used)} lượt`],
            ['Thời hạn gói', 'Không giới hạn'],
          ].map(([label, value]) => (
            <div key={label}>
              <dt className="text-xs text-muted">{label}</dt>
              <dd className="mt-1 text-sm">{value}</dd>
            </div>
          ))}
        </dl>
      </Panel>
      <Panel
        title="Danh sách tin đăng"
        description="Các tin đăng được tạo bởi người dùng trong vai trò bên cho thuê."
        action={
          <select
            aria-label="Lọc tin đăng của người dùng"
            className="admin-input !w-40"
            value={filter}
            onChange={(e) => {
              setFilter(e.target.value);
              paging.setPage(1);
            }}
          >
            <option value="all">Tất cả</option>
            {Object.entries(MODERATION_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        }
        footer="Phê duyệt và từ chối tin thực hiện trong trang kiểm duyệt chi tiết."
      >
        <DataTable rows={paging.rows} columns={columns} rowKey={(l) => l.id} />
        <Pagination {...paging} onChange={paging.setPage} noun="tin" />
      </Panel>
      {history && <ListingHistory listingId={history} onClose={() => setHistory(null)} />}
    </div>
  );
}
