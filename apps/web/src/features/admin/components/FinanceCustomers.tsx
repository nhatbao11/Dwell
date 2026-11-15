import {
  Banknote,
  Calculator,
  ChevronLeft,
  ChevronRight,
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
import { FinanceChart } from './FinanceChart';
import { FinanceCard, FinanceKpi, FinanceRows } from './FinanceUI';

const AMENITY_LABELS: Record<string, string> = {
  air_conditioner: 'Máy lạnh',
  wifi: 'Wifi / Internet',
  parking: 'Chỗ để xe',
  private_kitchen: 'Bếp riêng',
  washing_machine: 'Máy giặt',
  elevator: 'Thang máy',
};

const SEARCH_MODE_LABELS: Record<string, string> = {
  filter: 'Lọc theo bộ lọc tìm kiếm',
  workplace: 'Lọc theo vị trí nơi làm việc',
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
};

const PRICE_BRACKET_COLORS = ['#0E2140', '#1D4ED8', '#0284C7', '#0D9488', '#D97706'];
const LOCATION_BAR_COLORS = [
  '#0E2140',
  '#1D4ED8',
  '#0284C7',
  '#0D9488',
  '#D97706',
  '#7C3AED',
  '#E11D48',
  '#64748B',
];

const PRICE_BRACKETS = [
  { id: 'under-3m', label: 'Dưới 3 triệu', color: PRICE_BRACKET_COLORS[0] },
  { id: '3m-5m', label: '3 – 5 triệu', color: PRICE_BRACKET_COLORS[1] },
  { id: '5m-8m', label: '5 – 8 triệu', color: PRICE_BRACKET_COLORS[2] },
  { id: '8m-12m', label: '8 – 12 triệu', color: PRICE_BRACKET_COLORS[3] },
  { id: 'above-12m', label: 'Trên 12 triệu', color: PRICE_BRACKET_COLORS[4] },
] as const;

function classifyPriceBracket(
  minPrice: number | null | undefined,
  maxPrice: number | null | undefined,
): (typeof PRICE_BRACKETS)[number]['id'] | null {
  const min = minPrice && minPrice > 0 ? minPrice : null;
  const max = maxPrice && maxPrice > 0 ? maxPrice : null;
  if (min === null && max === null) return null;

  // Match exact presets first
  if (min === null && max !== null && max <= 3000000) return 'under-3m';
  if (min === 3000000 && max === 5000000) return '3m-5m';
  if (min === 5000000 && max === 8000000) return '5m-8m';
  if (min === 8000000 && max === 12000000) return '8m-12m';
  if (min !== null && min >= 12000000 && max === null) return 'above-12m';

  // Fallback for custom ranges using representative midpoint/bound
  const refPrice = min !== null && max !== null ? (min + max) / 2 : max !== null ? max : (min ?? 0);
  if (refPrice <= 3000000) return 'under-3m';
  if (refPrice <= 5000000) return '3m-5m';
  if (refPrice <= 8000000) return '5m-8m';
  if (refPrice <= 12000000) return '8m-12m';
  return 'above-12m';
}

function getActorKey(log: UserSearchLogItem): string {
  return (log.userId || log.visitorId || log.userName || log.id).trim();
}

function isNonEmptyGuestOrTenantFilter(log: UserSearchLogItem): boolean {
  const role = log.userRole || (log.userId ? 'TENANT' : 'GUEST');
  if (role !== 'GUEST' && role !== 'TENANT') return false;
  if (log.searchMode !== 'filter' && log.searchMode !== 'workplace') return false;
  const kw = (log.keyword || '').trim();
  if (kw === 'Mở trang Tìm kiếm & Bộ lọc') return false;
  const hasLocation = Boolean(
    (log.province && log.province.trim()) || (log.district && log.district.trim()),
  );
  const hasPrice = Boolean(
    (log.minPrice && log.minPrice > 0) || (log.maxPrice && log.maxPrice > 0),
  );
  const hasType = Boolean(log.propertyType && log.propertyType.trim());
  const hasAmenities = Array.isArray(log.amenities) && log.amenities.length > 0;
  const hasRadius = Boolean(log.radiusKm && log.radiusKm > 0);
  const hasCustomFilterKeyword = kw.startsWith('Lọc phòng:') || kw.startsWith('Tìm quanh:');
  return hasLocation || hasPrice || hasType || hasAmenities || hasRadius || hasCustomFilterKeyword;
}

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
  const [modeFilter, setModeFilter] = useState<'all' | 'filter' | 'workplace'>('all');
  const [roleFilter, setRoleFilter] = useState<'all' | 'GUEST' | 'TENANT'>('all');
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

  // Strictly keep only GUEST and TENANT non-empty filter logs
  const validFilterLogs = useMemo(
    () => searchLogs.filter(isNonEmptyGuestOrTenantFilter),
    [searchLogs],
  );

  const filteredLogs = useMemo(() => {
    const q = normalizeSearch(searchQuery);
    return validFilterLogs.filter((l) => {
      const resolvedRole = l.userRole || (l.userId ? 'TENANT' : 'GUEST');
      if (roleFilter !== 'all' && resolvedRole !== roleFilter) return false;
      if (modeFilter !== 'all' && l.searchMode !== modeFilter) return false;
      if (!q) return true;
      return normalizeSearch(
        `${l.keyword} ${l.province} ${l.district} ${l.propertyType} ${l.userName} ${l.userId ?? ''} ${l.visitorId ?? ''}`,
      ).includes(q);
    });
  }, [validFilterLogs, roleFilter, modeFilter, searchQuery]);

  const pageSize = 6;
  const totalLogPages = Math.max(1, Math.ceil(filteredLogs.length / pageSize));
  const activeLogPage = Math.min(logPage, totalLogPages);
  const visibleLogs = filteredLogs.slice((activeLogPage - 1) * pageSize, activeLogPage * pageSize);

  const searchStats = useMemo(() => {
    const totalLogs = validFilterLogs.length;
    const allPeopleSet = new Set<string>();
    const guestPeopleSet = new Set<string>();
    const tenantPeopleSet = new Set<string>();
    let guestLogsCount = 0;
    let tenantLogsCount = 0;

    const areaMap = new Map<
      string,
      { label: string; count: number; zeroCount: number; people: Set<string> }
    >();
    const locationPeopleTotalSet = new Set<string>();
    let totalLocationFilterCount = 0;

    const priceMap = new Map<
      string,
      { id: string; label: string; color: string; count: number; people: Set<string> }
    >();
    for (const b of PRICE_BRACKETS) {
      priceMap.set(b.id, {
        id: b.id,
        label: b.label,
        color: b.color,
        count: 0,
        people: new Set<string>(),
      });
    }
    const pricePeopleTotalSet = new Set<string>();
    let totalPriceFilterCount = 0;

    const typeMap = new Map<string, { label: string; count: number; people: Set<string> }>();
    let totalTypeFilterCount = 0;

    const amenityMap = new Map<string, { label: string; count: number; people: Set<string> }>();
    let totalAmenityFilterCount = 0;

    for (const l of validFilterLogs) {
      const actorKey = getActorKey(l);
      const role = l.userRole || (l.userId ? 'TENANT' : 'GUEST');
      allPeopleSet.add(actorKey);
      if (role === 'TENANT') {
        tenantPeopleSet.add(actorKey);
        tenantLogsCount += 1;
      } else {
        guestPeopleSet.add(actorKey);
        guestLogsCount += 1;
      }

      // 1. Location aggregation (only when a location was actually selected)
      const areaLabel = [l.district?.trim(), l.province?.trim()].filter(Boolean).join(', ');
      if (areaLabel) {
        totalLocationFilterCount += 1;
        locationPeopleTotalSet.add(actorKey);
        const prev = areaMap.get(areaLabel) ?? {
          label: areaLabel,
          count: 0,
          zeroCount: 0,
          people: new Set<string>(),
        };
        prev.count += 1;
        if (l.resultsCount === 0) prev.zeroCount += 1;
        prev.people.add(actorKey);
        areaMap.set(areaLabel, prev);
      }

      // 2. Price bracket aggregation (only when a price filter was applied)
      const bracketId = classifyPriceBracket(l.minPrice, l.maxPrice);
      if (bracketId) {
        totalPriceFilterCount += 1;
        pricePeopleTotalSet.add(actorKey);
        const bucket = priceMap.get(bracketId);
        if (bucket) {
          bucket.count += 1;
          bucket.people.add(actorKey);
        }
      }

      // 3. Property type aggregation
      if (l.propertyType && l.propertyType.trim()) {
        const types = l.propertyType
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean);
        for (const t of types) {
          totalTypeFilterCount += 1;
          const prev = typeMap.get(t) ?? { label: t, count: 0, people: new Set<string>() };
          prev.count += 1;
          prev.people.add(actorKey);
          typeMap.set(t, prev);
        }
      }

      // 4. Amenity aggregation
      for (const a of l.amenities) {
        const label = AMENITY_LABELS[a] || a;
        totalAmenityFilterCount += 1;
        const prev = amenityMap.get(label) ?? { label, count: 0, people: new Set<string>() };
        prev.count += 1;
        prev.people.add(actorKey);
        amenityMap.set(label, prev);
      }
    }

    const topAreas = Array.from(areaMap.values())
      .map((item) => ({
        label: item.label,
        count: item.count,
        zeroCount: item.zeroCount,
        peopleCount: item.people.size,
        countPct: totalLocationFilterCount > 0 ? (item.count / totalLocationFilterCount) * 100 : 0,
        peoplePct:
          locationPeopleTotalSet.size > 0
            ? (item.people.size / locationPeopleTotalSet.size) * 100
            : 0,
      }))
      .sort((a, b) => b.peopleCount - a.peopleCount || b.count - a.count)
      .slice(0, 8);

    const priceDistribution = Array.from(priceMap.values()).map((item) => ({
      id: item.id,
      label: item.label,
      color: item.color,
      count: item.count,
      peopleCount: item.people.size,
      countPct: totalPriceFilterCount > 0 ? (item.count / totalPriceFilterCount) * 100 : 0,
      peoplePct:
        pricePeopleTotalSet.size > 0 ? (item.people.size / pricePeopleTotalSet.size) * 100 : 0,
    }));

    const topPriceBracket = [...priceDistribution].sort(
      (a, b) => b.peopleCount - a.peopleCount || b.count - a.count,
    )[0];

    const topTypes = Array.from(typeMap.values())
      .map((item) => ({
        label: item.label,
        count: item.count,
        peopleCount: item.people.size,
        pct: totalTypeFilterCount > 0 ? (item.count / totalTypeFilterCount) * 100 : 0,
      }))
      .sort((a, b) => b.peopleCount - a.peopleCount || b.count - a.count);

    const topAmenities = Array.from(amenityMap.values())
      .map((item) => ({
        label: item.label,
        count: item.count,
        peopleCount: item.people.size,
        pct: totalAmenityFilterCount > 0 ? (item.count / totalAmenityFilterCount) * 100 : 0,
      }))
      .sort((a, b) => b.peopleCount - a.peopleCount || b.count - a.count);

    const totalPeople = allPeopleSet.size;
    const guestPeople = guestPeopleSet.size;
    const tenantPeople = tenantPeopleSet.size;
    const guestPeoplePct = totalPeople > 0 ? (guestPeople / totalPeople) * 100 : 0;
    const tenantPeoplePct = totalPeople > 0 ? (tenantPeople / totalPeople) * 100 : 0;

    return {
      totalLogs,
      totalPeople,
      guestPeople,
      tenantPeople,
      guestLogsCount,
      tenantLogsCount,
      guestPeoplePct,
      tenantPeoplePct,
      totalLocationFilterCount,
      locationPeopleTotal: locationPeopleTotalSet.size,
      topAreas,
      totalPriceFilterCount,
      pricePeopleTotal: pricePeopleTotalSet.size,
      priceDistribution,
      topPriceBracket: topPriceBracket && topPriceBracket.count > 0 ? topPriceBracket : null,
      topTypes,
      topAmenities,
    };
  }, [validFilterLogs]);

  const activePriceSlices = searchStats.priceDistribution.filter((p) => p.count > 0);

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

      {/* GUEST & TENANT FILTER BEHAVIOR ANALYTICS SECTION */}
      <div className="finance-kpis">
        <FinanceKpi
          label="Người quan tâm lọc phòng"
          value={`${searchStats.totalPeople} người`}
          note={
            searchStats.totalPeople > 0
              ? `${searchStats.guestPeople} Guest (${financePercent(searchStats.guestPeoplePct)}) · ${searchStats.tenantPeople} Người thuê (${financePercent(searchStats.tenantPeoplePct)})`
              : 'Chỉ tính Guest & Người đi thuê có áp dụng bộ lọc'
          }
          icon={Users}
        />
        <FinanceKpi
          label="Tổng lượt lọc có tiêu chí"
          value={`${searchStats.totalLogs} lượt`}
          note="Đã tự động loại bỏ các lần mở trang lọc trống"
          icon={Search}
        />
        <FinanceKpi
          label="Vị trí quan tâm nhiều nhất"
          value={searchStats.topAreas[0]?.label.split(',')[0] || '—'}
          note={
            searchStats.topAreas[0]
              ? `${searchStats.topAreas[0].peopleCount} người (${financePercent(searchStats.topAreas[0].countPct)}) · ${searchStats.topAreas[0].count} lượt lọc`
              : 'Chưa có dữ liệu lọc vị trí'
          }
          icon={MapPin}
        />
        <FinanceKpi
          label="Mức giá quan tâm nhiều nhất"
          value={searchStats.topPriceBracket?.label || '—'}
          note={
            searchStats.topPriceBracket
              ? `${searchStats.topPriceBracket.peopleCount} người (${financePercent(searchStats.topPriceBracket.countPct)}) · ${searchStats.topPriceBracket.count} lượt lọc`
              : 'Chưa có dữ liệu lọc mức giá'
          }
          icon={Banknote}
        />
      </div>

      {/* VISUAL CHARTS: BAR CHART FOR LOCATIONS & PIE/DOUGHNUT CHART FOR PRICE RANGES */}
      <div className="finance-customer-grid">
        <FinanceCard
          title="Biểu đồ cột: Mức độ quan tâm theo Vị trí"
          description="Số người quan tâm và tỷ lệ phần trăm (%) theo từng khu vực được lọc (Guest & Người đi thuê)"
          caption={`${searchStats.locationPeopleTotal} người · ${searchStats.totalLocationFilterCount} lượt lọc vị trí`}
        >
          {searchStats.topAreas.length > 0 ? (
            <div className="space-y-4">
              <FinanceChart
                kind="bar"
                valueFormat="count"
                unitLabel="người quan tâm"
                labels={searchStats.topAreas.map((a) => a.label.split(',')[0] || a.label)}
                values={searchStats.topAreas.map((a) => a.peopleCount)}
                secondaryValues={searchStats.topAreas.map((a) => a.count)}
                secondaryUnitLabel="lượt lọc"
                customColors={LOCATION_BAR_COLORS}
                ariaLabel="Biểu đồ cột số người quan tâm theo vị trí"
              />
              <div className="space-y-2 border-t border-border pt-3">
                {searchStats.topAreas.map((area, idx) => (
                  <div key={area.label} className="finance-funnel-row">
                    <div>
                      <span className="flex items-center gap-2 font-medium text-navy">
                        <span
                          className="inline-block size-2.5 shrink-0 rounded-sm"
                          style={{
                            backgroundColor: LOCATION_BAR_COLORS[idx % LOCATION_BAR_COLORS.length],
                          }}
                        />
                        {area.label}
                      </span>
                      <span className="text-xs">
                        <strong className="text-navy">{area.peopleCount} người</strong> ·{' '}
                        {area.count} lượt lọc{' '}
                        <span className="ml-1 inline-block rounded bg-info-soft px-1.5 py-0.5 font-semibold text-navy">
                          {financePercent(area.countPct)}
                        </span>
                      </span>
                    </div>
                    <progress value={area.countPct} max={100} />
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="finance-note">
              Chưa có dữ liệu lọc theo vị trí từ Khách chưa đăng nhập hoặc Người đi thuê.
            </p>
          )}
        </FinanceCard>

        <FinanceCard
          title="Biểu đồ tròn: Phân bổ nhu cầu theo Mức giá thuê"
          description="Tỷ trọng phần trăm (%) và số người quan tâm ở từng phân khúc giá thuê mỗi tháng"
          caption={`${searchStats.pricePeopleTotal} người · ${searchStats.totalPriceFilterCount} lượt lọc giá`}
        >
          {activePriceSlices.length > 0 ? (
            <div className="space-y-4">
              <FinanceChart
                kind="doughnut"
                valueFormat="count"
                unitLabel="lượt lọc"
                labels={activePriceSlices.map((p) => `${p.label} (${financePercent(p.countPct)})`)}
                values={activePriceSlices.map((p) => p.count)}
                secondaryValues={activePriceSlices.map((p) => p.peopleCount)}
                secondaryUnitLabel="người quan tâm"
                customColors={activePriceSlices.map((p) => p.color)}
                ariaLabel="Biểu đồ tròn tỷ lệ phần trăm nhu cầu theo mức giá thuê"
              />
              <div className="space-y-2 border-t border-border pt-3">
                {searchStats.priceDistribution.map((bucket) => (
                  <div
                    key={bucket.id}
                    className="flex items-center justify-between gap-2 border-b border-[#edf0f4] py-2 text-xs last:border-b-0"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="inline-block size-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: bucket.color }}
                      />
                      <span className="font-medium text-navy">{bucket.label}</span>
                    </div>
                    <div className="flex items-center gap-2 text-right">
                      <span className="text-muted">
                        <strong className="text-navy">{bucket.peopleCount} người</strong> ·{' '}
                        {bucket.count} lượt
                      </span>
                      <span className="inline-block min-w-[52px] rounded-md bg-surface px-2 py-0.5 text-center font-semibold text-navy ring-1 ring-border">
                        {financePercent(bucket.countPct)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="finance-note">
              Chưa có dữ liệu lọc theo khoảng giá từ Khách chưa đăng nhập hoặc Người đi thuê.
            </p>
          )}
        </FinanceCard>
      </div>

      {/* AUDIENCE BREAKDOWN & PROPERTY TYPE / AMENITY PERCENTAGES */}
      <div className="finance-customer-grid">
        <FinanceCard
          title="Tỷ trọng đối tượng lọc phòng (Guest vs Người đi thuê)"
          description="So sánh số người và số lượt lọc giữa Khách chưa đăng nhập và Người đi thuê"
        >
          <div className="space-y-3">
            <div className="finance-funnel-row">
              <div>
                <span className="font-medium text-navy">Khách chưa đăng nhập (Guest)</span>
                <span>
                  <strong className="text-navy">{searchStats.guestPeople} người</strong> ·{' '}
                  {searchStats.guestLogsCount} lượt lọc{' '}
                  <small className="!font-semibold !text-navy">
                    ({financePercent(searchStats.guestPeoplePct)})
                  </small>
                </span>
              </div>
              <progress value={searchStats.guestPeoplePct} max={100} />
            </div>
            <div className="finance-funnel-row">
              <div>
                <span className="font-medium text-navy">Người đi thuê (Đã đăng nhập)</span>
                <span>
                  <strong className="text-navy">{searchStats.tenantPeople} người</strong> ·{' '}
                  {searchStats.tenantLogsCount} lượt lọc{' '}
                  <small className="!font-semibold !text-navy">
                    ({financePercent(searchStats.tenantPeoplePct)})
                  </small>
                </span>
              </div>
              <progress value={searchStats.tenantPeoplePct} max={100} />
            </div>
          </div>
        </FinanceCard>

        <FinanceCard
          title="Loại hình & Tiện ích được chọn lọc (kèm tỷ lệ %)"
          description="Thống kê từ các tiêu chí loại hình phòng và tiện ích mà Guest & Người đi thuê đã lọc"
        >
          <div className="space-y-3">
            <div>
              <p className="mb-2 text-xs font-semibold text-navy">Loại hình phòng được lọc</p>
              {searchStats.topTypes.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {searchStats.topTypes.map((t) => (
                    <span
                      key={t.label}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 py-1 text-xs font-medium text-navy"
                    >
                      {t.label}
                      <span className="text-muted">({t.peopleCount} người)</span>
                      <strong className="rounded bg-navy px-1.5 py-0.5 text-[10px] text-white">
                        {financePercent(t.pct)}
                      </strong>
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted">Chưa có lượt lọc theo loại hình.</p>
              )}
            </div>
            <div className="border-t border-border pt-3">
              <p className="mb-2 text-xs font-semibold text-navy">Tiện ích được lọc nhiều nhất</p>
              {searchStats.topAmenities.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {searchStats.topAmenities.map((a) => (
                    <span
                      key={a.label}
                      className="inline-flex items-center gap-1 rounded-full bg-info-soft px-2.5 py-1 text-xs font-medium text-navy"
                    >
                      {a.label} · <strong>{a.peopleCount} người</strong> ({financePercent(a.pct)})
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted">Chưa có lượt lọc theo tiện ích.</p>
              )}
            </div>
          </div>
        </FinanceCard>
      </div>

      <FinanceCard
        title="Nhật ký lọc tìm phòng (Guest & Người đi thuê)"
        description="Chỉ ghi nhận khi Guest hoặc Người đi thuê thực sự áp dụng bộ lọc tìm kiếm (bỏ qua khi bộ lọc trống)"
        caption={`${filteredLogs.length} lượt lọc hợp lệ`}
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
              placeholder="Tìm theo vị trí, mức giá, loại hình, mã khách..."
              className="h-9 w-full rounded-lg border border-[#d4dae3] bg-white px-3 text-xs text-ink focus:border-navy focus:outline-none"
            />
          </div>
          <select
            aria-label="Lọc đối tượng người dùng"
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value as 'all' | 'GUEST' | 'TENANT');
              setLogPage(1);
            }}
          >
            <option value="all">Tất cả Guest & Người đi thuê ({validFilterLogs.length})</option>
            <option value="GUEST">Khách chưa đăng nhập ({searchStats.guestLogsCount})</option>
            <option value="TENANT">Người đi thuê ({searchStats.tenantLogsCount})</option>
          </select>
          <select
            aria-label="Lọc kiểu tìm kiếm"
            value={modeFilter}
            onChange={(e) => {
              setModeFilter(e.target.value as 'all' | 'filter' | 'workplace');
              setLogPage(1);
            }}
          >
            <option value="all">Tất cả kiểu lọc</option>
            <option value="filter">Lọc theo bộ lọc tìm kiếm</option>
            <option value="workplace">Lọc theo vị trí nơi làm việc</option>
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
                        {SEARCH_MODE_LABELS[l.searchMode] || 'Lọc tìm kiếm'}
                      </span>
                    </div>
                    <h4 className="mt-1.5 text-sm font-semibold text-navy">
                      {l.keyword || 'Lọc phòng trọ'}
                    </h4>
                  </div>
                  <StatusBadge tone={l.resultsCount > 0 ? 'success' : 'warning'} dot>
                    {l.resultsCount > 0 ? `${l.resultsCount} phòng` : '0 kết quả'}
                  </StatusBadge>
                </div>
                <div className="mt-2 space-y-1 text-xs text-muted">
                  {(l.district || l.province || l.radiusKm) && (
                    <p>
                      <strong className="text-ink">Vị trí lọc:</strong>{' '}
                      {[l.district, l.province].filter(Boolean).join(', ') || 'Toàn quốc'}
                      {l.radiusKm ? ` · Bán kính ${l.radiusKm} km` : ''}
                    </p>
                  )}
                  {(l.propertyType || l.minPrice || l.maxPrice) && (
                    <p>
                      <strong className="text-ink">Mức giá & Loại hình:</strong>{' '}
                      {l.propertyType || 'Mọi loại hình'} ·{' '}
                      {l.minPrice || l.maxPrice
                        ? `${l.minPrice ? financeMoney(l.minPrice) : '0 đ'} – ${l.maxPrice ? financeMoney(l.maxPrice) : 'Trên 12 tr'}`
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
            <p className="finance-note">Không có nhật ký lọc phòng phù hợp.</p>
          )}
        </div>

        {/* Desktop Table */}
        <div className="finance-table-scroll hidden md:block">
          <table className="finance-data-table">
            <thead>
              <tr>
                {[
                  'Thời gian',
                  'Đối tượng (Guest / Người thuê)',
                  'Kiểu lọc',
                  'Tiêu chí đã lọc',
                  'Vị trí quan tâm',
                  'Mức giá & Loại hình',
                  'Kết quả',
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
                        {SEARCH_MODE_LABELS[l.searchMode] || 'Lọc tìm kiếm'}
                      </span>
                    </td>
                    <td className="!text-left">
                      <span className="font-medium text-navy">
                        {l.keyword || 'Lọc theo bộ lọc'}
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
                          {l.maxPrice ? financeMoney(l.maxPrice) : 'Trên 12 tr'}
                        </small>
                      )}
                    </td>
                    <td className="!text-left">
                      <StatusBadge tone={l.resultsCount > 0 ? 'success' : 'warning'} dot>
                        {l.resultsCount > 0 ? `${l.resultsCount} phòng` : '0 kết quả'}
                      </StatusBadge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!visibleLogs.length && (
            <p className="finance-note">Không có nhật ký lọc phòng phù hợp.</p>
          )}
        </div>

        <div className="finance-pagination">
          <span>
            Trang {activeLogPage}/{totalLogPages} · {filteredLogs.length} lượt lọc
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
        Dữ liệu hành vi chỉ thống kê từ Khách chưa đăng nhập (Guest) và Người đi thuê (Tenant) khi
        có áp dụng tiêu chí lọc thực tế (vị trí, mức giá, loại hình, tiện ích...); các lần mở trang
        tìm kiếm với bộ lọc trống được loại bỏ hoàn toàn.
      </p>
    </>
  );
}
