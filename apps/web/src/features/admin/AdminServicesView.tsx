'use client';
import Link from 'next/link';
import { useState } from 'react';
import { Boxes, CircleCheck, CirclePause, FileCheck, Plus } from '@/components/ui/icons';
import { useToast } from '@/components/providers/ToastProvider';
import { useAdmin } from './components/AdminProvider';
import { useOperations } from './components/OperationsProvider';
import {
  AdminDialog,
  DataTable,
  DetailRows,
  Panel,
  Pagination,
  StatCard,
  usePage,
} from './components/AdminUI';
import { OperationHeader, FilterSelect, SearchBox, StateBadge } from './components/OperationsUI';
import { AUDIENCES, BENEFITS, PACKAGE_STATES, packageChecks } from './operations-config';
import { adminDate, adminMoney, normalizeSearch } from './config';
import type { ServicePackage, Subscription } from './operations-types';
export function AdminServicesView() {
  const { packages, subscriptions, setPackageStatus, savePackage } = useOperations();
  const { users } = useAdmin();
  const { notify } = useToast();
  const [query, setQuery] = useState(''),
    [audience, setAudience] = useState('all'),
    [status, setStatus] = useState('all');
  const [subQuery, setSubQuery] = useState(''),
    [subStatus, setSubStatus] = useState('all'),
    [selected, setSelected] = useState<Subscription | null>(null),
    [change, setChange] = useState<ServicePackage | null>(null);
  const filtered = packages.filter(
    (p) =>
      (status === 'all' || p.status === status) &&
      (audience === 'all' || p.audience === audience) &&
      normalizeSearch(`${p.id} ${p.name} ${p.reference}`).includes(normalizeSearch(query)),
  );
  const page = usePage(filtered, 10);
  const subs = usePage(
    subscriptions.filter(
      (s) =>
        (subStatus === 'all' || s.status === subStatus) &&
        normalizeSearch(
          `${s.id} ${s.userId} ${users.find((u) => u.id === s.userId)?.fullName} ${s.packageName}`,
        ).includes(normalizeSearch(subQuery)),
    ),
    10,
  );
  function reset() {
    setQuery('');
    setAudience('all');
    setStatus('all');
    page.setPage(1);
  }
  return (
    <div className="space-y-4">
      <OperationHeader
        title="Dịch vụ"
        description="Quản lý gói dịch vụ và quyền lợi dành cho người dùng DWELL."
        action={
          <Link className="admin-button admin-button-primary" href="/admin/services/new">
            <Plus size={16} />
            Tạo gói dịch vụ
          </Link>
        }
      />
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {[
          ['Tổng gói dịch vụ', packages.length, Boxes],
          ['Đang cung cấp', packages.filter((p) => p.status === 'active').length, CircleCheck],
          ['Ngừng cung cấp', packages.filter((p) => p.status === 'stopped').length, CirclePause],
          [
            'Đăng ký hiệu lực',
            subscriptions.filter((s) => s.status === 'active').length,
            FileCheck,
          ],
        ].map(([label, value, icon]) => (
          <StatCard
            key={String(label)}
            label={String(label)}
            value={Number(value)}
            icon={icon as typeof Boxes}
          />
        ))}
      </div>
      <Panel
        title="Danh sách gói dịch vụ"
        description="Quản lý thông tin, giá bán, quyền lợi và trạng thái các gói dịch vụ."
        action={<span className="text-xs text-muted">{packages.length} gói dịch vụ</span>}
        footer="Gói đã có người đăng ký giữ nguyên giá và quyền lợi đã cấp. Bạn có thể tạo bản sao để thiết lập ưu đãi mới."
      >
        <div className="flex flex-wrap gap-2 border-b border-border p-4">
          <SearchBox
            value={query}
            onChange={(v) => {
              setQuery(v);
              page.setPage(1);
            }}
            placeholder="Tìm mã gói hoặc tên gói..."
          />
          <FilterSelect
            label="Đối tượng gói"
            value={audience}
            onChange={(v) => {
              setAudience(v);
              page.setPage(1);
            }}
            options={AUDIENCES}
            all="Tất cả đối tượng"
          />
          <FilterSelect
            label="Trạng thái gói"
            value={status}
            onChange={(v) => {
              setStatus(v);
              page.setPage(1);
            }}
            options={PACKAGE_STATES}
            all="Tất cả trạng thái"
          />
          <button className="admin-link" onClick={reset}>
            Xóa bộ lọc
          </button>
        </div>
        <DataTable
          rows={page.rows}
          rowKey={(p) => p.id}
          columns={[
            {
              key: 'name',
              label: 'Gói dịch vụ',
              render: (p) => (
                <>
                  <Link href={`/admin/services/${p.id}`} className="font-medium hover:underline">
                    {p.name}
                  </Link>
                  {p.once && <span className="ml-2 text-xs text-warning">Cấp một lần</span>}
                  <p className="mt-1 text-xs text-muted">
                    {p.id} · {p.reference}
                  </p>
                </>
              ),
            },
            {
              key: 'audience',
              label: 'Đối tượng',
              render: (p) => (
                <>
                  {AUDIENCES[p.audience]}
                  <p className="text-xs text-muted">{p.group}</p>
                </>
              ),
            },
            {
              key: 'price',
              label: 'Giá bán',
              render: (p) => (
                <>
                  {p.free ? 'Miễn phí' : adminMoney(p.price)}
                  <p className="text-xs text-muted">
                    {p.duration ? `${p.duration} ngày` : 'Không thời hạn'}
                  </p>
                </>
              ),
            },
            {
              key: 'benefits',
              label: 'Quyền lợi chính',
              render: (p) => (
                <span className="block max-w-60">
                  {p.benefits
                    .map(
                      (b) =>
                        `${b.quantity} ${BENEFITS[b.kind].toLowerCase()}${['listing', 'featured'].includes(b.kind) ? ` · ${b.days} ngày` : ''}`,
                    )
                    .join(' · ')}
                </span>
              ),
            },
            {
              key: 'state',
              label: 'Trạng thái',
              render: (p) => <StateBadge value={p.status} labels={PACKAGE_STATES} />,
            },
            {
              key: 'action',
              label: 'Thao tác',
              render: (p) => (
                <div className="flex flex-wrap gap-2">
                  <Link href={`/admin/services/${p.id}`} className="admin-link">
                    Chi tiết
                  </Link>
                  <button className="admin-link" onClick={() => setChange(p)}>
                    {p.status === 'active' ? 'Ngừng' : 'Công bố'}
                  </button>
                  <button
                    className="admin-link"
                    onClick={() => {
                      const id = savePackage({
                        ...p,
                        id: '',
                        name: `${p.name} (bản sao)`,
                        status: 'draft',
                      });
                      if (id) notify({ message: 'Đã tạo bản sao nháp trong danh mục.' });
                    }}
                  >
                    Nhân bản
                  </button>
                </div>
              ),
            },
          ]}
        />
        <Pagination {...page} onChange={page.setPage} noun="gói dịch vụ" />
      </Panel>
      <Panel
        title="Danh sách đăng ký dịch vụ"
        description="Theo dõi các gói đã cấp; quyền lợi hiển thị theo bản chụp tại thời điểm đăng ký."
        action={<span className="text-xs text-muted">{subscriptions.length} đăng ký</span>}
        footer="Trang này không tạo đăng ký, không kích hoạt gói hay cấp lượt thay người dùng."
      >
        <div className="flex flex-wrap gap-2 border-b border-border p-4">
          <SearchBox
            value={subQuery}
            onChange={(v) => {
              setSubQuery(v);
              subs.setPage(1);
            }}
            placeholder="Tìm Subscription ID, User ID hoặc tên gói..."
          />
          <FilterSelect
            label="Trạng thái đăng ký"
            value={subStatus}
            onChange={(v) => {
              setSubStatus(v);
              subs.setPage(1);
            }}
            options={{ active: 'Đang hiệu lực', pending: 'Chờ kích hoạt', expired: 'Hết hạn' }}
            all="Tất cả trạng thái"
          />
          <button
            className="admin-link"
            onClick={() => {
              setSubQuery('');
              setSubStatus('all');
              subs.setPage(1);
            }}
          >
            Xóa bộ lọc
          </button>
        </div>
        <DataTable
          rows={subs.rows}
          rowKey={(s) => s.id}
          columns={[
            {
              key: 'id',
              label: 'Đăng ký',
              render: (s) => (
                <>
                  {s.id}
                  <p className="text-xs text-muted">{adminDate(s.createdAt)}</p>
                </>
              ),
            },
            {
              key: 'user',
              label: 'Người dùng',
              render: (s) => (
                <Link href={`/admin/users/${s.userId}`}>
                  {users.find((u) => u.id === s.userId)?.fullName}
                  <p className="text-xs text-muted">{s.userId}</p>
                </Link>
              ),
            },
            {
              key: 'package',
              label: 'Gói dịch vụ',
              render: (s) => (
                <>
                  {s.packageName}
                  <p className="text-xs text-muted">{s.packageId}</p>
                </>
              ),
            },
            {
              key: 'dates',
              label: 'Ngày hiệu lực',
              render: (s) => (
                <>
                  {s.startsAt ? adminDate(s.startsAt) : 'Chưa kích hoạt'}
                  <p className="text-xs text-muted">
                    {s.endsAt ? `Đến ${adminDate(s.endsAt)}` : 'Chưa có ngày hết hạn'}
                  </p>
                </>
              ),
            },
            {
              key: 'remaining',
              label: 'Quyền lợi còn lại',
              render: (s) =>
                `${s.remaining}/${s.benefits[0].quantity} ${BENEFITS[s.benefits[0].kind].toLowerCase()}`,
            },
            {
              key: 'status',
              label: 'Trạng thái',
              render: (s) => (
                <StateBadge
                  value={s.status}
                  labels={{ active: 'Đang hiệu lực', pending: 'Chờ kích hoạt', expired: 'Hết hạn' }}
                />
              ),
            },
            {
              key: 'action',
              label: 'Thao tác',
              render: (s) => (
                <button className="admin-link" onClick={() => setSelected(s)}>
                  Xem chi tiết
                </button>
              ),
            },
          ]}
        />
        <Pagination {...subs} onChange={subs.setPage} noun="đăng ký" />
      </Panel>
      {selected && (
        <AdminDialog open title={`Đăng ký ${selected.id}`} onClose={() => setSelected(null)}>
          <DetailRows
            rows={[
              ['Gói tại thời điểm đăng ký', selected.packageName],
              ['Người dùng', selected.userId],
              ['Giá tại thời điểm đăng ký', adminMoney(selected.price)],
              ['Ngày tạo', adminDate(selected.createdAt, true)],
              [
                'Trạng thái',
                selected.status === 'active'
                  ? 'Đang hiệu lực'
                  : selected.status === 'pending'
                    ? 'Chờ kích hoạt'
                    : 'Hết hạn',
              ],
              [
                'Quyền lợi đã cấp',
                selected.benefits.map((b) => `${b.quantity} ${BENEFITS[b.kind]}`).join(' · '),
              ],
              ['Còn lại', String(selected.remaining)],
            ]}
          />
        </AdminDialog>
      )}
      {change && (
        <AdminDialog
          open
          title={change.status === 'active' ? 'Ngừng cung cấp gói' : 'Công bố gói dịch vụ'}
          onClose={() => setChange(null)}
        >
          <p className="text-sm leading-6">
            {change.name}. Thay đổi chỉ áp dụng cho danh mục mẫu. Các đăng ký hiện có giữ nguyên
            quyền lợi.
          </p>
          <div className="mt-5 flex justify-end gap-2">
            <button className="admin-button" onClick={() => setChange(null)}>
              Hủy
            </button>
            <button
              className="admin-button admin-button-primary"
              onClick={() => {
                if (
                  change.status !== 'active' &&
                  packageChecks(change).some(([, valid]) => !valid)
                ) {
                  notify({
                    message: 'Mở chi tiết để bổ sung cấu hình trước khi công bố.',
                    tone: 'warning',
                  });
                  setChange(null);
                  return;
                }
                setPackageStatus(change.id, change.status === 'active' ? 'stopped' : 'active');
                setChange(null);
                notify({ message: 'Đã cập nhật danh mục mẫu.' });
              }}
            >
              Xác nhận
            </button>
          </div>
        </AdminDialog>
      )}
    </div>
  );
}
