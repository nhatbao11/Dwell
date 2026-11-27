import { cloneElement, useId, useState, type ReactElement, type ReactNode } from 'react';
import { FieldError } from '@/components/ui/FieldError';
import { Check, EyeOff, LockKeyhole, RefreshCw } from '@/components/ui/icons';
import type { StepProps } from './PropertySteps';
import { RentalTermsFields } from './RentalTermsFields';
import { BASIC_EQUIPMENT, EQUIPMENT_OPTIONS } from './model';
import styles from './PropertyStep.module.css';

type Control = ReactElement<{ id?: string; 'aria-invalid'?: boolean; 'aria-describedby'?: string }>;
function Row({
  label,
  hint,
  hintBelow = false,
  required,
  error,
  unit,
  footer,
  children,
}: {
  label: string;
  hint?: string;
  hintBelow?: boolean;
  required?: boolean;
  error?: string;
  unit?: string;
  footer?: ReactNode;
  children: Control;
}) {
  const id = useId();
  return (
    <div className={styles.row}>
      <div className={styles.labelColumn}>
        <label htmlFor={id}>
          {label}
          {required && <span className="text-error"> *</span>}
        </label>
        {hint && !hintBelow && <p id={`${id}-hint`}>{hint}</p>}
      </div>
      <div className={styles.controlColumn}>
        <div className={unit ? styles.unitInput : undefined}>
          {cloneElement(children, {
            id,
            'aria-invalid': Boolean(error),
            'aria-describedby':
              [hint ? `${id}-hint` : '', error ? `${id}-error` : ''].filter(Boolean).join(' ') ||
              undefined,
          })}
          {unit && <span>{unit}</span>}
        </div>
        {hintBelow && hint ? (
          <div className={styles.controlFooter}>
            <p id={`${id}-hint`}>{hint}</p>
            {footer}
          </div>
        ) : (
          footer
        )}
        {error && <FieldError id={`${id}-error`} message={error} />}
      </div>
    </div>
  );
}
function Segments({
  label,
  value,
  options,
  onChange,
  onReselect,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
  onReselect?: () => void;
}) {
  const id = useId();
  const optionLabels: Record<string, string> = {
    'Tự do giờ giấc': 'Tự do',
    'Có quy định giờ giấc': 'Có quy định',
    'Cần trao đổi trước': 'Cần trao đổi',
  };
  return (
    <div className={styles.row}>
      <p className={styles.rowLabel}>
        {label.replace(/ \*$/, '')}
        {label.endsWith(' *') && <span className="text-error"> *</span>}
      </p>
      <fieldset className={styles.segments} aria-label={label}>
        {options.map((option) => (
          <label key={option}>
            <input
              type="radio"
              name={id}
              aria-label={option}
              value={option}
              checked={value === option}
              onClick={() => {
                if (value === option) onReselect?.();
              }}
              onChange={() => onChange(option)}
            />
            <span>{optionLabels[option] || option}</span>
          </label>
        ))}
      </fieldset>
    </div>
  );
}
function Section({
  title,
  note,
  children,
}: {
  title: string;
  note?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className={styles.section}>
      <div className={styles.sectionHeading}>
        <h2>{title}</h2>
        {note && <span>{note}</span>}
      </div>
      {children}
    </section>
  );
}
function Checklist({
  label,
  hint,
  options,
  values,
  onChange,
}: {
  label: string;
  hint: string;
  options: string[];
  values: string[];
  onChange: (values: string[]) => void;
}) {
  const otherValues = values.filter((value) => !options.includes(value));
  const hasOther = otherValues.length > 0;
  const otherText = otherValues
    .map((value) => (value === 'Khác' ? '' : value.replace(/^Khác: ?/, '')))
    .filter(Boolean)
    .join(', ');
  const knownValues = values.filter((value) => options.includes(value));
  const [otherOpen, setOtherOpen] = useState(hasOther);
  const isEquipment = label === 'Trang thiết bị hiện có';
  return (
    <fieldset className={styles.checklist}>
      <legend>{label}</legend>
      <p>{hint}</p>
      <div className={styles.checkboxGrid}>
        {[...options, 'Khác'].map((option) => (
          <label key={option}>
            <input
              type="checkbox"
              checked={option === 'Khác' ? hasOther || otherOpen : values.includes(option)}
              onChange={() => {
                if (option === 'Khác') {
                  setOtherOpen(!otherOpen);
                  onChange(knownValues);
                  return;
                }
                onChange(
                  values.includes(option)
                    ? values.filter((value) => value !== option)
                    : [...values, option],
                );
              }}
            />
            <span aria-hidden="true" className={styles.checkbox}>
              <Check size={14} />
            </span>
            <span>{option}</span>
          </label>
        ))}
      </div>
      {(hasOther || otherOpen) && (
        <Row label={isEquipment ? 'Thiết bị khác' : 'Tiện ích khác'}>
          <input
            aria-label={isEquipment ? 'Thiết bị khác' : 'Tiện ích khác'}
            maxLength={94}
            value={otherText}
            placeholder={
              isEquipment ? 'Ví dụ: kệ bếp, quạt trần' : 'Ví dụ: sân chơi, khu sinh hoạt chung'
            }
            onChange={(event) =>
              onChange([
                ...knownValues,
                ...(event.target.value ? [`Khác: ${event.target.value}`] : []),
              ])
            }
          />
        </Row>
      )}
    </fieldset>
  );
}
export function PropertyStep({
  draft: d,
  update: u,
  errors: e,
  onEditLocation,
}: StepProps & { onEditLocation: () => void }) {
  const [equipmentSelection, setEquipmentSelection] = useState(0);
  function selectFurnishing(value: string) {
    u('furnishing', value);
    u(
      'equipment',
      value === 'Đầy đủ nội thất'
        ? [...EQUIPMENT_OPTIONS]
        : value === 'Nội thất cơ bản'
          ? [...BASIC_EQUIPMENT]
          : [],
    );
    setEquipmentSelection((previous) => previous + 1);
  }
  return (
    <div className={styles.property}>
      <Section title="Thông tin cơ bản" note="Bắt buộc">
        <Row
          label="Tiêu đề tin đăng"
          required
          hint={`Bắt buộc: ${d.type || 'Loại hình'} - Đặc điểm nổi bật - Khu vực. Từ 15 đến 100 ký tự; không chèn số điện thoại hoặc đường dẫn.`}
          hintBelow
          error={e.title}
          footer={<span>{d.title.length}/100</span>}
        >
          <input
            aria-label="Tiêu đề tin đăng"
            maxLength={100}
            value={d.title}
            onChange={(event) => u('title', event.target.value)}
            placeholder={`${d.type || 'Phòng trọ'} - Có gác, cửa sổ thoáng - Bình Hưng Hòa`}
          />
        </Row>
        <Row
          label="Diện tích sử dụng"
          required
          hint="Không gồm khu vực sử dụng chung."
          hintBelow
          unit="m²"
          error={e.area}
        >
          <input
            aria-label="Diện tích sử dụng"
            type="number"
            min={1}
            max={10000}
            step="0.1"
            value={d.area}
            onChange={(event) => u('area', event.target.value)}
          />
        </Row>
      </Section>
      <Section title="Cấu trúc căn nhà" note={`Theo loại hình: ${d.type || 'chưa chọn'}`}>
        {['Căn hộ', 'Căn hộ dịch vụ', 'Villa', 'Biệt thự'].includes(d.type) && (
          <Row label="Số phòng ngủ" required error={e.bedrooms}>
            <input
              aria-label="Số phòng ngủ"
              type="number"
              min={1}
              max={100}
              step={1}
              value={d.bedrooms ?? ''}
              onChange={(event) => u('bedrooms', event.target.value)}
            />
          </Row>
        )}
        {(d.type === 'Studio' || d.type === 'Phòng trọ') && (
          <>
            <Segments
              label="Có gác lửng"
              value={d.loft}
              options={['Có', 'Không']}
              onChange={(v) => u('loft', v)}
            />
            {d.loft === 'Có' && (
              <Row
                label="Diện tích gác lửng"
                hint="Chỉ tính phần gác sử dụng được."
                unit="m²"
                error={e.loftArea}
              >
                <input
                  aria-label="Diện tích gác lửng"
                  type="number"
                  min={1}
                  max={Number(d.area) || 10000}
                  step="0.1"
                  value={d.loftArea}
                  onChange={(event) => u('loftArea', event.target.value)}
                />
              </Row>
            )}
          </>
        )}
        <Segments
          label="Nhà vệ sinh"
          value={d.bathroom}
          options={['Riêng', 'Chung']}
          onChange={(v) => u('bathroom', v)}
        />
        <Segments
          label="Khu vực bếp"
          value={d.kitchen}
          options={['Riêng', 'Chung', 'Không có']}
          onChange={(v) => u('kitchen', v)}
        />
        <Segments
          label="Ban công"
          value={d.balcony}
          options={['Có', 'Không']}
          onChange={(v) => u('balcony', v)}
        />
        <Segments
          label="Cửa sổ"
          value={d.window}
          options={['Có', 'Không']}
          onChange={(v) => u('window', v)}
        />
        <p className={styles.note}>
          <RefreshCw size={13} />
          Đang hiển thị trường của loại hình {d.type || 'chưa chọn'}. Nếu bạn{' '}
          <button type="button" onClick={onEditLocation}>
            đổi loại hình ở bước 1
          </button>
          , các trường sẽ thay đổi và bạn cần kiểm tra lại phần này.
        </p>
      </Section>
      <Section title="Nội thất và trang thiết bị">
        <Segments
          label="Tình trạng nội thất *"
          value={d.furnishing}
          options={['Không nội thất', 'Nội thất cơ bản', 'Đầy đủ nội thất']}
          onChange={selectFurnishing}
          onReselect={() => selectFurnishing(d.furnishing)}
        />
        <div className={styles.checklistHeading}>
          <span>Trang thiết bị hiện có</span>
          <span>{d.equipment.length} thiết bị đã chọn</span>
        </div>
        <Checklist
          key={equipmentSelection}
          label="Trang thiết bị hiện có"
          hint="Chỉ chọn các thiết bị thực tế được bàn giao cùng căn nhà."
          options={EQUIPMENT_OPTIONS}
          values={d.equipment}
          onChange={(v) => u('equipment', v)}
        />
      </Section>
      <Section
        title="Tiện ích và điều kiện sinh hoạt"
        note={`${d.amenities.length} tiện ích đã chọn`}
      >
        <Checklist
          label="Tiện ích tại khu nhà"
          hint="Chỉ đánh dấu tiện ích có thật tại khu nhà. DWELL không tự thêm tiện ích khi bạn chưa xác nhận."
          options={[
            'Chỗ để xe máy',
            'Chỗ để ô tô',
            'Thang máy',
            'Camera an ninh',
            'Bảo vệ',
            'Khóa cửa điện tử',
            'Wifi/Internet',
            'Khu giặt phơi chung',
            'Sân thượng',
            'Hệ thống phòng cháy chữa cháy',
          ]}
          values={d.amenities}
          onChange={(v) => u('amenities', v)}
        />
        <h3 className={styles.subheading}>Đặc điểm sinh hoạt</h3>
        <Segments
          label="Lối đi"
          value={d.entrance}
          options={['Riêng', 'Chung']}
          onChange={(v) => u('entrance', v)}
        />
        <Segments
          label="Giờ giấc"
          value={d.curfew}
          options={['Tự do giờ giấc', 'Có quy định giờ giấc']}
          onChange={(v) => u('curfew', v)}
        />
        {d.curfew === 'Có quy định giờ giấc' && (
          <div className={styles.timeRow}>
            <label>
              Giờ đóng cửa
              <input
                aria-label="Giờ đóng cửa"
                type="time"
                value={d.closeTime}
                onChange={(event) => u('closeTime', event.target.value)}
              />
            </label>
            <span>đến</span>
            <label>
              Giờ mở cửa
              <input
                aria-label="Giờ mở cửa"
                type="time"
                value={d.openTime}
                onChange={(event) => u('openTime', event.target.value)}
              />
            </label>
          </div>
        )}
        {d.curfew === 'Có quy định giờ giấc' && (
          <>
            <FieldError message={e.closeTime || e.openTime} />
            <Row label="Ghi chú giờ giấc">
              <input
                aria-label="Ghi chú giờ giấc"
                maxLength={1000}
                value={d.curfewNote || ''}
                onChange={(event) => u('curfewNote', event.target.value)}
                placeholder="Ghi chú thêm (không bắt buộc)"
              />
            </Row>
          </>
        )}
        <Segments
          label="Nuôi thú cưng"
          value={d.pets}
          options={['Có', 'Không', 'Cần trao đổi trước']}
          onChange={(v) => u('pets', v)}
        />
        {d.pets === 'Cần trao đổi trước' && (
          <Row label="Ghi chú thú cưng">
            <input
              aria-label="Ghi chú thú cưng"
              value={d.petsNote}
              placeholder="Điều kiện nuôi thú cưng (không bắt buộc)"
              onChange={(event) => u('petsNote', event.target.value)}
            />
          </Row>
        )}
        <Segments
          label="Nấu ăn"
          value={d.cooking}
          options={['Có', 'Không', 'Có điều kiện']}
          onChange={(v) => u('cooking', v)}
        />
        <p className={styles.note}>
          Phần này giúp người thuê đánh giá mức độ phù hợp. Khai thêm điều kiện thuê ở bên dưới.
        </p>
      </Section>
      <Section title="Tình trạng căn nhà">
        <div className={styles.row}>
          <p className={styles.rowLabel}>
            Tình trạng phòng <span className="text-error">*</span>
          </p>
          <fieldset aria-label="Tình trạng phòng" className={styles.availability}>
            {[
              {
                id: 'now',
                title: 'Đang trống, có thể nhận ngay',
                hint: 'Căn nhà đã sẵn sàng để người thuê chuyển vào.',
              },
              {
                id: 'date',
                title: 'Sắp trống, có ngày nhận dự kiến',
                hint: 'Chọn ngày căn nhà sẽ sẵn sàng cho thuê.',
              },
              {
                id: 'flexible',
                title: 'Thời gian linh hoạt',
                hint: 'Trao đổi và thống nhất với người thuê.',
              },
            ].map((o) => (
              <label key={o.id}>
                <input
                  type="radio"
                  name="property-availability"
                  checked={d.availability === o.id}
                  onChange={() => u('availability', o.id)}
                />
                <span className={styles.radioDot} aria-hidden="true" />
                <span>
                  <strong>{o.title}</strong>
                  <small>{o.hint}</small>
                </span>
              </label>
            ))}
          </fieldset>
        </div>
        {d.availability === 'date' && (
          <Row label="Ngày nhận phòng" required error={e.availableDate}>
            <input
              aria-label="Ngày nhận phòng"
              type="date"
              value={d.availableDate}
              onChange={(event) => u('availableDate', event.target.value)}
            />
          </Row>
        )}
        <Row
          label="Số phòng còn trống"
          footer={
            <p className={styles.note}>Tin đăng một phòng độc lập nên số lượng cố định là 1.</p>
          }
        >
          <div className={styles.fixedCount}>
            <LockKeyhole size={15} />
            <input aria-label="Số phòng còn trống" value="1" readOnly disabled />
          </div>
        </Row>
      </Section>
      <RentalTermsFields draft={d} update={u} errors={e} />
      <Section title="Mô tả căn nhà *" note="Tối thiểu 50 ký tự">
        <ul className={styles.descriptionTips}>
          <li>Không gian và cách bố trí</li>
          <li>Tình trạng nội thất, thiết bị</li>
          <li>Điểm thuận tiện khi sinh hoạt</li>
          <li>Hạn chế thực tế: hẻm, thang máy, giờ giấc</li>
        </ul>
        <textarea
          aria-label="Mô tả căn nhà"
          aria-invalid={Boolean(e.description)}
          aria-describedby={e.description ? 'property-description-error' : undefined}
          rows={9}
          maxLength={2000}
          value={d.description}
          onChange={(event) => u('description', event.target.value)}
          placeholder="Mô tả không gian, nội thất, tiện ích và các hạn chế thực tế. Không nhập thông tin liên hệ ở đây."
        />
        <div className={styles.descriptionFooter}>
          <FieldError id="property-description-error" message={e.description} />
          <span>{d.description.length}/2.000</span>
        </div>
      </Section>
      <p className={styles.privacyNotice}>
        <EyeOff size={16} />
        Nội dung ở trang này hiển thị công khai sau khi DWELL kiểm duyệt. Số nhà và thông tin liên
        hệ không nằm trong bước này.
      </p>
    </div>
  );
}
