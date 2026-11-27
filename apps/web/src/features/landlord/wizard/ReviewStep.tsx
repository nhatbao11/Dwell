import { formatDraftPrice } from '@/lib/format';
import { normalizeListingFees } from '@dwell/types';
import { fullPublicLocationLabel } from '@/lib/location-label';
import { formatRentalCost } from '@/lib/format';
import { FieldError } from '@/components/ui/FieldError';
import { LockKeyhole, Info, Star, Phone, ArrowUpRight, Check } from '@/components/ui/icons';
import { Field } from './Fields';
import { fixedPreview, PHOTO_LABELS, type LocalPhoto, type LocalVideo } from './model';
import { FEE_MODES } from './CostsStep';
import type { StepProps } from './PropertySteps';
import type { ReactNode } from 'react';
import styles from './ReviewStep.module.css';
const money = (v: string) => (v === '' ? 'Chưa cung cấp' : formatRentalCost(Number(v)));
function ReviewBlock({
  title,
  step,
  onEdit,
  hint,
  children,
}: {
  title: string;
  step?: number;
  onEdit: (step: number) => void;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <section className={styles.card}>
      <div className={styles.heading}>
        <h2>{title}</h2>
        {step ? (
          <button type="button" onClick={() => onEdit(step)}>
            Sửa ở bước {step} <ArrowUpRight size={13} />
          </button>
        ) : (
          hint && <span>{hint}</span>
        )}
      </div>
      <div className={styles.cardBody}>{children}</div>
    </section>
  );
}
function FeeLine({
  name,
  hint,
  amount,
  mode,
  free = false,
}: {
  name: string;
  hint?: string;
  amount: string;
  mode?: string;
  free?: boolean;
}) {
  return (
    <div className={styles.fee}>
      <div>
        <p>{name}</p>
        {hint && !free && <small>{hint}</small>}
      </div>
      <div>
        <strong data-unknown={mode === 'UNKNOWN' || undefined}>{amount}</strong>
        {mode && !free && (
          <span className={styles.tag} data-mode={mode}>
            {FEE_MODES.find((m) => m.value === mode)?.label}
          </span>
        )}
      </div>
    </div>
  );
}
export function ReviewStep({
  draft: d,
  update: u,
  errors: e,
  photos,
  extras,
  video,
  cover,
  onEdit,
}: StepProps & {
  photos: (LocalPhoto | null)[];
  extras: LocalPhoto[];
  video: LocalVideo | null;
  cover: number;
  onEdit: (step: number) => void;
}) {
  const allPhotos = [
    ...photos.flatMap((p, i) =>
      p ? [{ photo: p, label: PHOTO_LABELS[i], cover: i === cover }] : [],
    ),
    ...extras.map((p) => ({ photo: p, label: 'Ảnh bổ sung', cover: false })),
  ];
  const missing = PHOTO_LABELS.filter((_, i) => !photos[i]);
  const available =
    d.availability === 'now'
      ? 'Có thể nhận ngay'
      : d.availability === 'date'
        ? d.availableDate
          ? new Intl.DateTimeFormat('vi-VN').format(new Date(`${d.availableDate}T00:00:00`))
          : 'Chưa chọn ngày'
        : 'Linh hoạt';
  return (
    <div className={styles.review}>
      <ReviewBlock title="Loại hình và địa điểm" step={1} onEdit={onEdit}>
        <dl className={styles.rows}>
          <div>
            <dt>Loại hình</dt>
            <dd>{d.type || 'Chưa cung cấp'}</dd>
          </div>
          <div>
            <dt>Khu vực công khai</dt>
            <dd>{[d.ward, d.province].filter(Boolean).join(', ') || 'Chưa cung cấp'}</dd>
          </div>
          <div>
            <dt>Địa chỉ chi tiết</dt>
            <dd>{fullPublicLocationLabel({ ...d, addressLine: d.address }) || 'Chưa cung cấp'}</dd>
          </div>
        </dl>
      </ReviewBlock>
      <ReviewBlock title="Thông tin căn nhà" step={2} onEdit={onEdit}>
        <h3 className={styles.title}>{d.title || 'Chưa nhập tiêu đề'}</h3>
        <p className={styles.propertySummary}>
          {d.area ? `${d.area} m²` : 'Chưa nhập diện tích'}
          {['Căn hộ', 'Căn hộ dịch vụ', 'Villa', 'Biệt thự'].includes(d.type) &&
            ` · ${d.bedrooms ? `${d.bedrooms} phòng ngủ` : 'Chưa nhập số phòng ngủ'}`}{' '}
          · {d.furnishing} · Nhà vệ sinh {d.bathroom.toLowerCase()} · Bếp {d.kitchen.toLowerCase()}
        </p>
        <details className={styles.description}>
          <summary>Xem mô tả và tiện ích</summary>
          <p>{d.description || 'Chưa cung cấp mô tả'}</p>
          {d.equipment.length > 0 && <p>Trang thiết bị: {d.equipment.join(', ')}</p>}
          {d.amenities.length > 0 && <p>Tiện ích: {d.amenities.join(', ')}</p>}
        </details>
      </ReviewBlock>
      <ReviewBlock title="Hình ảnh" step={3} onEdit={onEdit}>
        <div className={styles.photos}>
          {allPhotos.map(({ photo, label, cover: isCover }, i) => (
            <div key={`${photo.fingerprint}-${i}`} title={label}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photo.src} alt={label} />
              {isCover && (
                <span>
                  <Star size={11} />
                  Ảnh bìa
                </span>
              )}
            </div>
          ))}
        </div>
        <div className={styles.photoFooter}>
          <strong>{allPhotos.length ? `${allPhotos.length} ảnh đã chọn` : 'Chưa có ảnh'}</strong>
          <button type="button" onClick={() => onEdit(3)}>
            Đổi ảnh bìa
          </button>
        </div>
        {missing.length > 0 && (
          <p className={styles.notice}>
            <Info size={13} />
            Còn thiếu ảnh bắt buộc: {missing.join(', ').toLowerCase()}. Phần còn thiếu sẽ hiển thị
            là thiếu, không dùng ảnh khác thay vào.
          </p>
        )}
        <p className={styles.notice}>
          <Info size={13} />
          {video
            ? `Video: ${video.name}${video.seconds ? ` · ${Math.round(video.seconds)} giây` : ''}${video.validationError ? ` · ${video.validationError}` : ''}`
            : 'Chưa đính kèm video tổng quan (không bắt buộc).'}
        </p>
      </ReviewBlock>
      <ReviewBlock title="Tiền thuê và các khoản phí" step={4} onEdit={onEdit}>
        <p className={styles.providerNote}>Thông tin do người đăng cung cấp</p>
        <FeeLine
          name="Tiền thuê"
          hint="Thanh toán hằng tháng"
          amount={formatDraftPrice(d.rent)}
          mode={/^\d+$/.test(d.rent) ? 'FIXED' : 'NEGOTIATED'}
          free={d.rent !== '' && Number(d.rent) === 0}
        />
        {normalizeListingFees(d.fees).map((f) => (
          <FeeLine
            key={f.id}
            name={f.name || 'Khoản phí khác'}
            hint={
              f.mode === 'UNKNOWN'
                ? 'Bạn chưa nhập khoản này'
                : f.mode === 'NEGOTIATED'
                  ? 'Trao đổi với chủ nhà'
                  : f.unit.includes('người')
                    ? 'Mỗi người ở, hằng tháng'
                    : f.unit.includes('xe')
                      ? 'Mỗi xe, hằng tháng'
                      : f.unit.includes('kWh')
                        ? 'Theo số kWh sử dụng'
                        : f.unit.includes('m³')
                          ? 'Theo số m³ sử dụng'
                          : f.unit.includes('tháng')
                            ? 'Hằng tháng'
                            : 'Theo mỗi lần'
            }
            amount={
              f.mode === 'UNKNOWN'
                ? 'Chưa cung cấp'
                : f.mode === 'NEGOTIATED'
                  ? 'Thỏa thuận'
                  : f.amount === ''
                    ? 'Chưa nhập số tiền'
                    : formatRentalCost(
                        Number(f.amount),
                        f.mode === 'USAGE' ? `/${f.unit.replace(/^đ\//, '')}` : '',
                      )
            }
            mode={f.mode}
            free={f.amount !== '' && Number(f.amount) === 0 && ['FIXED', 'USAGE'].includes(f.mode)}
          />
        ))}
        <div className={styles.total}>
          <p>
            <strong>Chi phí cố định đã biết</strong>
            <strong>
              {/^\d+$/.test(d.rent) ? `${money(String(fixedPreview(d)))}/tháng` : 'Chưa cung cấp'}
            </strong>
          </p>
          <small>
            Chưa gồm phí theo sử dụng và phí chưa cung cấp. Tiền cọc tính riêng.
            {normalizeListingFees(d.fees).some((f) => f.mode === 'FIXED' && /người|xe/.test(f.unit))
              ? ' Tạm tính cho 1 người, 1 xe.'
              : ''}
          </small>
        </div>
        <FeeLine
          name="Tiền cọc"
          hint={[
            d.depositBasis !== 'Số tiền cụ thể' ? `Bằng ${d.depositBasis.toLowerCase()}` : '',
            d.depositPolicy || 'Chưa cung cấp điều kiện hoàn cọc',
          ]
            .filter(Boolean)
            .join(' · ')}
          amount={money(d.deposit)}
        />
      </ReviewBlock>
      <ReviewBlock title="Điều kiện thuê" step={2} onEdit={onEdit}>
        <dl className={`${styles.rows} ${styles.termsGrid}`}>
          {[
            ['Thời hạn tối thiểu', `${d.minLease} tháng`],
            ['Số người tối đa', `${d.maxTenants} người`],
            ['Nội thất', d.furnishing],
            ['Ngày có thể vào ở', available],
          ].map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <details className={styles.description}>
          <summary>Xem đầy đủ điều kiện thuê</summary>
          <dl className={styles.rows}>
            {[
              ['Hợp đồng', `${d.contractMonths} tháng`],
              ['Gia hạn', d.renewal],
              [
                'Báo trước khi trả phòng',
                /^\d+$/.test(d.noticeDays) ? `${d.noticeDays} ngày` : d.noticeDays,
              ],
              [
                'Giờ giấc',
                d.curfew === 'Có quy định giờ giấc'
                  ? `${d.closeTime}–${d.openTime}${d.curfewNote ? ` · ${d.curfewNote}` : ''}`
                  : d.curfew,
              ],
              [
                'Thú cưng',
                `${d.pets}${d.pets === 'Cần trao đổi trước' && d.petsNote ? ` · ${d.petsNote}` : ''}`,
              ],
              ['Nấu ăn', d.cooking],
              ['Hút thuốc', d.smoking],
              [
                'Tiếng ồn',
                d.noise === 'Có khung giờ hạn chế' ? `${d.quietStart}–${d.quietEnd}` : d.noise,
              ],
              ['Quy định khác', d.otherRules || 'Chưa cung cấp'],
            ].map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </details>
      </ReviewBlock>
      <ReviewBlock title="Thông tin liên hệ" hint="Chỉnh sửa trực tiếp tại đây" onEdit={onEdit}>
        <div className={styles.contactGrid}>
          <Field label="Họ và tên" required error={e.contactName}>
            <input
              aria-label="Họ tên liên hệ"
              autoComplete="name"
              className={styles.input}
              value={d.contactName}
              onChange={(ev) => u('contactName', ev.target.value)}
            />
          </Field>
          <div className={styles.phone}>
            <Field label="Số điện thoại" required error={e.phone}>
              <input
                aria-label="Số điện thoại liên hệ"
                type="tel"
                autoComplete="tel"
                className={styles.input}
                value={d.phone}
                onChange={(ev) => u('phone', ev.target.value)}
              />
            </Field>
            <Phone size={15} />
          </div>
        </div>
        <div className={styles.email}>
          <Field label="Email nhận thông báo (không bắt buộc)" error={e.email}>
            <input
              aria-label="Email nhận thông báo"
              type="email"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              autoComplete="email"
              className={styles.input}
              value={d.email}
              onChange={(ev) => u('email', ev.target.value)}
            />
          </Field>
        </div>
        <p className={styles.notice}>
          <LockKeyhole size={13} />
          Số điện thoại đầy đủ và email không xuất hiện trong bản xem trước công khai.
        </p>
      </ReviewBlock>
      <section className={`${styles.card} ${styles.consent}`}>
        <label>
          <input
            type="checkbox"
            checked={d.consent}
            onChange={(ev) => u('consent', ev.target.checked)}
          />
          <span className={styles.checkbox}>
            <Check size={14} />
          </span>
          <span>Tôi xác nhận thông tin trên là đúng và tôi có quyền cho thuê căn nhà này.</span>
        </label>
        {e.consent && <FieldError message={e.consent} />}
        <p className={styles.notice}>
          <Info size={13} />
          Gửi tin không có nghĩa là tin đã được xác minh. DWELL sẽ kiểm tra theo quy định nội dung
          trước khi hiển thị.
        </p>
      </section>
    </div>
  );
}
