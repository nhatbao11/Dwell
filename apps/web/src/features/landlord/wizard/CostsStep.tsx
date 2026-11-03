import { Plus, Trash2 } from '@/components/ui/icons';
import { Field, Choice, FormSection } from './Fields';
import type { StepProps } from './PropertySteps';
import type { FeeMode, DraftFee } from './model';
const modes: { value: FeeMode; label: string }[] = [
  { value: 'FIXED', label: 'Cố định' },
  { value: 'USAGE', label: 'Theo sử dụng' },
  { value: 'NEGOTIATED', label: 'Thỏa thuận' },
  { value: 'UNKNOWN', label: 'Chưa cung cấp' },
];
export function CostsStep({ draft: d, update: u, errors: e }: StepProps) {
  function fee(id: string, key: keyof DraftFee, value: string) {
    u(
      'fees',
      d.fees.map((f) => (f.id === id ? { ...f, [key]: value } : f)),
    );
  }
  return (
    <div className="space-y-8">
      <Field
        label="Tiền thuê mỗi tháng (đ/tháng)"
        required
        hint="Giá thuê chưa gồm các khoản phí bên dưới."
        error={e.rent}
      >
        <input
          aria-label="Tiền thuê mỗi tháng"
          type="number"
          inputMode="numeric"
          min="1"
          className="auth-input max-w-xs"
          value={d.rent}
          onChange={(ev) => u('rent', ev.target.value)}
        />
      </Field>
      <FormSection title="Các khoản phí định kỳ" hint="Mỗi khoản có số tiền và cách tính riêng">
        {d.fees.map((f, i) => (
          <div key={f.id} className="space-y-3 border-b border-border pb-5 last:border-0">
            <div className="flex items-center justify-between gap-3">
              {i < 6 ? (
                <h3 className="text-sm font-medium text-navy">{f.name}</h3>
              ) : (
                <input
                  aria-label="Tên khoản phí bổ sung"
                  className="auth-input max-w-xs"
                  value={f.name}
                  onChange={(ev) => fee(f.id, 'name', ev.target.value)}
                />
              )}{' '}
              {i >= 6 && (
                <button
                  type="button"
                  aria-label={`Xóa khoản phí ${f.name}`}
                  className="icon-button text-error"
                  onClick={() =>
                    u(
                      'fees',
                      d.fees.filter((v) => v.id !== f.id),
                    )
                  }
                >
                  <Trash2 size={16} />
                </button>
              )}
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={`Số tiền ${f.name}`} error={e[f.id]}>
                <input
                  aria-label={`Số tiền ${f.name}`}
                  type="number"
                  inputMode="numeric"
                  min="0"
                  disabled={f.mode === 'UNKNOWN' || f.mode === 'NEGOTIATED'}
                  placeholder={
                    f.mode === 'UNKNOWN'
                      ? 'Chưa cung cấp'
                      : f.mode === 'NEGOTIATED'
                        ? 'Thỏa thuận'
                        : 'Nhập số tiền'
                  }
                  className="auth-input disabled:bg-surface"
                  value={f.mode === 'UNKNOWN' || f.mode === 'NEGOTIATED' ? '' : f.amount}
                  onChange={(ev) => fee(f.id, 'amount', ev.target.value)}
                />
              </Field>
              <Field label={`Đơn vị ${f.name}`}>
                <select
                  aria-label={`Đơn vị ${f.name}`}
                  className="auth-input"
                  value={f.unit}
                  onChange={(ev) => fee(f.id, 'unit', ev.target.value)}
                >
                  {['đ/tháng', 'đ/kWh', 'đ/m³', 'đ/người/tháng', 'đ/xe/tháng', 'đ/lần'].map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
              </Field>
            </div>
            <Choice
              label={`Cách tính ${f.name}`}
              options={modes.map((v) => v.label)}
              value={modes.find((v) => v.value === f.mode)!.label}
              onChange={(v) => fee(f.id, 'mode', modes.find((m) => m.label === v)!.value)}
            />
          </div>
        ))}
        <button
          type="button"
          onClick={() =>
            u('fees', [
              ...d.fees,
              { id: crypto.randomUUID(), name: '', amount: '', unit: 'đ/tháng', mode: 'UNKNOWN' },
            ])
          }
          className="text-link text-sm font-medium text-navy"
        >
          <Plus size={16} />
          Thêm khoản phí khác
        </button>
        <p className="rounded-lg bg-surface p-4 text-sm text-muted">
          Đã khai báo {d.fees.filter((f) => f.mode !== 'UNKNOWN').length}/{d.fees.length} khoản phí.
          Khoản chưa biết hiển thị “Chưa cung cấp”, không được coi là 0 đồng. Bản xem trước tổng cố
          định tính theo 1 người và 1 xe khi có phí theo đầu người/xe.
        </p>
      </FormSection>
      <FormSection title="Tiền cọc" hint="Khoản trả một lần">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Số tiền cọc (đ)"
            error={e.deposit}
            hint="Để trống nếu chưa cung cấp; nhập 0 nếu không thu cọc."
          >
            <input
              aria-label="Số tiền cọc"
              type="number"
              min="0"
              className="auth-input"
              value={d.deposit}
              onChange={(ev) => u('deposit', ev.target.value)}
            />
          </Field>
          <Field label="Tính theo">
            <select
              aria-label="Cách tính tiền cọc"
              className="auth-input"
              value={d.depositBasis}
              onChange={(ev) => {
                u('depositBasis', ev.target.value);
                if (ev.target.value === '1 tháng tiền thuê') u('deposit', d.rent);
                if (ev.target.value === '2 tháng tiền thuê')
                  u('deposit', String(Number(d.rent) * 2));
              }}
            >
              {['Số tiền cụ thể', '1 tháng tiền thuê', '2 tháng tiền thuê'].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </Field>
        </div>
        <Field label="Điều kiện hoàn cọc">
          <textarea
            aria-label="Điều kiện hoàn cọc"
            rows={4}
            className="auth-input py-3"
            maxLength={1000}
            value={d.depositPolicy}
            onChange={(ev) => u('depositPolicy', ev.target.value)}
          />
        </Field>
        <p className="text-caption text-muted">
          Tiền cọc được tính riêng, không cộng vào chi phí hằng tháng.
        </p>
      </FormSection>
    </div>
  );
}
