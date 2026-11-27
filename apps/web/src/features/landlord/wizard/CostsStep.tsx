import { normalizeListingFees } from '@dwell/types';
import { useRef, useState } from 'react';
import { Plus, Trash2, Check, EyeOff, ChevronDown } from '@/components/ui/icons';
import { FieldError } from '@/components/ui/FieldError';
import type { StepProps } from './PropertySteps';
import type { FeeMode, DraftFee } from './model';
import styles from './CostsStep.module.css';
import { applyInputFormat, formatMoneyInput } from '@/lib/input-format';
export const FEE_MODES: { value: FeeMode; label: string }[] = [
  { value: 'FIXED', label: 'Cố định' },
  { value: 'USAGE', label: 'Theo sử dụng' },
  { value: 'NEGOTIATED', label: 'Thỏa thuận' },
  { value: 'UNKNOWN', label: 'Chưa cung cấp' },
];
const FEE_UNITS = [
  { value: 'đ/tháng', label: 'đ/tháng', description: 'đồng mỗi tháng' },
  { value: 'đ/kWh', label: 'đ/kWh', description: 'đồng cho mỗi kWh (số điện)' },
  { value: 'đ/m³', label: 'đ/m³', description: 'đồng cho mỗi m³ (khối nước)' },
  { value: 'đ/người/tháng', label: 'đ/người/tháng', description: 'đồng cho mỗi người mỗi tháng' },
  { value: 'đ/xe/tháng', label: 'đ/xe/tháng', description: 'đồng cho mỗi xe mỗi tháng' },
  { value: 'đ/lần', label: 'đ/lần', description: 'đồng cho mỗi lần sử dụng' },
];
export const formatAmount = (value: string) =>
  /\p{L}/u.test(value) ? value : formatMoneyInput(value);
function Amount({
  label,
  value,
  onChange,
  unit = 'đ',
  disabled = false,
  error,
  prominent = false,
  children,
  placeholder,
  hint,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  unit?: string;
  disabled?: boolean;
  error?: string;
  prominent?: boolean;
  children?: React.ReactNode;
  placeholder?: string;
  hint?: string;
}) {
  const [editing, setEditing] = useState(false);
  const [input, setInput] = useState('');
  const composing = useRef(false);
  const free = !prominent && value !== '' && Number(value) === 0;

  function commit(element: HTMLInputElement, inputType?: string) {
    if (prominent && /\p{L}/u.test(element.value)) {
      setInput(element.value);
      onChange(element.value);
      return;
    }
    const digits = element.value.replace(/[.\s]/g, '');
    if (/^\d*$/.test(digits)) {
      setInput(
        applyInputFormat(element, (raw) => formatAmount(raw.replace(/[.\s]/g, '')), inputType),
      );
      onChange(digits);
    }
  }

  return (
    <div>
      <div
        className={`${styles.amount} ${prominent ? styles.rentAmount : ''}`}
        data-disabled={disabled || undefined}
        data-invalid={Boolean(error) || undefined}
      >
        <input
          id={
            label === 'Tiền thuê mỗi tháng'
              ? 'monthly-rent'
              : label === 'Số tiền cọc'
                ? 'deposit-amount'
                : undefined
          }
          aria-label={label}
          aria-invalid={Boolean(error)}
          inputMode={prominent ? 'text' : 'numeric'}
          value={disabled ? '' : editing ? input : free ? 'Miễn phí' : formatAmount(value)}
          disabled={disabled}
          placeholder={placeholder || (disabled ? 'Chưa cung cấp' : 'Nhập số tiền')}
          onFocus={(event) => {
            setInput(free ? '0' : event.currentTarget.value);
            setEditing(true);
          }}
          onCompositionStart={() => {
            composing.current = true;
          }}
          onCompositionEnd={(event) => {
            composing.current = false;
            commit(event.currentTarget);
          }}
          onChange={(event) => {
            // Preserve the IME's exact text and caret until it finishes composing.
            if (composing.current || (event.nativeEvent as InputEvent).isComposing)
              setInput(event.currentTarget.value);
            else commit(event.currentTarget, (event.nativeEvent as InputEvent).inputType);
          }}
          onBlur={(event) => {
            composing.current = false;
            commit(event.currentTarget);
            setEditing(false);
          }}
        />
        {children || (!(prominent && /\p{L}/u.test(value)) && <span>{unit}</span>)}
      </div>
      {hint && <p className={styles.unitHint}>{hint}</p>}
      {error && <FieldError message={error} />}
    </div>
  );
}
export function CostsStep({ draft: d, update: u, errors: e }: StepProps) {
  function fee(id: string, key: keyof DraftFee, value: string) {
    u(
      'fees',
      d.fees.map((f) => (f.id === id ? { ...f, [key]: value } : f)),
    );
  }
  const normalizedFees = normalizeListingFees(d.fees);
  const known = normalizedFees.filter((f) => f.mode !== 'UNKNOWN').length;
  const missing = normalizedFees
    .filter((f) => f.mode === 'UNKNOWN')
    .map((f) => f.name)
    .filter(Boolean);
  return (
    <div className={styles.form}>
      <section>
        <label className={styles.label} htmlFor="monthly-rent">
          Tiền thuê mỗi tháng <span>*</span>
        </label>
        <div className={styles.rent}>
          <Amount
            label="Tiền thuê mỗi tháng"
            value={d.rent}
            onChange={(v) => u('rent', v)}
            unit="đ/tháng"
            error={e.rent}
            prominent
            placeholder="Nhập số tiền hoặc Thương lượng"
          />
        </div>
        <p className={styles.hint}>
          Giá thuê chưa gồm phí quản lý, điện, nước. Bạn khai các khoản đó ở bên dưới.
        </p>
      </section>
      <section>
        <div className={styles.sectionHeading}>
          <h2>Các khoản phí định kỳ</h2>
          <span>Số tiền và cách tính</span>
        </div>
        <p className={styles.hint}>
          Các khoản phí này không bắt buộc. Để trống số tiền nếu chưa có thông tin; người thuê sẽ
          thấy “Chưa cung cấp”. Chạm vào đơn vị để đổi cách tính.
        </p>
        {d.fees.map((f) => (
          <div className={styles.feeRow} key={f.id}>
            <div className={styles.feeLabel}>
              {/^fee-[0-4]$/.test(f.id) ? (
                <span className={styles.label}>{f.name}</span>
              ) : (
                <div className={styles.customName}>
                  <input
                    aria-label="Tên khoản phí bổ sung"
                    value={f.name}
                    placeholder="Tên khoản phí"
                    onChange={(ev) => fee(f.id, 'name', ev.target.value)}
                  />
                  <button
                    type="button"
                    aria-label={`Xóa khoản phí ${f.name}`}
                    onClick={() =>
                      u(
                        'fees',
                        d.fees.filter((v) => v.id !== f.id),
                      )
                    }
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              )}
            </div>
            <Amount
              label={`Số tiền ${f.name || 'khoản phí bổ sung'}`}
              value={f.amount}
              onChange={(v) => fee(f.id, 'amount', v)}
              disabled={f.mode === 'UNKNOWN' || f.mode === 'NEGOTIATED'}
              error={e[f.id]}
              placeholder={
                f.mode === 'NEGOTIATED'
                  ? 'Thỏa thuận'
                  : f.mode === 'USAGE'
                    ? 'Nhập đơn giá'
                    : undefined
              }
              hint={
                f.amount !== '' && Number(f.amount) === 0 && ['FIXED', 'USAGE'].includes(f.mode)
                  ? 'Miễn phí theo thông tin chủ nhà cung cấp.'
                  : `${f.amount && ['FIXED', 'USAGE'].includes(f.mode) ? `${formatAmount(f.amount)} ` : 'Đơn vị: '}${FEE_UNITS.find((unit) => unit.value === f.unit)?.description || f.unit}.`
              }
            >
              <span className={styles.unitPicker}>
                <select
                  data-unit={f.unit}
                  aria-label={`Đơn vị ${f.name || 'khoản phí bổ sung'}`}
                  value={f.unit}
                  onChange={(ev) => fee(f.id, 'unit', ev.target.value)}
                >
                  {FEE_UNITS.map((unit) => (
                    <option key={unit.value} value={unit.value}>
                      {unit.label}
                    </option>
                  ))}
                </select>
                <ChevronDown size={14} aria-hidden="true" />
              </span>
            </Amount>
            <div className={styles.modes} role="group" aria-label={`Cách tính ${f.name}`}>
              {FEE_MODES.map((m) => (
                <button
                  key={m.value}
                  type="button"
                  aria-pressed={m.value === f.mode}
                  onClick={() => fee(f.id, 'mode', m.value)}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>
        ))}
        <button
          className={styles.add}
          type="button"
          onClick={() =>
            u('fees', [
              ...d.fees,
              { id: crypto.randomUUID(), name: '', amount: '', unit: 'đ/tháng', mode: 'FIXED' },
            ])
          }
        >
          <Plus size={14} />
          Thêm khoản phí khác
        </button>
        <div className={styles.completeness}>
          <Check size={17} />
          <div>
            <strong>
              Đã có thông tin cho {known}/{normalizedFees.length} khoản phí
            </strong>
            <p>
              {missing.length
                ? `Còn thiếu: ${missing.join(', ')}. Bạn vẫn có thể gửi tin, người thuê sẽ thấy dòng “Chưa cung cấp”.`
                : 'Đã cung cấp thông tin cho tất cả khoản phí.'}
            </p>
          </div>
          <button type="button" onClick={() => document.getElementById('deposit-amount')?.focus()}>
            Bổ sung sau
          </button>
        </div>
      </section>
      <section>
        <div className={styles.sectionHeading}>
          <h2>Tiền cọc</h2>
          <span>Khoản trả một lần</span>
        </div>
        <div className={styles.depositRow}>
          <div>
            <label className={styles.label} htmlFor="deposit-amount">
              Số tiền cọc
            </label>
            <Amount
              label="Số tiền cọc"
              value={d.deposit}
              onChange={(v) => {
                u('depositBasis', 'Số tiền cụ thể');
                u('deposit', v);
              }}
              error={e.deposit}
            />
          </div>
          <div>
            <label className={styles.label} htmlFor="deposit-basis">
              Tính theo
            </label>
            <select
              id="deposit-basis"
              className={styles.select}
              aria-label="Cách tính tiền cọc"
              value={d.depositBasis}
              onChange={(ev) => {
                u('depositBasis', ev.target.value);
                if (ev.target.value !== 'Số tiền cụ thể')
                  u(
                    'deposit',
                    /^\d+$/.test(d.rent)
                      ? String(Number(d.rent) * (ev.target.value === '2 tháng tiền thuê' ? 2 : 1))
                      : '',
                  );
              }}
            >
              {['Số tiền cụ thể', '1 tháng tiền thuê', '2 tháng tiền thuê'].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </div>
          <p>Tiền cọc được tính riêng, không cộng vào chi phí hằng tháng.</p>
        </div>
        <label className={styles.label} htmlFor="deposit-policy">
          Điều kiện hoàn cọc
        </label>
        <textarea
          id="deposit-policy"
          aria-label="Điều kiện hoàn cọc"
          rows={3}
          maxLength={1000}
          value={d.depositPolicy}
          placeholder="Ví dụ: hoàn cọc trong 30 ngày nếu phòng còn nguyên trạng"
          onChange={(ev) => u('depositPolicy', ev.target.value)}
        />
        <p className={styles.hint}>
          Điều kiện này hiển thị công khai cạnh số tiền cọc trên tin đăng.
        </p>
      </section>
      <p className={styles.disclaimer}>
        <EyeOff size={17} />
        Tiền thuê và các khoản phí ở bước này được hiển thị công khai. DWELL không tự thêm phí,
        không tự tính tổng khi còn khoản chưa có thông tin.
      </p>
    </div>
  );
}
