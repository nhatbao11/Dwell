import { FieldError } from '@/components/ui/FieldError';
import { Field, Choice } from './Fields';
import type { ListingDraft } from './model';
import { LocationFields } from './LocationFields';
import { Building2, DoorClosed, Home, UserCheck, Info } from '@/components/ui/icons';
import styles from './StepOne.module.css';
export interface StepProps {
  draft: ListingDraft;
  update: <K extends keyof ListingDraft>(key: K, value: ListingDraft[K]) => void;
  errors: Record<string, string>;
}
export function LocationStep({ draft: d, update: u, errors: e }: StepProps) {
  return (
    <div className={styles.fields}>
      <fieldset>
        <legend>
          Loại hình <span className="text-error">*</span>
        </legend>
        <p className={styles.hint}>
          Mỗi tin chỉ thuộc một loại hình. Bạn có thể sửa lại ở bước xem lại.
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          {[
            {
              name: 'Phòng trọ',
              icon: DoorClosed,
              desc: 'Một phòng trong nhà dân, thường dùng chung lối vào.',
            },
            { name: 'Studio', icon: Home, desc: 'Một phòng ở, có bếp và phòng tắm riêng.' },
            {
              name: 'Căn hộ dịch vụ',
              icon: Building2,
              desc: 'Căn hộ có dịch vụ quản lý, thường đã có nội thất.',
            },
            {
              name: 'Căn hộ',
              icon: Building2,
              desc: 'Căn hộ trong chung cư hoặc dự án, có phòng ngủ riêng.',
            },
          ].map((t) => (
            <label key={t.name} className={styles.radioCard}>
              <input
                type="radio"
                aria-label={t.name}
                name="property-type"
                value={t.name}
                checked={d.type === t.name}
                onChange={() => u('type', t.name)}
                className={styles.radioInput}
              />
              <span className={styles.radioDot} aria-hidden="true" />
              <span>
                <strong className={styles.cardTitle}>
                  <t.icon size={15} />
                  {t.name}
                </strong>
                <span className={styles.cardDescription}>{t.desc}</span>
              </span>
            </label>
          ))}
        </div>
        {e.type && <FieldError message={e.type} />}
      </fieldset>
      <LocationFields draft={d} update={u} errors={e} />
      <fieldset>
        <legend>
          Tư cách người đăng tin <span className="text-error">*</span>
        </legend>
        <p className={styles.hint}>
          Vui lòng xác định tư cách của bạn đối với bất động sản đang đăng cho thuê.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {[
            {
              name: 'Chủ nhà',
              icon: Home,
              desc: 'Tôi là chủ sở hữu bất động sản và trực tiếp đăng tin cho thuê.',
            },
            {
              name: 'Người được ủy quyền',
              icon: UserCheck,
              desc: 'Tôi được chủ sở hữu cho phép đại diện đăng tin cho thuê bất động sản.',
            },
          ].map((t) => (
            <label key={t.name} className={styles.radioCard}>
              <input
                type="radio"
                aria-label={t.name}
                name="poster"
                value={t.name}
                checked={d.poster === t.name}
                onChange={() => u('poster', t.name)}
                className={styles.radioInput}
              />
              <span className={styles.radioDot} aria-hidden="true" />
              <span>
                <strong className={styles.cardTitle}>
                  <t.icon size={15} />
                  {t.name}
                </strong>
                <span className={styles.cardDescription}>{t.desc}</span>
              </span>
            </label>
          ))}
        </div>
        {e.poster && <FieldError message={e.poster} />}
      </fieldset>
      <div className={styles.callout}>
        <Info size={16} />
        <p>
          Loại hình và khu vực bạn chọn ở bước này được dùng cho bộ lọc tìm kiếm. Nếu sau này căn
          nhà đổi loại hình, bạn cần tạo tin mới thay vì sửa tin cũ.
        </p>
      </div>
    </div>
  );
}
export { PropertyStep } from './PropertyStep';
export function AvailabilityFields({ draft: d, update: u, errors: e }: StepProps) {
  return (
    <fieldset>
      <legend className="mb-3 text-sm font-medium text-navy">
        Khi nào người thuê có thể nhận phòng?
      </legend>
      <div className="space-y-2">
        {[
          {
            id: 'now',
            label: 'Có thể nhận ngay',
            desc: 'Căn nhà đã sẵn sàng để người thuê chuyển vào.',
          },
          {
            id: 'date',
            label: 'Nhận phòng từ ngày cụ thể',
            desc: 'Chọn ngày căn nhà sẽ sẵn sàng cho thuê.',
          },
          {
            id: 'flexible',
            label: 'Thời gian linh hoạt',
            desc: 'Trao đổi và thống nhất với người thuê.',
          },
        ].map((o) => (
          <label
            key={o.id}
            className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 ${d.availability === o.id ? 'border-navy bg-info-soft' : 'border-border'}`}
          >
            <input
              type="radio"
              name="availability"
              className="mt-1 size-4 shrink-0 accent-navy"
              checked={d.availability === o.id}
              onChange={() => u('availability', o.id)}
            />
            <span>
              <strong className="block text-sm font-medium text-navy">{o.label}</strong>
              <span className="mt-1 block text-caption text-muted">{o.desc}</span>
            </span>
          </label>
        ))}
      </div>
      {d.availability === 'date' && (
        <Field label="Ngày nhận phòng" required error={e.availableDate}>
          <input
            type="date"
            aria-label="Ngày nhận phòng"
            value={d.availableDate}
            onChange={(ev) => u('availableDate', ev.target.value)}
            className="auth-input mt-3"
          />
        </Field>
      )}
    </fieldset>
  );
}
export function RulesFields({ draft: d, update: u }: StepProps) {
  return (
    <>
      <Choice
        label="Quy định giờ giấc"
        options={['Tự do giờ giấc', 'Có quy định giờ giấc']}
        value={d.curfew}
        onChange={(v) => u('curfew', v)}
      />
      {d.curfew === 'Có quy định giờ giấc' && (
        <div className="grid grid-cols-2 gap-3">
          <Field label="Giờ đóng cửa">
            <input
              aria-label="Giờ đóng cửa"
              type="time"
              className="auth-input"
              value={d.closeTime}
              onChange={(ev) => u('closeTime', ev.target.value)}
            />
          </Field>
          <Field label="Giờ mở cửa">
            <input
              aria-label="Giờ mở cửa"
              type="time"
              className="auth-input"
              value={d.openTime}
              onChange={(ev) => u('openTime', ev.target.value)}
            />
          </Field>
        </div>
      )}
      <Choice
        label="Nuôi thú cưng"
        options={['Có', 'Không', 'Cần trao đổi trước']}
        value={d.pets}
        onChange={(v) => u('pets', v)}
      />
      {d.pets === 'Cần trao đổi trước' && (
        <input
          aria-label="Ghi chú thú cưng"
          placeholder="Điều kiện nuôi thú cưng (không bắt buộc)"
          className="auth-input"
          value={d.petsNote}
          onChange={(ev) => u('petsNote', ev.target.value)}
        />
      )}
      <Choice
        label="Nấu ăn"
        options={['Có', 'Không', 'Có điều kiện']}
        value={d.cooking}
        onChange={(v) => u('cooking', v)}
      />
    </>
  );
}
export { TermsStep } from './TermsStep';
