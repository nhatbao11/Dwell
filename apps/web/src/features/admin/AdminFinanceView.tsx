'use client';
import { getErrorMessage } from '@/lib/errors';
import { useCallback, useEffect, useState } from 'react';
import {
  ChevronDown,
  CircleCheck,
  Download,
  Info,
  Loader2,
  Plus,
  RotateCcw,
} from '@/components/ui/icons';
import { Alert } from '@/components/ui/Alert';
import { useToast } from '@/components/providers/ToastProvider';
import { accessRequest } from '@/lib/auth-session';
import type { FinancePreviewData } from './finance-types';
import {
  financeRange,
  summarizeFinance,
  financePackages,
  financeBuckets,
  FINANCE_PERIODS,
  FINANCE_REPORTS,
  financeMoney,
  type FinanceReport,
} from './finance-model';
import { FinanceOverview } from './components/FinanceOverview';
import { FinanceAnalysis } from './components/FinanceAnalysis';
import { FinanceCustomers } from './components/FinanceCustomers';
import { FinanceReports } from './components/FinanceReports';
import { AdminDialog } from './components/AdminUI';
import { handleTabKey } from './components/OperationsUI';
import { adminDate } from './config';
import { exportCsv } from './operations-config';
import './finance.css';

const tabs = ['Tổng quan', 'Phân tích doanh số', 'Khách hàng & Hành vi', 'Báo cáo & Đối soát'];

export function AdminFinanceView({ data }: { data: FinancePreviewData }) {
  const [liveData, setLiveData] = useState<FinancePreviewData>(data);
  const [loading, setLoading] = useState(true);
  const [syncedWithDb, setSyncedWithDb] = useState(false);
  const [reconcilingId, setReconcilingId] = useState<string | null>(null);

  const [tab, setTab] = useState(0),
    [period, setPeriod] = useState('30'),
    [from, setFrom] = useState(() =>
      new Date(Date.now() - 29 * 86400000).toISOString().slice(0, 10),
    ),
    [to, setTo] = useState(() => new Date().toISOString().slice(0, 10)),
    [pkg, setPkg] = useState('all'),
    [status, setStatus] = useState('all'),
    [exportOpen, setExportOpen] = useState(false),
    [report, setReport] = useState<FinanceReport>('sales');

  // Create transaction modal state
  const [createOpen, setCreateOpen] = useState(false);
  const [newUserId, setNewUserId] = useState('');
  const [newPkgId, setNewPkgId] = useState('');
  const [newPayStatus, setNewPayStatus] = useState<
    'Đã thanh toán' | 'Cần đối soát' | 'Chờ thanh toán'
  >('Đã thanh toán');
  const [creating, setCreating] = useState(false);

  const { notify } = useToast();

  const refreshFinance = useCallback(
    async (showToast = false) => {
      if (showToast) setLoading(true);
      try {
        const res = await accessRequest<FinancePreviewData>('', 'GET', undefined, {
          resource: 'admin/finance',
          cache: false,
        });
        if (res.success && res.data) {
          setLiveData(res.data);
          setSyncedWithDb(true);
          if (res.data.users && res.data.users.length > 0) {
            setNewUserId((prev) => prev || res.data!.users![0].id);
          }
          if (res.data.packages && res.data.packages.length > 0) {
            setNewPkgId((prev) => prev || res.data!.packages[0].id);
          }
          if (showToast) {
            notify({
              tone: 'success',
              message: 'Đã đồng bộ dữ liệu tài chính.',
            });
          }
        }
      } catch {
        if (showToast) {
          notify({
            tone: 'error',
            message: 'Mất kết nối. Đang dùng bản lưu.',
          });
        }
      } finally {
        setLoading(false);
      }
    },
    [notify],
  );

  useEffect(() => {
    let active = true;
    async function loadInitial() {
      try {
        const res = await accessRequest<FinancePreviewData>('', 'GET', undefined, {
          resource: 'admin/finance',
          cache: false,
        });
        if (!active) return;
        if (res.success && res.data) {
          setLiveData(res.data);
          setSyncedWithDb(true);
          if (res.data.users && res.data.users.length > 0) {
            setNewUserId((prev) => prev || res.data!.users![0].id);
          }
          if (res.data.packages && res.data.packages.length > 0) {
            setNewPkgId((prev) => prev || res.data!.packages[0].id);
          }
        }
      } catch {
        // Keep initial empty state if offline
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadInitial();
    return () => {
      active = false;
    };
  }, []);

  const range = financeRange(liveData.snapshot, period, from, to),
    current = summarizeFinance(
      liveData.sessions,
      range.start,
      Math.min(range.end, Date.parse(liveData.snapshot)),
    ),
    previous = summarizeFinance(liveData.sessions, range.previousStart, range.previousEnd),
    rows = financePackages(liveData, current),
    points = financeBuckets(range, liveData.sessions);

  const rangeLabel = range.valid
    ? `${adminDate(new Date(range.start).toISOString())} – ${adminDate(new Date(range.end).toISOString())}`
    : 'Khoảng thời gian chưa hợp lệ';

  async function handleReconcile(sid: string) {
    setReconcilingId(sid);
    try {
      const res = await accessRequest<FinancePreviewData['sessions'][number]>(
        `/sessions/${encodeURIComponent(sid)}`,
        'PATCH',
        { recon: 'Đã đối soát', payStatus: 'Đã thanh toán' },
        { resource: 'admin/finance' },
      );
      if (res.success && res.data) {
        setLiveData((prev) => ({
          ...prev,
          sessions: prev.sessions.map((s) => (s.sid === sid ? res.data! : s)),
        }));
        notify({
          tone: 'success',
          message: 'Đã xác nhận đối soát.',
        });
      }
    } catch (error) {
      notify({
        tone: 'error',
        message: getErrorMessage(error, 'Không cập nhật được đối soát.'),
      });
    } finally {
      setReconcilingId(null);
    }
  }

  async function handleCreateSession(e: React.FormEvent) {
    e.preventDefault();
    const targetUserId = newUserId.trim() || liveData.users?.[0]?.id || '';
    const targetPkgId = newPkgId || liveData.packages[0]?.id || '';
    if (!targetUserId || !targetPkgId) {
      notify({
        tone: 'error',
        message: 'Kiểm tra khách hàng và gói dịch vụ.',
      });
      return;
    }
    const matchedUser = liveData.users?.find((u) => u.id === targetUserId);
    setCreating(true);
    try {
      const res = await accessRequest<FinancePreviewData['sessions'][number]>(
        '/sessions',
        'POST',
        {
          userId: targetUserId,
          userName: matchedUser?.fullName || targetUserId,
          packageId: targetPkgId,
          payStatus: newPayStatus,
          stoppedAt: 5,
        },
        { resource: 'admin/finance' },
      );
      if (res.success && res.data) {
        setLiveData((prev) => ({
          ...prev,
          sessions: [res.data!, ...prev.sessions],
          snapshot: new Date().toISOString(),
        }));
        setCreateOpen(false);
        notify({
          tone: 'success',
          message: 'Đã tạo đơn hàng.',
        });
      }
    } catch (error) {
      notify({
        tone: 'error',
        message: getErrorMessage(error, 'Không tạo được giao dịch.'),
      });
    } finally {
      setCreating(false);
    }
  }

  function doExport(type: FinanceReport) {
    let records: (string | number)[][] = [];
    if (type === 'sales')
      records = [
        ['Mốc thời gian', 'Doanh số đã xác minh'],
        ...points.map((p) => [p.label, p.value]),
      ];
    if (type === 'package')
      records = [
        [
          'Service Package ID',
          'Tên gói',
          'Giá hiện tại',
          'Số gói đã bán',
          'Doanh số',
          'Tỷ trọng %',
          'Số người mua',
        ],
        ...rows.map((p) => [
          p.id,
          p.name,
          p.price,
          p.orders,
          p.gross,
          p.share.toFixed(1),
          p.buyers,
        ]),
      ];
    if (type === 'orders')
      records = [
        [
          'Order ID',
          'Ngày',
          'User ID',
          'Khách hàng',
          'Gói',
          'Số tiền xác minh',
          'Trạng thái thanh toán',
          'Đối soát',
          'Kích hoạt',
          'Hóa đơn',
        ],
        ...current.list
          .filter((s) => s.order)
          .map((s) => [
            s.order,
            adminDate(s.at),
            s.userId,
            s.userName || s.userId,
            s.pkg.name,
            s.verified ?? '',
            s.payStatus,
            s.recon,
            s.activation,
            s.invoice,
          ]),
      ];
    if (type === 'customers')
      records = [
        ['User ID', 'Số đơn đã thanh toán', 'Doanh số', 'Lần mua đầu tiên', 'Loại trong kỳ'],
        ...current.buyers.map((id) => {
          const list = current.paid.filter((s) => s.userId === id),
            first = liveData.sessions
              .filter((s) => s.userId === id && s.payStatus === 'Đã thanh toán')
              .map((s) => s.at)
              .sort()[0];
          return [
            id,
            list.length,
            list.reduce((t, s) => t + (s.verified ?? 0), 0),
            adminDate(first),
            Date.parse(first) >= range.start ? 'Mua mới' : 'Mua lại',
          ];
        }),
      ];
    if (type === 'recon')
      records = [
        [
          'Ngày',
          'Order ID',
          'Payment ID',
          'Dự kiến',
          'Xác minh',
          'Chênh lệch',
          'Trạng thái đối soát',
        ],
        ...current.list
          .filter((s) => s.verified !== null)
          .map((s) => [
            adminDate(s.at),
            s.order,
            `PAY-${s.sid.slice(4)}`,
            s.expected ?? '',
            s.verified ?? '',
            (s.verified ?? 0) - (s.expected ?? 0),
            s.recon,
          ]),
      ];
    if (type === 'searches') {
      const logs = liveData.searchLogs ?? [];
      records = [
        [
          'Thời gian',
          'Người dùng',
          'Loại hành vi',
          'Từ khóa / Vị trí',
          'Tỉnh / Thành',
          'Phường / Khu vực',
          'Loại hình',
          'Giá tối thiểu',
          'Giá tối đa',
          'Bán kính (km)',
          'Số phòng kết quả',
        ],
        ...logs.map((l) => [
          adminDate(l.createdAt, true),
          l.userName,
          l.searchMode,
          l.keyword,
          l.province,
          l.district,
          l.propertyType,
          l.minPrice ?? '',
          l.maxPrice ?? '',
          l.radiusKm ?? '',
          l.resultsCount,
        ]),
      ];
    }

    if (records.length <= 1 || (type !== 'searches' && !current.list.length)) {
      notify({ tone: 'info', message: 'Không có dữ liệu theo bộ lọc.' });
      return;
    }
    const name = `dwell-${type}-${adminDate(new Date(range.start).toISOString()).replaceAll('/', '-')}_${adminDate(new Date(range.end).toISOString()).replaceAll('/', '-')}.csv`;
    exportCsv(name, records);
    notify({ tone: 'success', message: 'Đã xuất báo cáo CSV.' });
  }

  function openExport(type: FinanceReport = 'sales') {
    setReport(type);
    setExportOpen(true);
  }

  const selectedPkgObj = liveData.packages.find((p) => p.id === newPkgId) ?? liveData.packages[0];

  return (
    <div className="finance-workspace">
      <div className="finance-topbar">
        <nav aria-label="Đường dẫn tài chính">
          <span>Quản trị</span>
          <span>/</span>
          <strong>Tài chính & Hành vi</strong>
        </nav>
        <div className="finance-toolbar">
          <div className="finance-period">
            <select
              aria-label="Thời gian tài chính"
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
            >
              {FINANCE_PERIODS.map(([value, label]) => (
                <option value={value} key={value}>
                  {label}
                </option>
              ))}
            </select>
            <ChevronDown size={13} />
          </div>
          {period === 'custom' && (
            <div className="finance-custom">
              <input
                aria-label="Từ ngày"
                type="date"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
              />
              <span>→</span>
              <input
                aria-label="Đến ngày"
                type="date"
                value={to}
                onChange={(e) => setTo(e.target.value)}
              />
            </div>
          )}
          <button
            type="button"
            className="finance-icon-button"
            aria-label="Làm mới dữ liệu"
            title="Làm mới dữ liệu từ DB"
            disabled={loading}
            onClick={() => void refreshFinance(true)}
          >
            {loading ? <Loader2 size={14} className="animate-spin" /> : <RotateCcw size={14} />}
          </button>
          <button
            type="button"
            className="rounded-lg border border-navy/20 bg-white px-3 text-xs font-semibold text-navy hover:border-navy hover:bg-surface"
            onClick={() => setCreateOpen(true)}
          >
            <Plus size={13} />
            Ghi nhận giao dịch
          </button>
          <button
            type="button"
            className="finance-primary"
            disabled={!range.valid}
            onClick={() => openExport()}
          >
            <Download size={13} />
            Xuất báo cáo
          </button>
        </div>
      </div>

      <div className="finance-heading">
        <div>
          <h1>Tài chính & Hành vi người dùng</h1>
          <p>
            Theo dõi doanh số thực tế, đối soát thanh toán, phễu chuyển đổi và nhu cầu tìm kiếm
            phòng trọ trên DWELL.
          </p>
        </div>
        <div className="finance-range">
          <span className={syncedWithDb ? '!bg-success-soft !text-success' : undefined}>
            {syncedWithDb ? <CircleCheck size={12} /> : <Info size={12} />}
            {syncedWithDb ? 'Dữ liệu thật · PostgreSQL' : 'Đang đồng bộ DB'}
          </span>
          <small>{rangeLabel}</small>
        </div>
      </div>

      <div className="finance-tabs-row">
        <div className="finance-tabs" role="tablist" aria-label="Báo cáo tài chính">
          {tabs.map((label, i) => (
            <button
              type="button"
              key={label}
              id={`finance-tab-${i}`}
              role="tab"
              aria-controls={`finance-panel-${i}`}
              aria-selected={tab === i}
              tabIndex={tab === i ? 0 : -1}
              onKeyDown={(e) => handleTabKey(e, i, tabs.length, setTab)}
              onClick={() => setTab(i)}
            >
              {label}
            </button>
          ))}
        </div>
        <p>Cập nhật {adminDate(liveData.snapshot, true)} · Giờ Việt Nam (UTC+7)</p>
      </div>

      {!range.valid ? (
        <Alert tone="error">Chọn khoảng thời gian hợp lệ, tối đa 366 ngày.</Alert>
      ) : (
        <div
          className="finance-content"
          id={`finance-panel-${tab}`}
          role="tabpanel"
          aria-labelledby={`finance-tab-${tab}`}
        >
          {tab === 0 && (
            <FinanceOverview
              current={current}
              previous={previous}
              rows={rows}
              points={points}
              end={range.end}
              onSelectTab={setTab}
            />
          )}
          {tab === 1 && (
            <FinanceAnalysis
              rows={rows}
              current={current}
              previous={previous}
              pkg={pkg}
              setPkg={setPkg}
              status={status}
              setStatus={setStatus}
            />
          )}
          {tab === 2 && (
            <FinanceCustomers
              current={current}
              sessions={liveData.sessions}
              rows={rows}
              start={range.start}
              searchLogs={liveData.searchLogs ?? []}
            />
          )}
          {tab === 3 && (
            <FinanceReports
              key={`${period}-${from}-${to}`}
              current={current}
              onExport={openExport}
              onReconcile={handleReconcile}
              reconcilingId={reconcilingId}
            />
          )}
        </div>
      )}

      {/* Modal: Ghi nhận giao dịch mới */}
      <AdminDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Ghi nhận giao dịch gói dịch vụ"
      >
        <form onSubmit={(e) => void handleCreateSession(e)} className="space-y-4">
          <p className="finance-dialog-note">
            Tạo bản ghi giao dịch thật vào bảng <code>dwell.finance_sessions</code>. Nếu chọn{' '}
            <strong>Đã thanh toán</strong>, hệ thống tự động cộng lượt đăng tin tương ứng cho tài
            khoản chủ trọ.
          </p>

          <label className="block text-xs font-medium text-navy">
            Khách hàng / Chủ trọ
            {liveData.users && liveData.users.length > 0 ? (
              <select
                className="mt-1.5 !w-full"
                value={newUserId}
                onChange={(e) => setNewUserId(e.target.value)}
              >
                {liveData.users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.fullName} ({u.email || u.phone})
                  </option>
                ))}
              </select>
            ) : (
              <input
                type="text"
                className="mt-1.5 h-9 w-full rounded-lg border border-[#d4dae3] px-3 text-xs"
                value={newUserId}
                onChange={(e) => setNewUserId(e.target.value)}
                placeholder="Nhập User ID..."
              />
            )}
          </label>

          <label className="block text-xs font-medium text-navy">
            Gói dịch vụ
            <select
              className="mt-1.5 !w-full"
              value={newPkgId}
              onChange={(e) => setNewPkgId(e.target.value)}
            >
              {liveData.packages.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} — {financeMoney(p.price)} ({p.credits} lượt · {p.term} ngày)
                </option>
              ))}
            </select>
          </label>

          <label className="block text-xs font-medium text-navy">
            Trạng thái thanh toán
            <select
              className="mt-1.5 !w-full"
              value={newPayStatus}
              onChange={(e) =>
                setNewPayStatus(
                  e.target.value as 'Đã thanh toán' | 'Cần đối soát' | 'Chờ thanh toán',
                )
              }
            >
              <option value="Đã thanh toán">Đã thanh toán (Xác minh & kích hoạt ngay)</option>
              <option value="Cần đối soát">Cần đối soát (Chờ kiểm tra sao kê)</option>
              <option value="Chờ thanh toán">Chờ thanh toán (Khách vừa mở QR)</option>
            </select>
          </label>

          {selectedPkgObj && (
            <div className="rounded-xl border border-border bg-surface p-3 text-xs">
              <div className="flex justify-between">
                <span className="text-muted">Số tiền gói:</span>
                <strong className="text-navy">{financeMoney(selectedPkgObj.price)}</strong>
              </div>
              <div className="mt-1 flex justify-between">
                <span className="text-muted">Quyền lợi cộng thêm:</span>
                <strong className="text-navy">
                  +{selectedPkgObj.credits} lượt đăng tin ({selectedPkgObj.term} ngày)
                </strong>
              </div>
            </div>
          )}

          <div className="finance-dialog-actions">
            <button type="button" onClick={() => setCreateOpen(false)}>
              Hủy
            </button>
            <button type="submit" disabled={creating} className="finance-primary">
              {creating ? 'Đang lưu...' : 'Lưu giao dịch'}
            </button>
          </div>
        </form>
      </AdminDialog>

      {/* Modal: Xuất báo cáo CSV */}
      <AdminDialog open={exportOpen} onClose={() => setExportOpen(false)} title="Xuất báo cáo">
        <p className="finance-dialog-note">Khoảng thời gian: {rangeLabel}</p>
        <div className="finance-report-choices">
          {Object.entries(FINANCE_REPORTS).map(([value, label]) => (
            <label key={value}>
              <input
                type="radio"
                name="finance-report"
                value={value}
                checked={report === value}
                onChange={() => setReport(value as FinanceReport)}
              />
              {label}
            </label>
          ))}
        </div>
        <p className="finance-note">
          Tệp CSV UTF-8 có BOM. Chỉ xuất dữ liệu trong phạm vi lọc; không xuất tệp rỗng.
        </p>
        <div className="finance-dialog-actions">
          <button type="button" onClick={() => setExportOpen(false)}>
            Hủy
          </button>
          <button
            type="button"
            className="finance-primary"
            onClick={() => {
              setExportOpen(false);
              doExport(report);
            }}
          >
            Xuất tệp
          </button>
        </div>
      </AdminDialog>
    </div>
  );
}
