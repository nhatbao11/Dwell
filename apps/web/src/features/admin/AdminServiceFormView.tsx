'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { cloneElement, useEffect, useId, useState, type ReactElement } from 'react';
import { CheckCircle2, Circle, Plus, Trash2 } from '@/components/ui/icons';
import { Alert } from '@/components/ui/Alert';
import { EmptyState } from '@/components/ui/EmptyState';
import { useToast } from '@/components/providers/ToastProvider';
import { useOperations } from './components/OperationsProvider';
import { AdminDialog, Badge, DetailRows, Panel } from './components/AdminUI';
import {
  AUDIENCES,
  BENEFITS,
  emptyPackage,
  packageChecks,
  PACKAGE_STATES,
} from './operations-config';
import { adminDate, adminMoney } from './config';
import type { Audience, BenefitKind, ServicePackage } from './operations-types';

function Field({
  label,
  children,
  hint,
}: {
  label: string;
  children: ReactElement<{ id?: string; 'aria-describedby'?: string }>;
  hint?: string;
}) {
  const id = useId();
  return (
    <div className="block min-w-0 space-y-1.5 text-sm font-medium sm:space-y-2">
      <label htmlFor={id} className="text-[13.5px] text-navy sm:text-sm">
        {label}
      </label>
      {cloneElement(children, { id, 'aria-describedby': hint ? `${id}-hint` : undefined })}
      {hint && (
        <span id={`${id}-hint`} className="block text-xs font-normal leading-5 text-muted">
          {hint}
        </span>
      )}
    </div>
  );
}

const durations = [0, 14, 30, 60, 90, 180, 365];

export function AdminServiceFormView({ packageId }: { packageId?: string }) {
  const { packages, subscriptions, savePackage, events, servicesLoading } = useOperations();
  const original = packages.find((p) => p.id === packageId);
  const [form, setForm] = useState<ServicePackage>(() =>
    original ? structuredClone(original) : emptyPackage(),
  );
  const [baseline, setBaseline] = useState(() => JSON.stringify(original ?? emptyPackage()));
  const [confirm, setConfirm] = useState<'publish' | 'cancel' | null>(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const { notify } = useToast();
  const router = useRouter();

  // Sync form if packages load asynchronously from DB and user hasn't edited yet
  useEffect(() => {
    if (packageId && original && form.id !== original.id) {
      const cloned = structuredClone(original);
      setForm(cloned);
      setBaseline(JSON.stringify(cloned));
    }
  }, [packageId, original, form.id]);

  const locked = Boolean(
    original &&
    subscriptions.some((s) => s.packageId === original.id && !s.id.startsWith('SUB-GRANT-')),
  );
  const dirty = JSON.stringify(form) !== baseline;

  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (dirty && !locked) e.preventDefault();
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty, locked]);

  if (packageId && !original && !servicesLoading)
    return (
      <EmptyState
        title="Không tìm thấy gói dịch vụ"
        description="Gói dịch vụ không tồn tại hoặc đã được thay đổi trên hệ thống."
        actions={
          <Link href="/admin/services" className="admin-button">
            Quay lại Dịch vụ
          </Link>
        }
      />
    );

  const checks = packageChecks(form);
  const missing = checks.filter(([, ok]) => !ok);
  const passedCount = checks.length - missing.length;
  const groups =
    form.audience === 'landlord'
      ? ['Đăng tin', 'Tin nổi bật', 'Quản lý nhiều tin']
      : ['Tìm phòng', 'Tư vấn thuê nhà', 'Hỗ trợ sau thuê'];

  const patch = (value: Partial<ServicePackage>) => {
    setForm((f) => ({ ...f, ...value }));
    setError('');
  };

  async function save(status: ServicePackage['status']) {
    if (!form.name.trim()) {
      setError('Nhập tên gói trước khi lưu bản nháp.');
      return;
    }
    if (status === 'active' && missing.length) {
      setError(`Cần bổ sung: ${missing.map(([label]) => label.toLowerCase()).join('; ')}.`);
      setConfirm(null);
      return;
    }
    setSaving(true);
    setError('');
    try {
      const id = await savePackage({ ...form, status });
      if (!id) {
        setError('Không thể lưu cấu hình này. Kiểm tra thông tin và trạng thái đăng ký của gói.');
        setConfirm(null);
        return;
      }
      setBaseline(JSON.stringify({ ...form, id, status }));
      setConfirm(null);
      notify({
        tone: 'success',
        message: status === 'active' ? 'Đã công bố gói dịch vụ.' : 'Đã lưu bản nháp.',
      });
      router.push('/admin/services');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Không thể lưu gói dịch vụ.');
      setConfirm(null);
    } finally {
      setSaving(false);
    }
  }

  function benefitPatch(id: string, value: Partial<ServicePackage['benefits'][number]>) {
    patch({ benefits: form.benefits.map((b) => (b.id === id ? { ...b, ...value } : b)) });
  }

  const input = (
    key:
      | 'name'
      | 'reference'
      | 'description'
      | 'startsOn'
      | 'endsOn'
      | 'conditions'
      | 'displayName'
      | 'details',
    placeholder = '',
    type = 'text',
    maxLength?: number,
  ) => (
    <input
      className="admin-input"
      aria-label={key === 'name' ? 'Tên gói dịch vụ' : undefined}
      type={type}
      value={form[key]}
      maxLength={maxLength}
      placeholder={placeholder}
      onChange={(e) => patch({ [key]: e.target.value })}
    />
  );

  const packageEvents = original ? events.filter((e) => e.recordId === original.id) : [];

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:gap-3 sm:text-sm">
        <p className="text-muted">
          Quản trị /{' '}
          <Link href="/admin/services" className="hover:underline">
            Dịch vụ
          </Link>{' '}
          / <span className="font-medium text-navy">{original ? form.id : 'Tạo gói dịch vụ'}</span>
        </p>
        <button
          type="button"
          className="admin-link text-xs sm:text-sm"
          onClick={() => (dirty && !locked ? setConfirm('cancel') : router.push('/admin/services'))}
        >
          ← Quay lại Dịch vụ
        </button>
      </div>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-navy sm:text-2xl">
            {original ? 'Chi tiết gói dịch vụ' : 'Tạo gói dịch vụ'}
          </h1>
          <p className="mt-1 text-xs text-muted sm:text-sm">
            Thiết lập thông tin, giá bán, thời hạn và quyền lợi cho gói dịch vụ trên DWELL.
          </p>
        </div>
        <Badge
          tone={
            form.status === 'active' ? 'success' : form.status === 'stopped' ? 'danger' : 'neutral'
          }
        >
          {PACKAGE_STATES[form.status]}
        </Badge>
      </div>

      {locked && (
        <Alert>
          Gói đã có người đăng ký. Giá và quyền lợi được giữ nguyên; dùng “Nhân bản” tại danh sách
          để tạo cấu hình mới.
        </Alert>
      )}

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px] xl:gap-6">
        <div className="min-w-0">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (missing.length) setError(`Cần bổ sung ${missing.length} mục trước khi công bố.`);
              else setConfirm('publish');
            }}
            className="space-y-4"
            noValidate
          >
            <fieldset disabled={locked || saving} className="min-w-0 space-y-4 disabled:opacity-80">
              <Panel
                title="Thông tin cơ bản"
                description="Xác định tên, đối tượng và nhóm dịch vụ."
              >
                <div className="space-y-4 p-3.5 sm:space-y-5 sm:p-5">
                  <Field label="Tên gói dịch vụ *" hint={`${form.name.length}/100`}>
                    {input('name', 'Ví dụ: Gói đăng tin Tiết kiệm', 'text', 100)}
                  </Field>
                  <div className="grid gap-3.5 sm:grid-cols-2 sm:gap-4">
                    <Field label="Mã gói" hint="Hệ thống cấp khi lưu; không thể thay đổi.">
                      <input
                        className="admin-input !bg-slate-50"
                        readOnly
                        value={form.id || 'Tự động cấp khi lưu'}
                      />
                    </Field>
                    <Field
                      label="Mã tham chiếu"
                      hint="Mã ngắn dùng cho quản lý nội bộ, không bắt buộc."
                    >
                      {input('reference', 'Ví dụ: SAVE-12', 'text', 40)}
                    </Field>
                    <Field
                      label="Đối tượng áp dụng *"
                      hint="Đổi đối tượng sẽ đặt lại nhóm và quyền lợi phù hợp."
                    >
                      <select
                        className="admin-input"
                        value={form.audience}
                        onChange={(e) => {
                          const audience = e.target.value as Audience;
                          patch({
                            audience,
                            group: '',
                            benefits: [
                              {
                                id: crypto.randomUUID(),
                                kind: audience === 'landlord' ? 'listing' : 'consultation',
                                quantity: 0,
                                days: 30,
                                condition: '',
                                description: '',
                              },
                            ],
                          });
                        }}
                      >
                        {Object.entries(AUDIENCES).map(([k, v]) => (
                          <option key={k} value={k}>
                            {v}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <Field label="Nhóm dịch vụ *">
                      <select
                        className="admin-input"
                        value={form.group}
                        onChange={(e) => patch({ group: e.target.value })}
                      >
                        <option value="">Chọn nhóm dịch vụ</option>
                        {groups.map((g) => (
                          <option key={g}>{g}</option>
                        ))}
                      </select>
                    </Field>
                  </div>
                  <Field label="Mô tả ngắn" hint={`${form.description.length}/200`}>
                    <textarea
                      className="admin-input"
                      rows={3}
                      maxLength={200}
                      placeholder="Tóm tắt ngắn gọn lợi ích của gói dịch vụ..."
                      value={form.description}
                      onChange={(e) => patch({ description: e.target.value })}
                    />
                  </Field>
                </div>
              </Panel>

              <Panel
                title="Giá bán và thời hạn"
                description="Thời hạn gói được tính từ ngày kích hoạt cho từng đăng ký."
              >
                <div className="grid gap-4 p-3.5 sm:grid-cols-2 sm:gap-5 sm:p-5">
                  <Field label="Loại giá *">
                    <select
                      className="admin-input"
                      value={form.free ? 'free' : 'paid'}
                      onChange={(e) => patch({ free: e.target.value === 'free', price: 0 })}
                    >
                      <option value="paid">Trả phí</option>
                      <option value="free">Miễn phí</option>
                    </select>
                  </Field>
                  <Field label="Giá bán (VND) *" hint="Gói trả phí cần giá lớn hơn 0.">
                    <input
                      className="admin-input"
                      type="number"
                      min={0}
                      value={form.price || ''}
                      disabled={form.free}
                      placeholder={form.free ? '0 (Miễn phí)' : 'Ví dụ: 500000'}
                      onChange={(e) => patch({ price: Number(e.target.value) })}
                    />
                  </Field>
                  <Field label="Thời hạn sử dụng gói *">
                    <select
                      className="admin-input"
                      value={form.duration}
                      onChange={(e) => patch({ duration: Number(e.target.value) })}
                    >
                      {durations.map((d) => (
                        <option key={d} value={d}>
                          {d ? `${d} ngày` : 'Không thời hạn'}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <div className="hidden sm:block" />
                  <Field label="Ngày bắt đầu cung cấp">{input('startsOn', '', 'date')}</Field>
                  <Field
                    label="Ngày kết thúc cung cấp"
                    hint="Để trống nếu không giới hạn lịch nhận đăng ký mới."
                  >
                    {input('endsOn', '', 'date')}
                  </Field>
                  <p className="rounded-lg bg-slate-50 p-3 text-xs leading-5 text-muted sm:col-span-2 sm:leading-6">
                    Lịch cung cấp là khoảng thời gian mở đăng ký mới. Thời hạn gói và số ngày hiển
                    thị mỗi tin là các cấu hình riêng.
                  </p>
                </div>
              </Panel>

              <Panel
                title="Cấu hình quyền lợi"
                description="Xác định quyền lợi nhận được khi sử dụng gói."
                action={
                  <button
                    type="button"
                    className="admin-button"
                    onClick={() =>
                      patch({
                        benefits: [
                          ...form.benefits,
                          {
                            id: crypto.randomUUID(),
                            kind: form.audience === 'landlord' ? 'listing' : 'consultation',
                            quantity: 0,
                            days: 30,
                            condition: '',
                            description: '',
                          },
                        ],
                      })
                    }
                  >
                    <Plus size={14} />
                    Thêm quyền lợi
                  </button>
                }
                footer="Quyền lợi tính theo lượt cần số nguyên dương. Lượt đăng chỉ trừ khi tin được duyệt và xuất bản."
              >
                <div className="space-y-3 p-3.5 sm:p-5">
                  {form.benefits.map((b, i) => (
                    <details
                      key={b.id}
                      open
                      className="overflow-hidden rounded-xl border border-border"
                    >
                      <summary className="cursor-pointer bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-navy sm:p-3">
                        {i + 1}. {BENEFITS[b.kind]} · {b.quantity || 'Chưa cấu hình'} lượt
                      </summary>
                      <div className="grid gap-3.5 p-3.5 sm:grid-cols-2 sm:gap-4 sm:p-4">
                        <Field label="Loại quyền lợi">
                          <select
                            className="admin-input"
                            value={b.kind}
                            onChange={(e) =>
                              benefitPatch(b.id, { kind: e.target.value as BenefitKind })
                            }
                          >
                            {Object.entries(BENEFITS)
                              .filter(([k]) =>
                                form.audience === 'landlord'
                                  ? ['listing', 'featured'].includes(k)
                                  : ['consultation', 'support'].includes(k),
                              )
                              .map(([k, v]) => (
                                <option key={k} value={k}>
                                  {v}
                                </option>
                              ))}
                          </select>
                        </Field>
                        <Field label="Số lượng">
                          <input
                            className="admin-input"
                            type="number"
                            min={1}
                            step={1}
                            placeholder="Ví dụ: 5"
                            value={b.quantity || ''}
                            onChange={(e) =>
                              benefitPatch(b.id, { quantity: Number(e.target.value) })
                            }
                          />
                        </Field>
                        {['listing', 'featured'].includes(b.kind) && (
                          <Field
                            label={
                              b.kind === 'listing' ? 'Số ngày hiển thị mỗi tin' : 'Số ngày nổi bật'
                            }
                          >
                            <input
                              className="admin-input"
                              type="number"
                              min={1}
                              step={1}
                              value={b.days || ''}
                              onChange={(e) => benefitPatch(b.id, { days: Number(e.target.value) })}
                            />
                          </Field>
                        )}
                        <Field label="Điều kiện sử dụng">
                          <input
                            className="admin-input"
                            value={b.condition}
                            onChange={(e) => benefitPatch(b.id, { condition: e.target.value })}
                            placeholder="Không bắt buộc"
                          />
                        </Field>
                        <Field label="Mô tả quyền lợi">
                          <input
                            className="admin-input"
                            value={b.description}
                            placeholder="Ví dụ: Hiển thị 30 ngày kể từ lúc công khai"
                            onChange={(e) => benefitPatch(b.id, { description: e.target.value })}
                          />
                        </Field>
                        <button
                          type="button"
                          className="admin-link self-end !text-error"
                          onClick={() =>
                            patch({ benefits: form.benefits.filter((v) => v.id !== b.id) })
                          }
                        >
                          <Trash2 size={14} />
                          Xóa quyền lợi {i + 1}
                        </button>
                      </div>
                    </details>
                  ))}
                </div>
              </Panel>

              <Panel
                title="Điều kiện áp dụng"
                description="Giới hạn đối tượng nhận gói và lưu ý khi sử dụng."
              >
                <div className="space-y-4 p-3.5 sm:space-y-5 sm:p-5">
                  <Field label="Phạm vi người dùng">
                    <input
                      className="admin-input !bg-slate-50"
                      readOnly
                      value={`Tất cả tài khoản ${AUDIENCES[form.audience]}`}
                    />
                  </Field>
                  <label className="flex items-center gap-3 text-sm text-navy">
                    <input
                      type="checkbox"
                      checked={form.once}
                      onChange={(e) => patch({ once: e.target.checked })}
                    />
                    Chỉ được nhận một lần cho mỗi User ID
                  </label>
                  <Field label="Điều kiện và lưu ý khi sử dụng gói">
                    <textarea
                      className="admin-input"
                      rows={3}
                      placeholder="Ghi chú điều kiện sử dụng hoặc quy định bảo lưu lượt..."
                      value={form.conditions}
                      onChange={(e) => patch({ conditions: e.target.value })}
                    />
                  </Field>
                  <p className="rounded-lg bg-slate-50 p-3 text-xs leading-5 text-muted sm:leading-6">
                    Gói miễn phí mặc định 3 lượt là quyền lợi riêng cấp một lần cho mỗi tài khoản.
                    Tạo gói ở đây không cấp lại hay khấu trừ quyền lợi này.
                  </p>
                </div>
              </Panel>

              <Panel
                title="Nội dung hiển thị"
                description="Chuẩn bị thông tin giới thiệu gói cho người dùng."
              >
                <div className="space-y-4 p-3.5 sm:space-y-5 sm:p-5">
                  <div className="grid gap-3.5 sm:grid-cols-2 sm:gap-4">
                    <Field label="Tên hiển thị">
                      {input('displayName', 'Lấy theo tên gói dịch vụ')}
                    </Field>
                    <Field label="Nhãn gói">
                      <select
                        className="admin-input"
                        value={form.badge}
                        onChange={(e) => patch({ badge: e.target.value })}
                      >
                        {['', 'Phổ biến', 'Tiết kiệm', 'Đề xuất'].map((b) => (
                          <option key={b} value={b}>
                            {b || 'Không có'}
                          </option>
                        ))}
                      </select>
                    </Field>
                  </div>
                  <Field label="Mô tả chi tiết">
                    <textarea
                      className="admin-input"
                      rows={4}
                      placeholder="Giới thiệu chi tiết ưu điểm của gói dịch vụ..."
                      value={form.details}
                      onChange={(e) => patch({ details: e.target.value })}
                    />
                  </Field>
                  <div className="space-y-2.5">
                    <p className="text-sm font-medium text-navy">
                      Điểm nổi bật · {form.highlights.length}/5
                    </p>
                    {form.highlights.map((h, i) => (
                      <div key={i} className="flex gap-2">
                        <input
                          aria-label={`Điểm nổi bật ${i + 1}`}
                          className="admin-input"
                          placeholder={`Điểm nổi bật ${i + 1}...`}
                          value={h}
                          onChange={(e) =>
                            patch({
                              highlights: form.highlights.map((v, j) =>
                                i === j ? e.target.value : v,
                              ),
                            })
                          }
                        />
                        <button
                          type="button"
                          aria-label={`Xóa điểm nổi bật ${i + 1}`}
                          className="admin-button shrink-0"
                          onClick={() =>
                            patch({ highlights: form.highlights.filter((_, j) => j !== i) })
                          }
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      className="admin-link text-xs sm:text-sm"
                      disabled={form.highlights.length >= 5}
                      onClick={() => patch({ highlights: [...form.highlights, ''] })}
                    >
                      + Thêm điểm nổi bật
                    </button>
                  </div>
                  <Field label="Thứ tự hiển thị" hint="Số nguyên không âm (số nhỏ hiển thị trước).">
                    <input
                      className="admin-input"
                      type="number"
                      min={0}
                      step={1}
                      value={form.order}
                      onChange={(e) => patch({ order: Number(e.target.value) })}
                    />
                  </Field>
                </div>
              </Panel>
            </fieldset>

            <Panel
              title="Xác nhận và công bố"
              description="Kiểm tra lại cấu hình và chọn cách lưu gói vào hệ thống."
            >
              <div className="space-y-4 p-3.5 sm:p-5">
                <p className="text-xs leading-5 text-muted sm:text-sm sm:leading-6">
                  Bản nháp chỉ cần tên gói. Công bố cần hoàn tất đủ 8 mục kiểm tra hợp lệ và xác
                  nhận.
                </p>
                {error && <Alert tone="error">{error}</Alert>}
                <div className="flex flex-col gap-2 border-t border-border pt-3.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-end sm:pt-4">
                  <span className="text-xs text-muted sm:mr-auto">
                    {locked
                      ? 'Chỉ đọc (đã có đăng ký)'
                      : dirty
                        ? 'Có thay đổi chưa lưu'
                        : 'Chưa có thay đổi'}
                  </span>
                  <div className="grid grid-cols-3 gap-2 sm:flex sm:items-center">
                    <button
                      type="button"
                      disabled={saving}
                      className="admin-button"
                      onClick={() =>
                        dirty && !locked ? setConfirm('cancel') : router.push('/admin/services')
                      }
                    >
                      Hủy
                    </button>
                    <button
                      disabled={locked || saving}
                      type="button"
                      className="admin-button"
                      onClick={() => void save('draft')}
                    >
                      {saving ? 'Đang lưu…' : 'Lưu bản nháp'}
                    </button>
                    <button
                      disabled={locked || saving}
                      type="submit"
                      className="admin-button admin-button-primary"
                    >
                      {saving ? 'Đang xử lý…' : 'Công bố gói'}
                    </button>
                  </div>
                </div>
              </div>
            </Panel>
          </form>
        </div>

        <aside className="space-y-4 xl:sticky xl:top-5">
          {/* Live Card Preview */}
          <Panel title="Xem trước thẻ gói" description="Giao diện hiển thị tóm tắt cho người dùng.">
            <div className="p-4">
              <div className="rounded-xl border border-navy/20 bg-slate-50/70 p-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-medium uppercase tracking-wide text-muted">
                      {AUDIENCES[form.audience]} {form.group ? `· ${form.group}` : ''}
                    </span>
                    <h3 className="mt-0.5 text-base font-semibold text-navy">
                      {form.displayName.trim() || form.name.trim() || 'Tên gói dịch vụ'}
                    </h3>
                  </div>
                  {form.badge && (
                    <span className="shrink-0 rounded-md bg-navy px-2 py-0.5 text-[11px] font-medium text-gold">
                      {form.badge}
                    </span>
                  )}
                </div>
                <p className="mt-2.5 text-xl font-bold tabular-nums text-navy">
                  {form.free ? 'Miễn phí' : form.price ? adminMoney(form.price) : '0 đ'}
                  <span className="ml-1.5 text-xs font-normal text-muted">
                    / {form.duration ? `${form.duration} ngày` : 'Không thời hạn'}
                  </span>
                </p>
                {form.description && (
                  <p className="mt-2 text-xs leading-5 text-muted">{form.description}</p>
                )}
                <ul className="mt-3 space-y-1.5 border-t border-border pt-2.5 text-xs text-navy">
                  {form.benefits.map((b) => (
                    <li key={b.id} className="flex items-center gap-1.5 font-medium">
                      <CheckCircle2 size={13} className="shrink-0 text-success" />
                      <span>
                        {b.quantity || 0} {BENEFITS[b.kind].toLowerCase()}
                        {['listing', 'featured'].includes(b.kind) ? ` (${b.days} ngày/lượt)` : ''}
                      </span>
                    </li>
                  ))}
                  {form.highlights
                    .filter((h) => h.trim())
                    .map((h, idx) => (
                      <li key={`hl-${idx}`} className="flex items-center gap-1.5 text-muted">
                        <CheckCircle2 size={13} className="shrink-0 text-navy" />
                        <span>{h}</span>
                      </li>
                    ))}
                </ul>
              </div>
            </div>
          </Panel>

          <Panel title="Tóm tắt gói dịch vụ" description="Cập nhật theo dữ liệu đang nhập.">
            <DetailRows
              rows={[
                ['Tên gói', form.name || 'Chưa nhập'],
                ['Đối tượng', AUDIENCES[form.audience]],
                ['Nhóm dịch vụ', form.group || 'Chưa chọn'],
                [
                  'Giá bán',
                  form.free ? 'Miễn phí' : form.price ? adminMoney(form.price) : 'Chưa nhập',
                ],
                ['Thời hạn gói', form.duration ? `${form.duration} ngày` : 'Không thời hạn'],
                [
                  'Quyền lợi',
                  form.benefits
                    .map((b) => `${b.quantity} ${BENEFITS[b.kind].toLowerCase()}`)
                    .join(' · ') || 'Chưa có',
                ],
                ['Điều kiện nhận', form.once ? 'Một lần / tài khoản' : 'Không giới hạn'],
              ]}
            />
          </Panel>

          <Panel title="Kiểm tra trước khi công bố">
            <div className="space-y-3.5 p-4">
              <div className="flex items-center justify-between gap-2">
                <Badge tone={missing.length ? 'warning' : 'success'}>
                  {missing.length ? `Cần bổ sung ${missing.length} mục` : 'Đã đủ thông tin'}
                </Badge>
                <span className="text-xs font-medium tabular-nums text-muted">
                  {passedCount}/{checks.length} đạt
                </span>
              </div>
              <progress
                className="admin-progress"
                value={passedCount}
                max={checks.length}
                aria-label="Tiến độ hoàn thiện cấu hình gói"
              />
              <div className="space-y-2 pt-1">
                {checks.map(([label, ok]) => (
                  <p key={label} className="flex items-center gap-2 text-xs leading-5">
                    {ok ? (
                      <CheckCircle2 size={16} className="shrink-0 text-success" />
                    ) : (
                      <Circle size={16} className="shrink-0 text-muted" />
                    )}
                    <span className={ok ? 'text-navy' : 'text-muted'}>{label}</span>
                  </p>
                ))}
              </div>
            </div>
          </Panel>

          {original && (
            <Panel title="Lịch sử gói">
              <div className="space-y-2.5 p-4 text-xs text-muted">
                {packageEvents.length > 0 ? (
                  packageEvents.map((e) => (
                    <div key={e.id} className="border-b border-border/60 pb-2 last:border-b-0">
                      <p className="font-medium text-navy">{e.body}</p>
                      <p className="mt-0.5 text-[11px] text-muted">
                        {e.author} · {adminDate(e.at, true)}
                      </p>
                    </div>
                  ))
                ) : (
                  <p>Chưa có lịch sử cập nhật cho gói này.</p>
                )}
                <Link className="admin-link pt-1" href="/admin/services">
                  Xem đăng ký trong Dịch vụ →
                </Link>
              </div>
            </Panel>
          )}
        </aside>
      </div>

      {confirm && (
        <AdminDialog
          open
          onClose={() => setConfirm(null)}
          title={confirm === 'cancel' ? 'Rời khỏi khi chưa lưu?' : 'Công bố gói dịch vụ?'}
        >
          <p className="text-sm leading-6">
            {confirm === 'cancel'
              ? 'Những thay đổi chưa lưu sẽ bị bỏ.'
              : `Gói “${form.name}” sẽ được lưu và chuyển sang trạng thái Đang cung cấp trên hệ thống.`}
          </p>
          <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button type="button" className="admin-button" onClick={() => setConfirm(null)}>
              Quay lại
            </button>
            <button
              type="button"
              disabled={saving}
              className="admin-button admin-button-primary"
              onClick={() =>
                confirm === 'cancel' ? router.push('/admin/services') : void save('active')
              }
            >
              {confirm === 'cancel' ? 'Bỏ thay đổi' : 'Xác nhận công bố'}
            </button>
          </div>
        </AdminDialog>
      )}
    </div>
  );
}
