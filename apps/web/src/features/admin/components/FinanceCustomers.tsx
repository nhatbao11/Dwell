import {
  AlertTriangle,
  Calculator,
  ChevronLeft,
  ChevronRight,
  LocateFixed,
  MapPin,
  Percent,
  Repeat,
  Search,
  UserPlus,
  Users,
} from '@/components/ui/icons';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useMemo, useState } from 'react';
import type { FinanceSession, UserSearchLogItem } from '../finance-types';
import type { FinancePackageRow, FinanceSummary } from '../finance-model';
import { financeMoney, financePercent } from '../finance-model';
import { adminDate, normalizeSearch } from '../config';
import { FinanceCard, FinanceKpi, FinanceRows } from './FinanceUI';

const AMENITY_LABELS: Record<string, string> = {
  air_conditioner: 'Máy lạnh',
  wifi: 'Wifi / Internet',
  parking: 'Chỗ để xe',
  private_kitchen: 'Bếp riêng',
  washing_machine: 'Máy giặt',
  elevator: 'Thang máy',
};

const SEARCH_MODE_LABELS: Record<UserSearchLogItem['searchMode'], string> = {
  filter: 'Tìm theo bộ lọc',
  workplace: 'Tìm quanh nơi làm việc',
  view_room: 'Xem chi tiết phòng',
  save_room: 'Lưu tin / So sánh',
  contact_landlord: 'Liên hệ & Đặt lịch',
  landlord_action: 'Thao tác Chủ trọ',
};

const USER_ROLE_LABELS: Record<string, { label: string; badgeClass: string }> = {
  GUEST: {
    label: 'Khách chưa đăng nhập',
    badgeClass: 'bg-surface text-muted ring-1 ring-border',
  },
  TENANT: {
    label: 'Người đi thuê',
    badgeClass: 'bg-info-soft text-navy',
  },
  LANDLORD: {
    label: 'Người cho thuê',
    badgeClass: 'bg-warning-soft text-warning',
  },
  ADMIN: {
    label: 'Quản trị viên',
    badgeClass: 'bg-navy text-white',
  },
};

export function FinanceCustomers({
  current,
  sessions,
  rows,
  start,
  searchLogs = [],
}: {
  current: FinanceSummary;
  sessions: FinanceSession[];
  rows: FinancePackageRow[];
  start: number;
  searchLogs?: UserSearchLogItem[];
}) {
  const [modeFilter, setModeFilter] = useState<'all' | UserSearchLogItem['searchMode']>('all');
  const [roleFilter, setRoleFilter] = useState<'all' | 'GUEST' | 'TENANT' | 'LANDLORD'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [logPage, setLogPage] = useState(1);

  const firstPaid = new Map<string, number>();
  for (const s of sessions.filter((s) => s.payStatus === 'Đã thanh toán'))
    firstPaid.set(s.userId, Math.min(firstPaid.get(s.userId) ?? Infinity, Date.parse(s.at)));
  const first = current.buyers.filter((id) => (firstPaid.get(id) ?? 0) >= start).length,
    repeat = current.buyers.length - first;

  const steps = [
    'Chọn gói',
    'Thông tin xuất hóa đơn',
    'Xác nhận đơn hàng',
    'Thanh toán QR',
    'Thanh toán thành công',
  ].map((name, i) => ({
    name,
    count: i === 4 ? current.paid.length : current.list.filter((s) => s.stoppedAt >= i + 1).length,
  }));
  const qr = steps[3].count;

  const filteredLogs = useMemo(() => {
    const q = normalizeSearch(searchQuery);
    return searchLogs.filter((l) => {
      const resolvedRole = l.userRole || (l.userId ? 'TENANT' : 'GUEST');
      if (roleFilter !== 'all' && resolvedRole !== roleFilter) return false;
      if (modeFilter !== 'all' && l.searchMode !== modeFilter) return false;
      if (!q) return true;
      return normalizeSearch(
        `${l.keyword} ${l.province} ${l.district} ${l.propertyType} ${l.userName} ${l.userId ?? ''} ${l.visitorId ?? ''}`,
      ).includes(q);
    });
  }, [searchLogs, roleFilter, modeFilter, searchQuery]);

  const pageSize = 6;
  const totalLogPages = Math.max(1, Math.ceil(filteredLogs.length / pageSize));
  const activeLogPage = Math.min(logPage, totalLogPages);
  const visibleLogs = filteredLogs.slice((activeLogPage - 1) * pageSize, activeLogPage * pageSize);

  const searchStats = useMemo(() => {
    const total = searchLogs.length;
    const workplaceCount = searchLogs.filter((l) => l.searchMode === 'workplace').length;
    const zeroResultCount = searchLogs.filter((l) => l.resultsCount === 0).length;

    const areaMap = new Map<string, { label: string; count: number; zeroCount: number }>();
    const amenityMap = new Map<string, number>();
    const typeMap = new Map<string, number>();

    for (const l of searchLogs) {
      const areaKey = [l.district, l.province].filter(Boolean).join(', ') || 'Chưa chọn khu vực';
      const prev = areaMap.get(areaKey) ?? { label: areaKey, count: 0, zeroCount: 0 };
      prev.count += 1;
      if (l.resultsCount === 0) prev.zeroCount += 1;
      areaMap.set(areaKey, prev);

      if (l.propertyType) {
        typeMap.set(l.propertyType, (typeMap.get(l.propertyType) ?? 0) + 1);
      }
      for (const a of l.amenities) {
        const label = AMENITY_LABELS[a] || a;
        amenityMap.set(label, (amenityMap.get(label) ?? 0) + 1);
      }
    }

    const topAreas = Array.from(areaMap.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
    const topAmenities = Array.from(amenityMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);
    const topTypes = Array.from(typeMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);

    return {
      total,
      workplaceCount,
      zeroResultCount,
      topAreas,
      topAmenities,
      topTypes,
    };
  }, [searchLogs]);

  return (
    <>
      <div className="finance-kpis finance-kpis-five">
        <FinanceKpi
          label="Khách hàng trả phí"
          value={current.buyers.length}
          note="User ID duy nhất trong kỳ"
          icon={Users}
        />
        <FinanceKpi
          label="Khách mua lần đầu"
          value={first}
          note="Lần thanh toán hợp lệ đầu tiên trong kỳ"
          icon={UserPlus}
        />
        <FinanceKpi
          label="Khách mua lại"
          value={repeat}
          note="Đã có giao dịch trước kỳ đang xét"
          icon={Repeat}
        />
        <FinanceKpi
          label="Tỷ lệ mua lại"
          value={
            current.buyers.length ? financePercent((repeat / current.buyers.length) * 100) : '—'
          }
          note="Khách mua lại / tổng khách mua"
          icon={Percent}
        />
        <FinanceKpi
          label="Doanh số / khách"
          value={financeMoney(current.buyers.length ? current.gross / current.buyers.length : 0)}
          note="Doanh số chia số khách trả phí"
          icon={Calculator}
        />
      </div>

      <div className="finance-customer-grid">
        <FinanceCard
          title="Phễu chuyển đổi thanh toán"
          description="Số phiên checkout theo từng bước, đếm theo checkout session"
          caption={`Hoàn tất ${steps[0].count ? financePercent((current.paid.length / steps[0].count) * 100) : '—'}`}
        >
          {steps.map((step, i) => (
            <div className="finance-funnel-row" key={step.name}>
              <div>
                <span>
                  {i + 1}. {step.name}
                </span>
                <span>
                  {step.count} phiên{' '}
                  <small>
                    {i === 0
                      ? '100%'
                      : steps[i - 1].count
                        ? financePercent((step.count / steps[i - 1].count) * 100)
                        : '0%'}
                  </small>
                </span>
              </div>
              <progress value={step.count} max={steps[0].count || 1} />
            </div>
          ))}
        </FinanceCard>

        <FinanceCard title="Thanh toán QR">
          <FinanceRows
            rows={[
              ['Số đơn mở QR', qr],
              ['Thanh toán thành công', current.paid.length],
              ['Đơn hết hạn', current.list.filter((s) => s.payStatus === 'Hết hạn').length],
              [
                'Đơn cần đối soát',
                current.list.filter((s) => s.payStatus === 'Cần đối soát').length,
              ],
              [
                'Tỷ lệ chuyển đổi mở QR → Thành công',
                <strong className="text-navy" key="qr-rate">
                  {qr ? financePercent((current.paid.length / qr) * 100) : '—'}
                </strong>,
              ],
            ]}
          />
          <p className="finance-note finance-note-bordered">
            Mở QR không đồng nghĩa đã thanh toán. Tỷ lệ thành công trên số phiên mở QR:{' '}
            {qr ? financePercent((current.paid.length / qr) * 100) : '—'}.
          </p>
        </FinanceCard>
      </div>

      {/* USER SEARCH & BEHAVIOR ANALYTICS SECTION */}
      <div className="finance-kpis">
        <FinanceKpi
          label="Tổng lượt tìm & xem phòng"
          value={searchStats.total}
          note="Tự động ghi nhận từ trang Tìm kiếm & Chi tiết phòng"
          icon={Search}
        />
        <FinanceKpi
          label="Tìm theo nơi làm việc"
          value={searchStats.workplaceCount}
          note={
            searchStats.total
              ? `Chiếm ${financePercent((searchStats.workplaceCount / searchStats.total) * 100)} tổng lượt tìm`
              : 'Tìm theo bán kính km'
          }
          icon={LocateFixed}
        />
        <FinanceKpi
          label="Khu vực tìm nhiều nhất"
          value={searchStats.topAreas[0]?.label.split(',')[0] || '—'}
          note={
            searchStats.topAreas[0]
              ? `${searchStats.topAreas[0].count} lượt tìm · ${searchStats.topAreas[0].label}`
              : 'Chưa có dữ liệu'
          }
          icon={MapPin}
        />
        <FinanceKpi
          label="Tìm kiếm 0 kết quả"
          value={searchStats.zeroResultCount}
          note="Khu vực / mức giá đang thiếu nguồn cung phòng"
          icon={AlertTriangle}
        />
      </div>

      <div className="finance-customer-grid">
        <FinanceCard
          title="Xu hướng khu vực & nơi làm việc được tìm nhiều"
          description="Thống kê từ truy vấn thực tế của người thuê trên DWELL"
          caption={`${searchStats.topAreas.length} khu vực dẫn đầu`}
        >
          <div className="space-y-2.5">
            {searchStats.topAreas.map((area) => (
              <div key={area.label} className="finance-funnel-row">
                <div>
                  <span className="font-medium text-navy">{area.label}</span>
                  <span>
                    {area.count} lượt
                    {area.zeroCount > 0 && (
                      <small className="!text-error">({area.zeroCount} lượt thiếu phòng)</small>
                    )}
                  </span>
                </div>
                <progress value={area.count} max={searchStats.topAreas[0]?.count || 1} />
              </div>
            ))}
            {!searchStats.topAreas.length && (
              <p className="finance-note">Chưa có dữ liệu khu vực tìm kiếm.</p>
            )}
          </div>
        </FinanceCard>

        <FinanceCard
          title="Nhu cầu loại hình & tiện ích người thuê quan tâm"
          description="Giúp Admin và Chủ trọ nắm bắt nhu cầu thực tế của thị trường"
        >
          <div className="space-y-3">
            <div>
              <p className="mb-2 text-xs font-semibold text-navy">Loại hình phòng được lọc</p>
              <div className="flex flex-wrap gap-2">
                {searchStats.topTypes.map(([type, count]) => (
                  <span
                    key={type}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 py-1 text-xs font-medium text-navy"
                  >
                    {type}
                    <strong className="rounded bg-navy px-1.5 py-0.5 text-[10px] text-white">
                      {count}
                    </strong>
                  </span>
                ))}
              </div>
            </div>
            <div className="border-t border-border pt-3">
              <p className="mb-2 text-xs font-semibold text-navy">Tiện ích được lọc nhiều nhất</p>
              <div className="flex flex-wrap gap-1.5">
                {searchStats.topAmenities.map(([label, count]) => (
                  <span
                    key={label}
                    className="inline-flex items-center gap-1 rounded-full bg-info-soft px-2.5 py-1 text-xs font-medium text-navy"
                  >
                    {label} · <strong>{count}</strong>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </FinanceCard>
      </div>

      <FinanceCard
        title="Nhật ký hành vi & tìm kiếm của người dùng"
        description="Ghi nhận trực tiếp khi người dùng lọc phòng, tìm theo bán kính nơi làm việc/KCN hoặc xem chi tiết phòng"
        caption={`${filteredLogs.length} lượt ghi nhận`}
      >
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <div className="relative min-w-[220px] flex-1">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setLogPage(1);
              }}
              placeholder="Tìm theo từ khóa, KCN, trường học, khu vực, tên người dùng..."
              className="h-9 w-full rounded-lg border border-[#d4dae3] bg-white px-3 text-xs text-ink focus:border-navy focus:outline-none"
            />
          </div>
          <select
            aria-label="Lọc đối tượng người dùng"
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value as 'all' | 'GUEST' | 'TENANT' | 'LANDLORD');
              setLogPage(1);
            }}
          >
            <option value="all">Tất cả đối tượng ({searchLogs.length})</option>
            <option value="GUEST">
              Khách chưa đăng nhập (
              {
                searchLogs.filter(
                  (l) => (l.userRole || (l.userId ? 'TENANT' : 'GUEST')) === 'GUEST',
                ).length
              }
              )
            </option>
            <option value="TENANT">
              Người đi thuê (
              {
                searchLogs.filter(
                  (l) => (l.userRole || (l.userId ? 'TENANT' : 'GUEST')) === 'TENANT',
                ).length
              }
              )
            </option>
            <option value="LANDLORD">
              Người cho thuê ({searchLogs.filter((l) => l.userRole === 'LANDLORD').length})
            </option>
          </select>
          <select
            aria-label="Lọc loại hành vi"
            value={modeFilter}
            onChange={(e) => {
              setModeFilter(e.target.value as 'all' | UserSearchLogItem['searchMode']);
              setLogPage(1);
            }}
          >
            <option value="all">Tất cả thao tác</option>
            <option value="workplace">Tìm quanh nơi làm việc / KCN</option>
            <option value="filter">Tìm theo khu vực & bộ lọc</option>
            <option value="view_room">Xem chi tiết phòng</option>
            <option value="save_room">Lưu tin / So sánh phòng</option>
            <option value="contact_landlord">Liên hệ & Đặt lịch xem</option>
            <option value="landlord_action">Thao tác Chủ trọ (Đăng/Quản lý tin)</option>
          </select>
        </div>

        {/* Mobile Cards */}
        <div className="space-y-2.5 md:hidden">
          {visibleLogs.map((l) => {
            const roleKey = l.userRole || (l.userId ? 'TENANT' : 'GUEST');
            const roleMeta = USER_ROLE_LABELS[roleKey] || USER_ROLE_LABELS.GUEST;
            return (
              <div
                key={l.id}
                className="rounded-xl border border-border bg-surface/40 p-3.5 transition-colors hover:bg-surface"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`inline-block rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${roleMeta.badgeClass}`}
                      >
                        {roleMeta.label}
                      </span>
                      <span className="inline-block rounded-full bg-info-soft px-2 py-0.5 text-[10.5px] font-medium text-navy">
                        {SEARCH_MODE_LABELS[l.searchMode] || l.searchMode}
                      </span>
                    </div>
                    <h4 className="mt-1.5 text-sm font-semibold text-navy">
                      {l.keyword || 'Tìm kiếm phòng trọ'}
                    </h4>
                  </div>
                  <StatusBadge tone={l.resultsCount > 0 ? 'success' : 'warning'} dot>
                    {l.searchMode === 'filter' || l.searchMode === 'workplace'
                      ? l.resultsCount > 0
                        ? `${l.resultsCount} phòng`
                        : '0 kết quả'
                      : 'Đã ghi nhận'}
                  </StatusBadge>
                </div>
                <div className="mt-2 space-y-1 text-xs text-muted">
                  {(l.district || l.province || l.radiusKm) && (
                    <p>
                      <strong className="text-ink">Khu vực:</strong>{' '}
                      {[l.district, l.province].filter(Boolean).join(', ') || 'Toàn quốc'}
                      {l.radiusKm ? ` · Bán kính ${l.radiusKm} km` : ''}
                    </p>
                  )}
                  {(l.propertyType || l.minPrice || l.maxPrice) && (
                    <p>
                      <strong className="text-ink">Tiêu chí:</strong>{' '}
                      {l.propertyType || 'Mọi loại hình'} ·{' '}
                      {l.minPrice || l.maxPrice
                        ? `${l.minPrice ? financeMoney(l.minPrice) : '0 đ'} – ${l.maxPrice ? financeMoney(l.maxPrice) : 'Không giới hạn'}`
                        : 'Mọi mức giá'}
                    </p>
                  )}
                  {l.amenities.length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-1">
                      {l.amenities.map((a) => (
                        <span
                          key={a}
                          className="rounded bg-white px-1.5 py-0.5 text-[10px] font-medium text-navy ring-1 ring-border"
                        >
                          {AMENITY_LABELS[a] || a}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <div className="mt-2.5 flex items-center justify-between border-t border-border/70 pt-2 text-[11px] text-muted">
                  <span>
                    {l.userName}{' '}
                    {l.visitorId ? (
                      <code className="text-[10px] text-subtle">({l.visitorId})</code>
                    ) : l.userId ? (
                      `(${l.userId.slice(0, 8)})`
                    ) : (
                      ''
                    )}
                  </span>
                  <span>{adminDate(l.createdAt, true)}</span>
                </div>
              </div>
            );
          })}
          {!visibleLogs.length && (
            <p className="finance-note">Không có nhật ký tìm kiếm phù hợp bộ lọc.</p>
          )}
        </div>

        {/* Desktop Table */}
        <div className="finance-table-scroll hidden md:block">
          <table className="finance-data-table">
            <thead>
              <tr>
                {[
                  'Thời gian',
                  'Người dùng & Vai trò',
                  'Loại thao tác',
                  'Chi tiết thao tác / Từ khóa',
                  'Khu vực',
                  'Khoảng giá & Loại hình',
                  'Trạng thái / Kết quả',
                ].map((h) => (
                  <th key={h} className="!text-left">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visibleLogs.map((l) => {
                const roleKey = l.userRole || (l.userId ? 'TENANT' : 'GUEST');
                const roleMeta = USER_ROLE_LABELS[roleKey] || USER_ROLE_LABELS.GUEST;
                return (
                  <tr key={l.id}>
                    <td className="!text-left text-xs text-muted">
                      {adminDate(l.createdAt, true)}
                    </td>
                    <td className="!text-left">
                      <span className="font-medium text-navy">{l.userName}</span>
                      <div className="mt-1 flex items-center gap-1.5">
                        <span
                          className={`inline-block rounded px-1.5 py-0.5 text-[10px] font-semibold ${roleMeta.badgeClass}`}
                        >
                          {roleMeta.label}
                        </span>
                        {(l.visitorId || l.userId) && (
                          <span className="font-mono text-[10px] text-subtle">
                            {l.visitorId || l.userId?.slice(0, 8)}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="!text-left">
                      <span className="inline-block rounded-md bg-surface px-2 py-0.5 text-[11px] font-medium text-navy">
                        {SEARCH_MODE_LABELS[l.searchMode] || l.searchMode}
                      </span>
                    </td>
                    <td className="!text-left">
                      <span className="font-medium text-navy">
                        {l.keyword || 'Tìm kiếm theo bộ lọc'}
                      </span>
                      {l.amenities.length > 0 && (
                        <small>{l.amenities.map((a) => AMENITY_LABELS[a] || a).join(', ')}</small>
                      )}
                    </td>
                    <td className="!text-left">
                      {[l.district, l.province].filter(Boolean).join(', ') || '—'}
                      {l.radiusKm ? <small>Bán kính {l.radiusKm} km</small> : null}
                    </td>
                    <td className="!text-left">
                      <span>{l.propertyType || '—'}</span>
                      {(l.minPrice || l.maxPrice) && (
                        <small>
                          {l.minPrice ? financeMoney(l.minPrice) : '0 đ'} –{' '}
                          {l.maxPrice ? financeMoney(l.maxPrice) : 'Trần mở'}
                        </small>
                      )}
                    </td>
                    <td className="!text-left">
                      <StatusBadge tone={l.resultsCount > 0 ? 'success' : 'warning'} dot>
                        {l.searchMode === 'filter' || l.searchMode === 'workplace'
                          ? l.resultsCount > 0
                            ? `${l.resultsCount} phòng`
                            : '0 kết quả'
                          : 'Đã ghi nhận'}
                      </StatusBadge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!visibleLogs.length && (
            <p className="finance-note">Không có nhật ký tìm kiếm phù hợp bộ lọc.</p>
          )}
        </div>

        <div className="finance-pagination">
          <span>
            Trang {activeLogPage}/{totalLogPages} · {filteredLogs.length} lượt
          </span>
          <div>
            <button
              type="button"
              aria-label="Trang trước"
              disabled={activeLogPage === 1}
              onClick={() => setLogPage(activeLogPage - 1)}
            >
              <ChevronLeft size={14} />
            </button>
            <button
              type="button"
              aria-label="Trang sau"
              disabled={activeLogPage === totalLogPages}
              onClick={() => setLogPage(activeLogPage + 1)}
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      </FinanceCard>

      <FinanceCard title="Khách hàng theo gói">
        {/* Mobile Cards */}
        <div className="space-y-2.5 md:hidden">
          {rows.map((p) => (
            <div
              key={p.id}
              className="rounded-xl border border-border bg-surface/40 p-3.5 transition-colors hover:bg-surface"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="font-semibold text-navy">{p.name}</span>
                  <span className="block font-mono text-[11px] text-muted">{p.id}</span>
                </div>
                <strong className="text-sm font-bold text-navy">{financeMoney(p.gross)}</strong>
              </div>
              <div className="mt-2.5 grid grid-cols-3 gap-2 rounded-lg border border-border/70 bg-white p-2 text-center text-xs">
                <div>
                  <span className="block text-[11px] text-muted">Khách mua</span>
                  <strong className="text-navy">{p.buyers}</strong>
                </div>
                <div>
                  <span className="block text-[11px] text-muted">Mua mới</span>
                  <strong className="text-navy">{p.buyers - p.repeat}</strong>
                </div>
                <div>
                  <span className="block text-[11px] text-muted">Mua lại</span>
                  <strong className="text-navy">{p.repeat}</strong>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Desktop Table */}
        <div className="finance-table-scroll hidden md:block">
          <table className="finance-data-table">
            <thead>
              <tr>
                {['Gói dịch vụ', 'Khách mua', 'Mới', 'Mua lại', 'Doanh số'].map((s) => (
                  <th key={s}>{s}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id}>
                  <td>
                    <span className="font-medium text-navy">{p.name}</span>
                    <small>{p.id}</small>
                  </td>
                  <td>{p.buyers}</td>
                  <td>{p.buyers - p.repeat}</td>
                  <td>{p.repeat}</td>
                  <td className="font-semibold text-navy">{financeMoney(p.gross)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </FinanceCard>

      <p className="finance-disclaimer">
        Khách mua mới là User ID có lần thanh toán hợp lệ đầu tiên trong kỳ; khách mua lại đã có
        giao dịch trước kỳ đang xét. Nhật ký hành vi tìm kiếm được tự động ghi nhận vào cơ sở dữ
        liệu mỗi khi người dùng tìm phòng hoặc xem chi tiết phòng trên hệ thống.
      </p>
    </>
  );
}
