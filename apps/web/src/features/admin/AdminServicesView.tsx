'use client';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import {
  Boxes,
  CircleCheck,
  CirclePause,
  Copy,
  Eye,
  FileCheck,
  Gift,
  Plus,
  RotateCcw,
} from '@/components/ui/icons';
import { Alert } from '@/components/ui/Alert';
import { EmptyState } from '@/components/ui/EmptyState';
import { useToast } from '@/components/providers/ToastProvider';
import { useAdmin } from './components/AdminProvider';
import { useOperations } from './components/OperationsProvider';
import {
  AdminDialog,
  Badge,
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

const STATUS_TABS: { value: string; label: string }[] = [
  { value: 'all', label: 'Tất cả' },
  { value: 'active', label: 'Đang cung cấp' },
  { value: 'draft', label: 'Bản nháp' },
  { value: 'stopped', label: 'Ngừng cung cấp' },
];

const SUB_STATUS_LABELS: Record<string, string> = {
  active: 'Đang hiệu lực',
  pending: 'Chờ kích hoạt',
  expired: 'Hết hạn',
};

export function AdminServicesView() {
  const {
    packages,
    subscriptions,
    serviceUsers,
    servicesLoading,
    servicesError,
    refreshServices,
    setPackageStatus,
    savePackage,
    grantSubscription,
  } = useOperations();
  const { users } = useAdmin();
  const { notify } = useToast();

  const [query, setQuery] = useState('');
  const [audience, setAudience] = useState('all');
  const [status, setStatus] = useState('all');

  const [subQuery, setSubQuery] = useState('');
  const [subStatus, setSubStatus] = useState('all');
  const [selected, setSelected] = useState<Subscription | null>(null);
  const [change, setChange] = useState<ServicePackage | null>(null);
  const [busyPkgId, setBusyPkgId] = useState<string | null>(null);

  // Grant subscription modal state
  const [grantOpen, setGrantOpen] = useState(false);
  const [grantUserId, setGrantUserId] = useState('');
  const [grantPackageId, setGrantPackageId] = useState('');
  const [grantNote, setGrantNote] = useState('');
  const [grantBusy, setGrantBusy] = useState(false);
  const [grantError, setGrantError] = useState('');

  const availableUsers = useMemo(() => {
    const map = new Map<string, { id: string; fullName: string; email: string; phone: string }>();
    for (const u of serviceUsers) {
      map.set(u.id, { id: u.id, fullName: u.fullName, email: u.email, phone: u.phone });
    }
    for (const u of users) {
      if (!map.has(u.id)) {
        map.set(u.id, { id: u.id, fullName: u.fullName, email: u.email, phone: u.phone });
      }
    }
    return Array.from(map.values());
  }, [serviceUsers, users]);

  const activePackages = useMemo(() => packages.filter((p) => p.status === 'active'), [packages]);

  const subCountByPkg = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const s of subscriptions) {
      counts[s.packageId] = (counts[s.packageId] ?? 0) + 1;
    }
    return counts;
  }, [subscriptions]);

  function resolveUserName(s: Subscription) {
    return (
      s.userName || availableUsers.find((u) => u.id === s.userId)?.fullName || 'Người dùng DWELL'
    );
  }

  function resolveUserContact(s: Subscription) {
    const u = availableUsers.find((item) => item.id === s.userId);
    return s.userEmail || u?.email || s.userPhone || u?.phone || s.userId;
  }

  const filtered = packages.filter(
    (p) =>
      (status === 'all' || p.status === status) &&
      (audience === 'all' || p.audience === audience) &&
      normalizeSearch(`${p.id} ${p.name} ${p.reference} ${p.group}`).includes(
        normalizeSearch(query),
      ),
  );
  const page = usePage(filtered, 10);

  const filteredSubs = subscriptions.filter(
    (s) =>
      (subStatus === 'all' || s.status === subStatus) &&
      normalizeSearch(
        `${s.id} ${s.userId} ${resolveUserName(s)} ${resolveUserContact(s)} ${s.packageName} ${s.packageId}`,
      ).includes(normalizeSearch(subQuery)),
  );
  const subs = usePage(filteredSubs, 10);

  const activeCount = packages.filter((p) => p.status === 'active').length;
  const draftCount = packages.filter((p) => p.status === 'draft').length;
  const stoppedCount = packages.filter((p) => p.status === 'stopped').length;
  const activeSubCount = subscriptions.filter((s) => s.status === 'active').length;

  function reset() {
    setQuery('');
    setAudience('all');
    setStatus('all');
    page.setPage(1);
  }

  async function handleDuplicate(p: ServicePackage) {
    setBusyPkgId(p.id);
    try {
      const id = await savePackage({
        ...p,
        id: '',
        name: `${p.name} (bản sao)`,
        status: 'draft',
      });
      if (id) {
        notify({
          tone: 'success',
          message: 'Đã tạo bản sao nháp.',
        });
      }
    } finally {
      setBusyPkgId(null);
    }
  }

  function openGrantModal(defaultPkgId?: string) {
    const firstPkg = defaultPkgId || activePackages[0]?.id || '';
    const firstUser = availableUsers[0]?.id || '';
    setGrantPackageId(firstPkg);
    setGrantUserId(firstUser);
    setGrantNote('');
    setGrantError('');
    setGrantOpen(true);
  }

  const selectedGrantPkg = activePackages.find((p) => p.id === grantPackageId);

  return (
    <div className="space-y-4 sm:space-y-5">
      <OperationHeader
        title="Dịch vụ"
        description="Quản lý gói dịch vụ, bảng giá, quyền lợi đăng tin và theo dõi hạn mức người dùng trên DWELL."
        refreshing={servicesLoading}
        onRefresh={() => {
          void refreshServices().then(() => {
            notify({ tone: 'info', message: 'Đã đồng bộ gói dịch vụ.' });
          });
        }}
        action={
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <button
              type="button"
              onClick={() => openGrantModal()}
              className="admin-button flex-1 sm:flex-initial"
            >
              <Gift size={15} />
              <span>Cấp gói cho người dùng</span>
            </button>
            <Link
              className="admin-button admin-button-primary flex-1 sm:flex-initial"
              href="/admin/services/new"
            >
              <Plus size={16} />
              <span>Tạo gói dịch vụ</span>
            </Link>
          </div>
        }
      />

      {servicesError && <Alert tone="warning">{servicesError}</Alert>}

      <div className="grid grid-cols-2 gap-2.5 sm:gap-3 xl:grid-cols-4">
        <StatCard
          label="Tổng gói dịch vụ"
          value={packages.length}
          icon={Boxes}
          note={`${packages.filter((p) => p.audience === 'landlord').length} gói chủ trọ · ${packages.filter((p) => p.audience === 'tenant').length} gói người thuê`}
          active={status === 'all'}
          onClick={() => {
            setStatus('all');
            page.setPage(1);
          }}
        />
        <StatCard
          label="Đang cung cấp"
          value={activeCount}
          icon={CircleCheck}
          note="Đang mở áp dụng trên hệ thống"
          active={status === 'active'}
          onClick={() => {
            setStatus(status === 'active' ? 'all' : 'active');
            page.setPage(1);
          }}
        />
        <StatCard
          label="Ngừng cung cấp"
          value={stoppedCount}
          icon={CirclePause}
          note={`${draftCount} gói đang ở trạng thái bản nháp`}
          active={status === 'stopped'}
          onClick={() => {
            setStatus(status === 'stopped' ? 'all' : 'stopped');
            page.setPage(1);
          }}
        />
        <StatCard
          label="Đăng ký hiệu lực"
          value={activeSubCount}
          icon={FileCheck}
          note={`Trên tổng ${subscriptions.length} bản ghi quyền lợi`}
          onClick={() => {
            document
              .getElementById('danh-sach-dang-ky')
              ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }}
        />
      </div>

      <Panel
        title="Danh sách gói dịch vụ"
        description="Quản lý thông tin, giá bán, quyền lợi và trạng thái cung cấp của các gói dịch vụ."
        action={
          <span className="rounded-md bg-surface px-2.5 py-1 text-xs font-medium tabular-nums text-navy">
            {filtered.length} / {packages.length} gói dịch vụ
          </span>
        }
        footer="Gói đã có người đăng ký giữ nguyên giá và quyền lợi đã cấp. Bạn có thể tạo bản sao để thiết lập ưu đãi mới."
      >
        {/* Quick status tabs */}
        <div
          role="group"
          aria-label="Lọc nhanh trạng thái gói dịch vụ"
          className="quick-areas flex gap-1 overflow-x-auto border-b border-border bg-slate-50/50 px-3 pt-2 sm:px-4"
        >
          {STATUS_TABS.map((tab) => {
            const isTabActive = status === tab.value;
            const count =
              tab.value === 'all'
                ? packages.length
                : packages.filter((p) => p.status === tab.value).length;
            return (
              <button
                key={tab.value}
                type="button"
                aria-pressed={isTabActive}
                onClick={() => {
                  setStatus(tab.value);
                  page.setPage(1);
                }}
                className={`relative flex min-h-9 shrink-0 items-center gap-1.5 px-2.5 pb-2 text-xs transition-colors sm:min-h-10 sm:px-3 sm:text-[13px] ${
                  isTabActive
                    ? 'font-semibold text-navy after:absolute after:inset-x-2 after:bottom-0 after:h-0.5 after:rounded-full after:bg-gold'
                    : 'text-muted hover:text-navy'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`rounded-md px-1.5 py-0.5 text-[11px] tabular-nums ${
                    isTabActive ? 'bg-info-soft text-navy' : 'bg-white text-muted'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Search & Filter bar */}
        <div className="flex flex-wrap items-center gap-2 border-b border-border p-3.5 sm:p-4">
          <SearchBox
            value={query}
            onChange={(v) => {
              setQuery(v);
              page.setPage(1);
            }}
            placeholder="Tìm mã gói, tên gói hoặc mã tham chiếu..."
          />
          <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto">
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
          </div>
          <button type="button" className="admin-link text-xs sm:text-sm" onClick={reset}>
            <RotateCcw size={13} />
            Xóa bộ lọc
          </button>
        </div>

        {!page.rows.length ? (
          <div className="p-4">
            <EmptyState
              title="Chưa có gói dịch vụ phù hợp"
              description="Thử thay đổi từ khóa tìm kiếm, xóa bộ lọc hoặc tạo gói dịch vụ mới."
            />
          </div>
        ) : (
          <>
            {/* Mobile Package Cards (<768px) */}
            <div className="divide-y divide-border md:hidden">
              {page.rows.map((p) => {
                const subCount = subCountByPkg[p.id] ?? 0;
                const benefitSummary = p.benefits
                  .map(
                    (b) =>
                      `${b.quantity} ${BENEFITS[b.kind].toLowerCase()}${
                        ['listing', 'featured'].includes(b.kind) ? ` · ${b.days} ngày` : ''
                      }`,
                  )
                  .join(' · ');

                return (
                  <article key={p.id} className="space-y-3 p-3.5">
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Link
                            href={`/admin/services/${p.id}`}
                            className="text-[14.5px] font-semibold text-navy hover:underline"
                          >
                            {p.name}
                          </Link>
                          {p.badge && (
                            <span className="rounded bg-info-soft px-1.5 py-0.5 text-[11px] font-medium text-navy">
                              {p.badge}
                            </span>
                          )}
                          {p.once && (
                            <span className="rounded bg-warning-soft px-1.5 py-0.5 text-[11px] font-medium text-warning">
                              Cấp một lần
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs text-muted">
                          {p.id}
                          {p.reference ? ` · ${p.reference}` : ''} · {AUDIENCES[p.audience]}
                          {p.group ? ` (${p.group})` : ''}
                        </p>
                      </div>
                      <div className="shrink-0">
                        <StateBadge value={p.status} labels={PACKAGE_STATES} />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 rounded-lg bg-slate-50/80 p-2.5 text-xs">
                      <div>
                        <span className="text-[11px] text-muted">Giá bán & Thời hạn</span>
                        <p className="mt-0.5 font-semibold text-navy">
                          {p.free ? 'Miễn phí' : adminMoney(p.price)}
                          <span className="font-normal text-muted">
                            {' '}
                            · {p.duration ? `${p.duration} ngày` : 'Không thời hạn'}
                          </span>
                        </p>
                      </div>
                      <div>
                        <span className="text-[11px] text-muted">Quyền lợi chính</span>
                        <p className="mt-0.5 line-clamp-2 font-medium text-navy">
                          {benefitSummary || 'Chưa cấu hình'}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                      <span className="text-xs text-muted">
                        {subCount > 0 ? `${subCount} đăng ký đã cấp` : 'Chưa có đăng ký'}
                      </span>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Link
                          href={`/admin/services/${p.id}`}
                          className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-border bg-white px-2.5 text-xs font-medium text-navy hover:bg-surface"
                        >
                          <Eye size={13} />
                          Chi tiết
                        </Link>
                        <button
                          type="button"
                          onClick={() => setChange(p)}
                          className="inline-flex min-h-8 items-center rounded-lg border border-border bg-white px-2.5 text-xs font-medium text-navy hover:bg-surface"
                        >
                          {p.status === 'active' ? 'Ngừng' : 'Công bố'}
                        </button>
                        <button
                          type="button"
                          disabled={busyPkgId === p.id}
                          onClick={() => void handleDuplicate(p)}
                          className="inline-flex min-h-8 items-center gap-1 rounded-lg bg-surface px-2.5 text-xs font-medium text-navy hover:bg-info-soft disabled:opacity-50"
                        >
                          <Copy size={12} />
                          Nhân bản
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Desktop Package Table (>=768px) */}
            <div
              className="hidden overflow-x-auto md:block"
              tabIndex={0}
              role="region"
              aria-label="Bảng danh sách gói dịch vụ"
            >
              <table className="admin-table min-w-[860px]">
                <thead>
                  <tr>
                    <th scope="col">Gói dịch vụ</th>
                    <th scope="col">Đối tượng</th>
                    <th scope="col">Giá bán</th>
                    <th scope="col">Quyền lợi chính</th>
                    <th scope="col">Trạng thái</th>
                    <th scope="col">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {page.rows.map((p) => {
                    const subCount = subCountByPkg[p.id] ?? 0;
                    return (
                      <tr key={p.id}>
                        <td>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Link
                              href={`/admin/services/${p.id}`}
                              className="font-semibold text-navy hover:underline"
                            >
                              {p.name}
                            </Link>
                            {p.badge && (
                              <span className="rounded bg-info-soft px-1.5 py-0.5 text-[11px] font-medium text-navy">
                                {p.badge}
                              </span>
                            )}
                            {p.once && (
                              <span className="rounded bg-warning-soft px-1.5 py-0.5 text-[11px] font-medium text-warning">
                                Cấp một lần
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-xs text-muted">
                            {p.id} · {p.reference || 'Không mã tham chiếu'}
                            {subCount > 0 ? ` · ${subCount} đăng ký` : ''}
                          </p>
                        </td>
                        <td>
                          <span className="font-medium text-navy">{AUDIENCES[p.audience]}</span>
                          <p className="mt-0.5 text-xs text-muted">{p.group || 'Chưa phân nhóm'}</p>
                        </td>
                        <td>
                          <span className="font-semibold tabular-nums text-navy">
                            {p.free ? 'Miễn phí' : adminMoney(p.price)}
                          </span>
                          <p className="mt-0.5 text-xs text-muted">
                            {p.duration ? `${p.duration} ngày` : 'Không thời hạn'}
                          </p>
                        </td>
                        <td>
                          <span className="block max-w-64 text-xs leading-5 text-navy">
                            {p.benefits
                              .map(
                                (b) =>
                                  `${b.quantity} ${BENEFITS[b.kind].toLowerCase()}${
                                    ['listing', 'featured'].includes(b.kind)
                                      ? ` · ${b.days} ngày`
                                      : ''
                                  }`,
                              )
                              .join(' · ')}
                          </span>
                        </td>
                        <td>
                          <StateBadge value={p.status} labels={PACKAGE_STATES} />
                        </td>
                        <td>
                          <div className="flex flex-wrap items-center gap-2.5">
                            <Link href={`/admin/services/${p.id}`} className="admin-link">
                              Chi tiết
                            </Link>
                            <button
                              type="button"
                              className="admin-link"
                              onClick={() => setChange(p)}
                            >
                              {p.status === 'active' ? 'Ngừng' : 'Công bố'}
                            </button>
                            <button
                              type="button"
                              disabled={busyPkgId === p.id}
                              className="admin-link"
                              onClick={() => void handleDuplicate(p)}
                            >
                              Nhân bản
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
        <Pagination {...page} onChange={page.setPage} noun="gói dịch vụ" />
      </Panel>

      <Panel
        id="danh-sach-dang-ky"
        title="Danh sách đăng ký dịch vụ & hạn mức"
        description="Theo dõi các gói đã cấp và hạn mức lượt đăng thực tế của tài khoản trên hệ thống."
        action={
          <div className="flex items-center gap-2">
            <span className="rounded-md bg-surface px-2.5 py-1 text-xs font-medium tabular-nums text-navy">
              {filteredSubs.length} / {subscriptions.length} đăng ký
            </span>
          </div>
        }
        footer="Quyền lợi hiển thị theo bản chụp tại thời điểm cấp gói hoặc hạn mức lượt đăng hiện tại của tài khoản."
      >
        <div className="flex flex-wrap items-center gap-2 border-b border-border p-3.5 sm:p-4">
          <SearchBox
            value={subQuery}
            onChange={(v) => {
              setSubQuery(v);
              subs.setPage(1);
            }}
            placeholder="Tìm Subscription ID, tên người dùng, email hoặc tên gói..."
          />
          <FilterSelect
            label="Trạng thái đăng ký"
            value={subStatus}
            onChange={(v) => {
              setSubStatus(v);
              subs.setPage(1);
            }}
            options={SUB_STATUS_LABELS}
            all="Tất cả trạng thái"
          />
          <button
            type="button"
            className="admin-link text-xs sm:text-sm"
            onClick={() => {
              setSubQuery('');
              setSubStatus('all');
              subs.setPage(1);
            }}
          >
            <RotateCcw size={13} />
            Xóa bộ lọc
          </button>
        </div>

        {!subs.rows.length ? (
          <div className="p-4">
            <EmptyState
              title="Chưa có bản ghi đăng ký phù hợp"
              description="Thử thay đổi bộ lọc hoặc bấm Cấp gói cho người dùng để cấp quyền lợi mới."
            />
          </div>
        ) : (
          <>
            {/* Mobile Subscription Cards (<768px) */}
            <div className="divide-y divide-border md:hidden">
              {subs.rows.map((s) => {
                const primaryBenefit = s.benefits[0] ?? {
                  kind: 'listing' as const,
                  quantity: s.remaining,
                };
                const totalQty = Math.max(1, primaryBenefit.quantity || 1);
                const userName = resolveUserName(s);
                const userContact = resolveUserContact(s);

                return (
                  <article key={s.id} className="space-y-2.5 p-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <Link
                          href={`/admin/users/${s.userId}`}
                          className="text-sm font-semibold text-navy hover:underline"
                        >
                          {userName}
                        </Link>
                        <p className="truncate text-xs text-muted">{userContact}</p>
                      </div>
                      <StateBadge value={s.status} labels={SUB_STATUS_LABELS} />
                    </div>

                    <div className="grid grid-cols-2 gap-2 rounded-lg bg-slate-50/80 p-2.5 text-xs">
                      <div className="min-w-0">
                        <span className="text-[11px] text-muted">Gói dịch vụ</span>
                        <p className="mt-0.5 truncate font-medium text-navy">{s.packageName}</p>
                        <p className="text-[11px] text-muted">{s.packageId}</p>
                      </div>
                      <div>
                        <span className="text-[11px] text-muted">Quyền lợi còn lại</span>
                        <p className="mt-0.5 font-semibold tabular-nums text-navy">
                          {s.remaining}/{primaryBenefit.quantity}{' '}
                          {BENEFITS[primaryBenefit.kind]?.toLowerCase() ?? 'lượt'}
                        </p>
                        <progress
                          className="admin-progress mt-1"
                          value={Math.min(s.remaining, totalQty)}
                          max={totalQty}
                          aria-label="Quyền lợi còn lại"
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-0.5 text-xs">
                      <span className="text-muted">
                        {s.id} · {s.startsAt ? adminDate(s.startsAt) : 'Chưa kích hoạt'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelected(s)}
                        className="inline-flex min-h-8 items-center rounded-lg border border-border bg-white px-2.5 text-xs font-medium text-navy hover:bg-surface"
                      >
                        Xem chi tiết
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Desktop Subscription Table (>=768px) */}
            <div
              className="hidden overflow-x-auto md:block"
              tabIndex={0}
              role="region"
              aria-label="Bảng danh sách đăng ký dịch vụ"
            >
              <table className="admin-table min-w-[860px]">
                <thead>
                  <tr>
                    <th scope="col">Đăng ký</th>
                    <th scope="col">Người dùng</th>
                    <th scope="col">Gói dịch vụ</th>
                    <th scope="col">Ngày hiệu lực</th>
                    <th scope="col">Quyền lợi còn lại</th>
                    <th scope="col">Trạng thái</th>
                    <th scope="col">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {subs.rows.map((s) => {
                    const primaryBenefit = s.benefits[0] ?? {
                      kind: 'listing' as const,
                      quantity: s.remaining,
                    };
                    return (
                      <tr key={s.id}>
                        <td>
                          <span className="font-medium text-navy">{s.id}</span>
                          <p className="mt-0.5 text-xs text-muted">{adminDate(s.createdAt)}</p>
                        </td>
                        <td>
                          <Link
                            href={`/admin/users/${s.userId}`}
                            className="font-medium text-navy hover:underline"
                          >
                            {resolveUserName(s)}
                          </Link>
                          <p className="mt-0.5 text-xs text-muted">{resolveUserContact(s)}</p>
                        </td>
                        <td>
                          <span className="font-medium text-navy">{s.packageName}</span>
                          <p className="mt-0.5 text-xs text-muted">{s.packageId}</p>
                        </td>
                        <td>
                          <span>{s.startsAt ? adminDate(s.startsAt) : 'Chưa kích hoạt'}</span>
                          <p className="mt-0.5 text-xs text-muted">
                            {s.endsAt ? `Đến ${adminDate(s.endsAt)}` : 'Không giới hạn ngày'}
                          </p>
                        </td>
                        <td>
                          <span className="font-semibold tabular-nums text-navy">
                            {s.remaining}/{primaryBenefit.quantity}{' '}
                            {BENEFITS[primaryBenefit.kind]?.toLowerCase() ?? 'lượt'}
                          </span>
                        </td>
                        <td>
                          <StateBadge value={s.status} labels={SUB_STATUS_LABELS} />
                        </td>
                        <td>
                          <button
                            type="button"
                            className="admin-link"
                            onClick={() => setSelected(s)}
                          >
                            Xem chi tiết
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
        <Pagination {...subs} onChange={subs.setPage} noun="đăng ký" />
      </Panel>

      {/* Subscription Detail Dialog */}
      {selected && (
        <AdminDialog open title={`Đăng ký ${selected.id}`} onClose={() => setSelected(null)}>
          <DetailRows
            rows={[
              ['Mã đăng ký', selected.id],
              ['Gói tại thời điểm đăng ký', `${selected.packageName} (${selected.packageId})`],
              [
                'Người dùng',
                <Link
                  key="user-link"
                  href={`/admin/users/${selected.userId}`}
                  className="text-navy underline underline-offset-2"
                >
                  {resolveUserName(selected)} ({resolveUserContact(selected)})
                </Link>,
              ],
              [
                'Giá tại thời điểm đăng ký',
                selected.price === 0 ? 'Miễn phí (0 đ)' : adminMoney(selected.price),
              ],
              ['Ngày tạo', adminDate(selected.createdAt, true)],
              [
                'Thời gian hiệu lực',
                selected.startsAt
                  ? `${adminDate(selected.startsAt)}${selected.endsAt ? ` → ${adminDate(selected.endsAt)}` : ' · Không thời hạn'}`
                  : 'Chưa kích hoạt',
              ],
              [
                'Trạng thái',
                <Badge
                  key="status-badge"
                  tone={
                    selected.status === 'active'
                      ? 'success'
                      : selected.status === 'pending'
                        ? 'warning'
                        : 'neutral'
                  }
                >
                  {SUB_STATUS_LABELS[selected.status] ?? selected.status}
                </Badge>,
              ],
              [
                'Quyền lợi đã cấp',
                selected.benefits.map((b) => `${b.quantity} ${BENEFITS[b.kind]}`).join(' · '),
              ],
              ['Số lượt còn lại', `${selected.remaining} lượt khả dụng`],
            ]}
          />
          <div className="mt-4 flex justify-end border-t border-border pt-3">
            <button type="button" className="admin-button" onClick={() => setSelected(null)}>
              Đóng
            </button>
          </div>
        </AdminDialog>
      )}

      {/* Package Status Toggle Dialog */}
      {change && (
        <AdminDialog
          open
          title={change.status === 'active' ? 'Ngừng cung cấp gói' : 'Công bố gói dịch vụ'}
          onClose={() => setChange(null)}
        >
          <p className="text-sm leading-6">
            <strong className="text-navy">{change.name}</strong> ({change.id}). Thay đổi trạng thái
            sẽ được lưu trực tiếp lên hệ thống. Các đăng ký hiện có của người dùng vẫn giữ nguyên
            quyền lợi đã cấp.
          </p>
          <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button type="button" className="admin-button" onClick={() => setChange(null)}>
              Hủy
            </button>
            <button
              type="button"
              className="admin-button admin-button-primary"
              onClick={async () => {
                if (
                  change.status !== 'active' &&
                  packageChecks(change).some(([, valid]) => !valid)
                ) {
                  notify({
                    message: 'Mở chi tiết để hoàn tất cấu hình.',
                    tone: 'warning',
                  });
                  setChange(null);
                  return;
                }
                const target = change;
                setChange(null);
                const ok = await setPackageStatus(
                  target.id,
                  target.status === 'active' ? 'stopped' : 'active',
                );
                if (ok) {
                  notify({
                    tone: 'success',
                    message:
                      target.status === 'active'
                        ? 'Đã ngừng cung cấp gói.'
                        : 'Đã công bố gói dịch vụ.',
                  });
                }
              }}
            >
              Xác nhận
            </button>
          </div>
        </AdminDialog>
      )}

      {/* Grant Package to User Dialog */}
      {grantOpen && (
        <AdminDialog
          open
          title="Cấp gói dịch vụ cho tài khoản"
          onClose={() => {
            if (!grantBusy) setGrantOpen(false);
          }}
        >
          <form
            className="space-y-4"
            onSubmit={async (e) => {
              e.preventDefault();
              if (!grantUserId || !grantPackageId) {
                setGrantError('Vui lòng chọn tài khoản người dùng và gói dịch vụ.');
                return;
              }
              setGrantBusy(true);
              setGrantError('');
              try {
                await grantSubscription({
                  userId: grantUserId,
                  packageId: grantPackageId,
                  note: grantNote.trim() || undefined,
                });
                setGrantOpen(false);
                notify({
                  tone: 'success',
                  message: 'Đã cấp gói dịch vụ.',
                });
              } catch (cause) {
                setGrantError(
                  cause instanceof Error ? cause.message : 'Không thể cấp gói dịch vụ.',
                );
              } finally {
                setGrantBusy(false);
              }
            }}
          >
            <p className="text-xs leading-5 text-muted sm:text-sm">
              Chọn tài khoản và gói dịch vụ đang cung cấp. Nếu gói có quyền lợi{' '}
              <strong className="text-navy">Lượt đăng tin</strong>, hệ thống sẽ tự động cộng thêm số
              lượt tương ứng vào hạn mức đăng tin thật của tài khoản.
            </p>

            {grantError && <Alert tone="error">{grantError}</Alert>}

            <div className="space-y-1.5 text-sm">
              <label htmlFor="grant-user-select" className="font-medium text-navy">
                Tài khoản nhận gói *
              </label>
              <select
                id="grant-user-select"
                className="admin-input"
                value={grantUserId}
                onChange={(e) => setGrantUserId(e.target.value)}
              >
                <option value="">-- Chọn người dùng --</option>
                {availableUsers.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.fullName} · {u.email || u.phone}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5 text-sm">
              <label htmlFor="grant-pkg-select" className="font-medium text-navy">
                Gói dịch vụ (Đang cung cấp) *
              </label>
              <select
                id="grant-pkg-select"
                className="admin-input"
                value={grantPackageId}
                onChange={(e) => setGrantPackageId(e.target.value)}
              >
                <option value="">-- Chọn gói dịch vụ --</option>
                {activePackages.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({AUDIENCES[p.audience]} · {p.free ? 'Miễn phí' : adminMoney(p.price)})
                  </option>
                ))}
              </select>
            </div>

            {selectedGrantPkg && (
              <div className="rounded-lg border border-border bg-slate-50 p-3 text-xs leading-5 text-navy">
                <p className="font-semibold">Quyền lợi sẽ cấp từ gói “{selectedGrantPkg.name}”:</p>
                <p className="mt-1 text-muted">
                  {selectedGrantPkg.benefits
                    .map(
                      (b) =>
                        `+${b.quantity} ${BENEFITS[b.kind].toLowerCase()}${
                          ['listing', 'featured'].includes(b.kind) ? ` (${b.days} ngày)` : ''
                        }`,
                    )
                    .join(' · ')}
                  {' · '}
                  Thời hạn:{' '}
                  {selectedGrantPkg.duration
                    ? `${selectedGrantPkg.duration} ngày`
                    : 'Không giới hạn'}
                </p>
              </div>
            )}

            <div className="space-y-1.5 text-sm">
              <label htmlFor="grant-note-input" className="font-medium text-navy">
                Ghi chú cấp gói (không bắt buộc)
              </label>
              <input
                id="grant-note-input"
                className="admin-input"
                maxLength={200}
                placeholder="Ví dụ: Cấp thêm lượt hỗ trợ đối tác chủ trọ..."
                value={grantNote}
                onChange={(e) => setGrantNote(e.target.value)}
              />
            </div>

            <div className="flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={grantBusy}
                className="admin-button"
                onClick={() => setGrantOpen(false)}
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={grantBusy}
                className="admin-button admin-button-primary"
              >
                {grantBusy ? 'Đang cấp gói…' : 'Xác nhận cấp gói'}
              </button>
            </div>
          </form>
        </AdminDialog>
      )}
    </div>
  );
}
