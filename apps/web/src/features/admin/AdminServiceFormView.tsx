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
import { adminMoney } from './config';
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
    <div className="block min-w-0 space-y-2 text-sm font-medium">
      <label htmlFor={id}>{label}</label>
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
  const { packages, subscriptions, savePackage, events } = useOperations();
  const original = packages.find((p) => p.id === packageId);
  const [form, setForm] = useState<ServicePackage>(() =>
    original ? structuredClone(original) : emptyPackage(),
  );
  const [baseline, setBaseline] = useState(() => JSON.stringify(original ?? emptyPackage()));
  const [confirm, setConfirm] = useState<'publish' | 'cancel' | null>(null),
    [error, setError] = useState('');
  const { notify } = useToast();
  const router = useRouter();
  const locked = Boolean(original && subscriptions.some((s) => s.packageId === original.id));
  const dirty = JSON.stringify(form) !== baseline;
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (dirty && !locked) e.preventDefault();
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty, locked]);
  if (packageId && !original)
    return (
      <EmptyState
        title="Không tìm thấy gói dịch vụ"
        description="Gói tạo trong bản mẫu sẽ được khôi phục về dữ liệu ban đầu khi tải lại trang."
        actions={
          <Link href="/admin/services" className="admin-button">
            Quay lại Dịch vụ
          </Link>
        }
      />
    );
  const checks = packageChecks(form),
    missing = checks.filter(([, ok]) => !ok);
  const groups =
    form.audience === 'landlord'
      ? ['Đăng tin', 'Tin nổi bật', 'Quản lý nhiều tin']
      : ['Tìm phòng', 'Tư vấn thuê nhà', 'Hỗ trợ sau thuê'];
  const patch = (value: Partial<ServicePackage>) => {
    setForm((f) => ({ ...f, ...value }));
    setError('');
  };
  function save(status: ServicePackage['status']) {
    if (!form.name.trim()) {
      setError('Nhập tên gói trước khi lưu bản nháp.');
      return;
    }
    if (status === 'active' && missing.length) {
      setError(`Cần bổ sung: ${missing.map(([label]) => label.toLowerCase()).join('; ')}.`);
      setConfirm(null);
      return;
    }
    const id = savePackage({ ...form, status });
    if (!id) {
      setError('Không thể lưu cấu hình này. Kiểm tra thông tin và trạng thái đăng ký của gói.');
      setConfirm(null);
      return;
    }
    setBaseline(JSON.stringify({ ...form, id, status }));
    setConfirm(null);
    notify({
      message: status === 'active' ? 'Đã công bố gói trong danh mục mẫu.' : 'Đã lưu bản nháp.',
    });
    router.push('/admin/services');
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
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap justify-between gap-3 text-sm">
        <p className="text-muted">Quản trị / Dịch vụ / {original ? form.id : 'Tạo gói dịch vụ'}</p>
        <button
          className="admin-link"
          onClick={() => (dirty && !locked ? setConfirm('cancel') : router.push('/admin/services'))}
        >
          ← Quay lại Dịch vụ
        </button>
      </div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">
            {original ? 'Chi tiết gói dịch vụ' : 'Tạo gói dịch vụ'}
          </h1>
          <p className="mt-1 text-sm text-muted">
            Thiết lập thông tin, giá bán và quyền lợi cho gói dịch vụ.
          </p>
        </div>
        <Badge>{PACKAGE_STATES[form.status]}</Badge>
      </div>
      {locked && (
        <Alert>
          Gói đã có người đăng ký. Giá và quyền lợi được giữ nguyên; dùng “Nhân bản” tại danh sách
          để tạo cấu hình mới.
        </Alert>
      )}
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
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
            <fieldset disabled={locked} className="min-w-0 space-y-4 disabled:opacity-80">
              <Panel
                title="Thông tin cơ bản"
                description="Xác định tên, đối tượng và nhóm dịch vụ."
              >
                <div className="space-y-5 p-5">
                  <Field label="Tên gói dịch vụ *" hint={`${form.name.length}/100`}>
                    {input('name', 'Ví dụ: Gói đăng tin Tiết kiệm', 'text', 100)}
                  </Field>
                  <div className="grid gap-4 sm:grid-cols-2">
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
                <div className="grid gap-5 p-5 sm:grid-cols-2">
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
                  <p className="rounded-lg bg-slate-50 p-3 text-xs leading-6 text-muted sm:col-span-2">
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
                <div className="space-y-3 p-5">
                  {form.benefits.map((b, i) => (
                    <details key={b.id} open className="rounded-lg border border-border">
                      <summary className="cursor-pointer bg-slate-50 p-3 text-sm font-medium">
                        {i + 1}. {BENEFITS[b.kind]} · {b.quantity || 'Chưa cấu hình'} lượt
                      </summary>
                      <div className="grid gap-4 p-4 sm:grid-cols-2">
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
                <div className="space-y-5 p-5">
                  <Field label="Phạm vi người dùng">
                    <input
                      className="admin-input"
                      readOnly
                      value={`Tất cả tài khoản ${AUDIENCES[form.audience]}`}
                    />
                  </Field>
                  <label className="flex items-center gap-3 text-sm">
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
                      value={form.conditions}
                      onChange={(e) => patch({ conditions: e.target.value })}
                    />
                  </Field>
                  <p className="rounded-lg bg-slate-50 p-3 text-xs leading-6 text-muted">
                    Gói miễn phí mặc định 3 lượt là quyền lợi riêng cấp một lần cho mỗi tài khoản.
                    Tạo gói ở đây không cấp lại hay khấu trừ quyền lợi này.
                  </p>
                </div>
              </Panel>
              <Panel
                title="Nội dung hiển thị"
                description="Chuẩn bị thông tin giới thiệu gói cho người dùng."
              >
                <div className="space-y-5 p-5">
                  <div className="grid gap-4 sm:grid-cols-2">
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
                      value={form.details}
                      onChange={(e) => patch({ details: e.target.value })}
                    />
                  </Field>
                  <p className="text-sm font-medium">Điểm nổi bật · {form.highlights.length}/5</p>
                  {form.highlights.map((h, i) => (
                    <div key={i} className="flex gap-2">
                      <input
                        aria-label={`Điểm nổi bật ${i + 1}`}
                        className="admin-input"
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
                        className="admin-button"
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
                    className="admin-link"
                    disabled={form.highlights.length >= 5}
                    onClick={() => patch({ highlights: [...form.highlights, ''] })}
                  >
                    + Thêm điểm nổi bật
                  </button>
                  <Field label="Thứ tự hiển thị" hint="Số nguyên không âm.">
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
              description="Kiểm tra lại cấu hình và chọn cách lưu gói."
            >
              <div className="space-y-4 p-5">
                <p className="text-sm leading-6 text-muted">
                  Bản nháp chỉ cần tên gói. Công bố cần cấu hình hợp lệ và xác nhận.
                </p>
                {error && <Alert tone="error">{error}</Alert>}
                <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border pt-4">
                  <span className="w-full text-xs text-muted sm:mr-auto sm:w-auto">
                    {locked ? 'Chỉ đọc' : dirty ? 'Có thay đổi chưa lưu' : 'Chưa có thay đổi'}
                  </span>
                  <button
                    type="button"
                    className="admin-button"
                    onClick={() =>
                      dirty && !locked ? setConfirm('cancel') : router.push('/admin/services')
                    }
                  >
                    Hủy
                  </button>
                  <button
                    disabled={locked}
                    type="button"
                    className="admin-button"
                    onClick={() => save('draft')}
                  >
                    Lưu bản nháp
                  </button>
                  <button
                    disabled={locked}
                    type="submit"
                    className="admin-button admin-button-primary"
                  >
                    Công bố gói
                  </button>
                </div>
                <p className="rounded-lg bg-slate-50 p-3 text-xs leading-5 text-muted">
                  Thao tác chỉ cập nhật danh mục mẫu, không tạo đăng ký hoặc giao dịch thanh toán.
                </p>
              </div>
            </Panel>
          </form>
        </div>
        <aside className="space-y-4 xl:sticky xl:top-5">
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
            <div className="space-y-4 p-4">
              <Badge tone={missing.length ? 'warning' : 'success'}>
                {missing.length ? `Cần bổ sung ${missing.length} mục` : 'Đã đủ thông tin'}
              </Badge>
              {checks.map(([label, ok]) => (
                <p key={label} className="flex items-center gap-2 text-xs leading-5">
                  {ok ? (
                    <CheckCircle2 size={16} className="shrink-0 text-success" />
                  ) : (
                    <Circle size={16} className="shrink-0 text-muted" />
                  )}
                  {label}
                </p>
              ))}
            </div>
          </Panel>
          {original && (
            <Panel title="Lịch sử gói">
              <div className="space-y-2 p-4 text-xs text-muted">
                {events
                  .filter((e) => e.recordId === original.id)
                  .map((e) => (
                    <p key={e.id}>{e.body}</p>
                  ))}
                <Link className="admin-link" href="/admin/services">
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
              : `Gói “${form.name}” sẽ chuyển sang Đang cung cấp trong danh mục mẫu.`}
          </p>
          <div className="mt-5 flex justify-end gap-2">
            <button className="admin-button" onClick={() => setConfirm(null)}>
              Quay lại
            </button>
            <button
              className="admin-button admin-button-primary"
              onClick={() =>
                confirm === 'cancel' ? router.push('/admin/services') : save('active')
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
