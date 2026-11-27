import { FieldError } from '@/components/ui/FieldError';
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
        <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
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
            { name: 'Villa', icon: Home, desc: 'Villa cho thuê nguyên căn, có không gian riêng.' },
            {
              name: 'Biệt thự',
              icon: Home,
              desc: 'Biệt thự cho thuê nguyên căn, có nhiều phòng ngủ.',
            },
            ...(d.type === 'Căn hộ'
              ? [{ name: 'Căn hộ', icon: Building2, desc: 'Loại hình của tin hiện tại.' }]
              : []),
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
        <div className="mt-2.5 grid grid-cols-2 gap-2.5 sm:mt-4 sm:gap-3">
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
