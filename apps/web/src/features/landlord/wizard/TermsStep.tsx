import { useId, useState, type ReactNode } from 'react';
import { ChevronDown, Link2 as LinkIcon } from '@/components/ui/icons';
import { FieldError } from '@/components/ui/FieldError';
import type { StepProps } from './PropertySteps';
import styles from './TermsStep.module.css';
function LinkedBadge() {
  return (
    <span className={styles.badge}>
      <LinkIcon size={10} />
      bước 2
    </span>
  );
}
function Section({
  title,
  badge,
  count,
  children,
}: {
  title: string;
  badge?: boolean;
  count?: string;
  children: ReactNode;
}) {
  return (
    <section className={styles.section}>
      <div className={styles.heading}>
        <h2>{title}</h2>
        {badge && <LinkedBadge />}
        {count && <span>{count}</span>}
      </div>
      {children}
    </section>
  );
}
function Row({
  label,
  hint,
  required,
  linked,
  children,
}: {
  label: string;
  hint?: string;
  required?: boolean;
  linked?: boolean;
  children: ReactNode;
}) {
  return (
    <div className={styles.row}>
      <div className={styles.label}>
        <p>
          {label}
          {required && <span className={styles.required}> *</span>}
        </p>
        {hint && <small>{hint}</small>}
        {linked && <LinkedBadge />}
      </div>
      <div className={styles.control}>{children}</div>
    </div>
  );
}
function Radios({
  label,
  value,
  options,
  onChange,
  segmented = false,
}: {
  label: string;
  value: string;
  options: (string | { value: string; label: string })[];
  onChange: (value: string) => void;
  segmented?: boolean;
}) {
  const name = useId();
  const compactSegmentText: Record<string, string> = {
    'Tự do giờ giấc': 'Tự do',
    'Có quy định giờ giấc': 'Có quy định',
    'Cần trao đổi trước': 'Cần trao đổi',
  };
  return (
    <fieldset className={segmented ? styles.segments : styles.radios} aria-label={label}>
      {options.map((o) => {
        const v = typeof o === 'string' ? o : o.value,
          text = typeof o === 'string' ? o : o.label,
          display = segmented ? (compactSegmentText[text] ?? text) : text;
        return (
          <label key={v}>
            <input
              type="radio"
              name={name}
              aria-label={text}
              checked={value === v}
              value={v}
              onChange={() => onChange(v)}
            />
            <span className={segmented ? styles.segment : styles.radioDot}>
              {segmented ? display : null}
            </span>
            {!segmented && <span>{text}</span>}
          </label>
        );
      })}
    </fieldset>
  );
}
function Duration({
  label,
  value,
  options,
  onChange,
  unit = 'tháng',
  error,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
  unit?: string;
  error?: string;
}) {
  const [custom, setCustom] = useState(!options.includes(value));
  return (
    <>
      <div className={styles.select}>
        <select
          aria-label={label}
          value={custom || !options.includes(value) ? 'custom' : value}
          aria-invalid={Boolean(error)}
          onChange={(ev) => {
            if (ev.target.value === 'custom') setCustom(true);
            else {
              setCustom(false);
              onChange(ev.target.value);
            }
          }}
        >
          {options.map((v) => (
            <option key={v} value={v}>
              {/^\d+$/.test(v) ? `${v} ${unit}` : v}
            </option>
          ))}
          <option value="custom">Khác</option>
        </select>
        <ChevronDown size={14} />
      </div>
      {(custom || !options.includes(value)) && (
        <input
          className={styles.customDuration}
          type="number"
          min="1"
          max={unit === 'tháng' ? 120 : 365}
          aria-label={`${label} khác (${unit})`}
          value={/^\d*$/.test(value) ? value : ''}
          onChange={(ev) => onChange(ev.target.value)}
        />
      )}
      {error && <FieldError message={error} />}
    </>
  );
}
function TimeRange({
  start,
  end,
  startLabel,
  endLabel,
  onStart,
  onEnd,
  error,
}: {
  start: string;
  end: string;
  startLabel: string;
  endLabel: string;
  onStart: (value: string) => void;
  onEnd: (value: string) => void;
  error?: string;
}) {
  const fraction = (v: string) => {
    const [h, m] = v.split(':').map(Number);
    return ((h * 60 + m) / 1440) * 100;
  };
  const from = fraction(start),
    to = fraction(end),
    valid = Number.isFinite(from) && Number.isFinite(to);
  const ranges =
    from > to
      ? [
          [0, to],
          [from, 100],
        ]
      : [[from, to]];
  return (
    <div className={styles.timeRange}>
      <div className={styles.timeInputs}>
        <label>
          <span>{startLabel}</span>
          <input
            type="text"
            inputMode="numeric"
            placeholder="HH:mm"
            maxLength={5}
            aria-invalid={Boolean(error)}
            aria-label={startLabel === 'Đóng' ? 'Giờ đóng cửa' : 'Bắt đầu giờ yên tĩnh'}
            value={start}
            onChange={(ev) => onStart(ev.target.value)}
          />
        </label>
        <label>
          <span>{endLabel}</span>
          <input
            type="text"
            inputMode="numeric"
            placeholder="HH:mm"
            maxLength={5}
            aria-invalid={Boolean(error)}
            aria-label={endLabel === 'Mở' ? 'Giờ mở cửa' : 'Kết thúc giờ yên tĩnh'}
            value={end}
            onChange={(ev) => onEnd(ev.target.value)}
          />
        </label>
        {valid && from > to && <span>khung giờ qua ngày</span>}
      </div>
      {error && <FieldError message={error} />}
      <div className={styles.timeline} role="img" aria-label={`Khung giờ ${start} đến ${end}`}>
        <div>
          {valid &&
            ranges.map(([left, right], i) => (
              <span key={i} style={{ left: `${left}%`, width: `${right - left}%` }} />
            ))}
        </div>
        <p>
          <span>0:00</span>
          <span>12:00</span>
          <span>24:00</span>
        </p>
      </div>
    </div>
  );
}
export function TermsStep({ draft: d, update: u, errors: e }: StepProps) {
  const name = useId();
  return (
    <div className={styles.terms}>
      <Section title="Thời gian nhận phòng" badge>
        <p className={styles.linkNote}>
          <LinkIcon size={12} />
          Tình trạng nhận phòng đã khai ở bước 2. Thay đổi tại đây cập nhật cùng một trường, không
          tạo thêm bản ghi mới.
        </p>
        <fieldset className={styles.availability}>
          <legend>
            Khi nào người thuê có thể nhận phòng? <span className={styles.required}>*</span>
          </legend>
          {[
            ['now', 'Có thể nhận ngay', 'Căn nhà hiện đã sẵn sàng để người thuê chuyển vào.'],
            [
              'date',
              'Nhận phòng từ ngày cụ thể',
              'Căn nhà sẽ sẵn sàng cho thuê từ một ngày xác định.',
            ],
            [
              'flexible',
              'Thời gian linh hoạt',
              'Thời điểm nhận phòng có thể trao đổi và thống nhất với chủ nhà.',
            ],
          ].map(([value, label, hint]) => (
            <label key={value}>
              <input
                type="radio"
                name={name}
                checked={d.availability === value}
                onChange={() => u('availability', value)}
              />
              <span className={styles.radioDot} />
              <span>
                <strong>{label}</strong>
                <small>{hint}</small>
              </span>
            </label>
          ))}
        </fieldset>
        {d.availability === 'date' && (
          <div className={styles.date}>
            <label htmlFor="terms-available-date">Ngày nhận phòng</label>
            <input
              id="terms-available-date"
              type="date"
              aria-label="Ngày nhận phòng"
              value={d.availableDate}
              aria-invalid={Boolean(e.availableDate)}
              onChange={(ev) => u('availableDate', ev.target.value)}
            />
            {e.availableDate && <FieldError message={e.availableDate} />}
          </div>
        )}
      </Section>
      <Section title="Thời hạn thuê và hợp đồng">
        <Row
          label="Thời hạn thuê tối thiểu"
          required
          hint="Khoảng thời gian ngắn nhất chủ nhà chấp nhận."
        >
          <Duration
            label="Thời hạn thuê tối thiểu"
            value={d.minLease}
            options={['1', '3', '6', '12', '24']}
            onChange={(v) => u('minLease', v)}
            error={e.minLease}
          />
        </Row>
        <Row label="Thời hạn hợp đồng" hint="Không ngắn hơn thời hạn thuê tối thiểu.">
          <Duration
            label="Thời hạn hợp đồng"
            value={d.contractMonths}
            options={['1', '3', '6', '12', '24', '36']}
            onChange={(v) => u('contractMonths', v)}
            error={e.contractMonths}
          />
        </Row>
        <Row label="Gia hạn hợp đồng">
          <Radios
            label="Gia hạn hợp đồng"
            value={d.renewal}
            options={[
              'Có thể gia hạn theo thỏa thuận',
              'Không gia hạn',
              'Trao đổi khi gần hết hạn',
            ]}
            onChange={(v) => u('renewal', v)}
          />
        </Row>
        <Row label="Báo trước khi trả phòng" hint="Thời gian người thuê cần thông báo.">
          <Duration
            label="Báo trước khi trả phòng"
            value={d.noticeDays}
            options={['7', '15', '30', '60', 'Theo thỏa thuận']}
            unit="ngày"
            onChange={(v) => u('noticeDays', v)}
          />
          <p className={styles.hint}>
            Đây là điều kiện chủ nhà dự kiến áp dụng. Quyền và nghĩa vụ cụ thể được xác định theo
            hợp đồng và quy định pháp luật hiện hành.
          </p>
          <p className={styles.hint}>
            Báo trước đúng thời hạn không đồng nghĩa với việc được hoàn trả toàn bộ tiền cọc.
          </p>
        </Row>
      </Section>
      <Section title="Số người ở và quy định sinh hoạt">
        <Row label="Số người ở tối đa" required hint="Tính cả người thuê chính.">
          <div className={styles.people}>
            <input
              type="number"
              min="1"
              max="50"
              aria-label="Số người ở tối đa"
              value={d.maxTenants}
              aria-invalid={Boolean(e.maxTenants)}
              onChange={(ev) => u('maxTenants', ev.target.value)}
            />
            <span>người</span>
          </div>
          {e.maxTenants && <FieldError message={e.maxTenants} />}
        </Row>
        <p className={`${styles.linkNote} ${styles.rulesNote}`}>
          <LinkIcon size={12} />
          Ba quy định dưới đây đã khai ở bước 2. Sửa tại đây sẽ cập nhật cùng một trường.
        </p>
        <Row label="Quy định giờ giấc" required linked>
          <Radios
            segmented
            label="Quy định giờ giấc"
            value={d.curfew}
            options={['Tự do giờ giấc', 'Có quy định giờ giấc']}
            onChange={(v) => u('curfew', v)}
          />
          {d.curfew === 'Có quy định giờ giấc' && (
            <>
              <TimeRange
                start={d.closeTime}
                end={d.openTime}
                error={e.closeTime || e.openTime}
                startLabel="Đóng"
                endLabel="Mở"
                onStart={(v) => u('closeTime', v)}
                onEnd={(v) => u('openTime', v)}
              />
              <input
                className={styles.noteInput}
                aria-label="Ghi chú giờ giấc"
                placeholder="Ghi chú thêm (không bắt buộc)"
                maxLength={1000}
                value={d.curfewNote || ''}
                onChange={(ev) => u('curfewNote', ev.target.value)}
              />
            </>
          )}
        </Row>
        <Row label="Nuôi thú cưng" required linked>
          <Radios
            segmented
            label="Nuôi thú cưng"
            value={d.pets}
            options={['Có', 'Không', 'Cần trao đổi trước']}
            onChange={(v) => u('pets', v)}
          />
          {d.pets === 'Cần trao đổi trước' && (
            <input
              className={styles.noteInput}
              aria-label="Ghi chú thú cưng"
              placeholder="Điều kiện nuôi thú cưng (không bắt buộc)"
              value={d.petsNote}
              maxLength={1000}
              onChange={(ev) => u('petsNote', ev.target.value)}
            />
          )}
        </Row>
        <Row label="Nấu ăn" required linked>
          <Radios
            segmented
            label="Nấu ăn"
            value={d.cooking}
            options={['Có', 'Không', 'Có điều kiện']}
            onChange={(v) => u('cooking', v)}
          />
        </Row>
        <div className={styles.other}>
          <h3>Các quy định khác</h3>
          <Row label="Khách đến thăm" hint={!d.visitors ? 'Chưa khai' : undefined}>
            <Radios
              label="Khách đến thăm"
              value={d.visitors}
              options={[
                'Được phép',
                { value: 'Cần thông báo', label: 'Được phép nhưng cần thông báo' },
                { value: 'Có giới hạn', label: 'Có giới hạn theo nội quy' },
              ]}
              onChange={(v) => u('visitors', v)}
            />
          </Row>
          <Row label="Hút thuốc">
            <Radios
              label="Hút thuốc"
              value={d.smoking}
              options={[
                'Không hút thuốc trong căn nhà',
                'Chỉ tại khu vực được phép',
                'Không có quy định riêng',
              ]}
              onChange={(v) => u('smoking', v)}
            />
          </Row>
          <Row label="Tiếng ồn">
            <Radios
              label="Tiếng ồn"
              value={d.noise}
              options={[
                'Tuân thủ nội quy chung',
                { value: 'Có khung giờ hạn chế', label: 'Có khung giờ hạn chế tiếng ồn' },
              ]}
              onChange={(v) => u('noise', v)}
            />
            {d.noise === 'Có khung giờ hạn chế' && (
              <TimeRange
                start={d.quietStart}
                end={d.quietEnd}
                error={e.quietStart || e.quietEnd}
                startLabel="Từ"
                endLabel="Đến"
                onStart={(v) => u('quietStart', v)}
                onEnd={(v) => u('quietEnd', v)}
              />
            )}
          </Row>
        </div>
      </Section>
      <Section title="Điều kiện và lưu ý khác" count={`${d.otherRules.length}/1.000`}>
        <label className={styles.textareaLabel} htmlFor="terms-other-rules">
          Quy định khác (nếu có)
        </label>
        <textarea
          id="terms-other-rules"
          aria-label="Quy định khác"
          rows={6}
          maxLength={1000}
          value={d.otherRules}
          placeholder="Ví dụ: Không tự ý sửa chữa căn nhà; cần thông báo trước khi lắp đặt thêm thiết bị; tuân thủ nội quy khu nhà."
          onChange={(ev) => u('otherRules', ev.target.value)}
        />
        <p className={styles.hint}>
          Chỉ ghi điều kiện thực tế chưa có ở trên. Không nhập số điện thoại, đường dẫn hoặc thông
          tin liên hệ; không ghi điều kiện phân biệt đối xử hoặc trái quy định pháp luật.
        </p>
      </Section>
    </div>
  );
}
