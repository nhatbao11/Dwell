import { Field } from './Fields';
import { formatMoney } from '@/lib/format';
import { fixedPreview, type LocalPhoto } from './model';
import type { StepProps } from './PropertySteps';
import type { ReactNode } from 'react';
function ReviewBlock({
  title,
  step,
  onEdit,
  children,
}: {
  title: string;
  step: number;
  onEdit: (s: number) => void;
  children: ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-xl border border-border">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
        <h2 className="text-base font-semibold text-navy">{title}</h2>
        <button
          type="button"
          onClick={() => onEdit(step)}
          className="text-link text-sm font-medium text-navy"
        >
          Sửa ở bước {step} ↗
        </button>
      </div>
      <div className="space-y-3 p-4 text-sm">{children}</div>
    </section>
  );
}
export function ReviewStep({
  draft: d,
  update: u,
  errors: e,
  photos,
  onEdit,
}: { photos: (LocalPhoto | null)[]; onEdit: (s: number) => void } & StepProps) {
  return (
    <div className="space-y-4">
      <ReviewBlock title="Loại hình và địa điểm" step={1} onEdit={onEdit}>
        <p>
          {d.type} · {d.area || '—'} m²
        </p>
        <p>{[d.ward, d.district, d.province].filter(Boolean).join(', ')}</p>
        <p className="text-caption text-muted">
          Địa chỉ chi tiết được giữ kín trong bản xem trước công khai.
        </p>
      </ReviewBlock>
      <ReviewBlock title="Thông tin căn nhà" step={2} onEdit={onEdit}>
        <h3 className="font-medium text-navy">{d.title || 'Chưa nhập tiêu đề'}</h3>
        <p className="whitespace-pre-wrap text-muted">{d.description || 'Chưa cung cấp mô tả'}</p>
        <p>
          {d.furnishing} · Nhà vệ sinh {d.bathroom.toLowerCase()} · Bếp {d.kitchen.toLowerCase()}
        </p>
      </ReviewBlock>
      <ReviewBlock title="Hình ảnh" step={3} onEdit={onEdit}>
        <div className="flex flex-wrap gap-2">
          {photos.map(
            (photo, i) =>
              photo && (
                <div key={i} className="w-24">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photo.src}
                    alt={`Góc chụp ${i + 1}`}
                    className="aspect-video w-full rounded-lg object-cover"
                  />
                </div>
              ),
          )}
        </div>
        <p>{photos.filter(Boolean).length}/5 góc chụp đã chọn trên thiết bị.</p>
      </ReviewBlock>
      <ReviewBlock title="Tiền thuê và các khoản phí" step={4} onEdit={onEdit}>
        <div className="flex flex-wrap justify-between gap-2">
          <span>Tiền thuê</span>
          <strong>{d.rent ? formatMoney(Number(d.rent)) : 'Chưa cung cấp'}</strong>
        </div>
        {d.fees.map((f) => (
          <div
            key={f.id}
            className="flex flex-wrap justify-between gap-2 border-t border-border pt-3"
          >
            <span>{f.name}</span>
            <span>
              {f.mode === 'UNKNOWN'
                ? 'Chưa cung cấp'
                : f.mode === 'NEGOTIATED'
                  ? 'Thỏa thuận'
                  : f.amount !== ''
                    ? `${formatMoney(Number(f.amount))}${f.unit.replace('đ', '')} · ${f.mode === 'FIXED' ? 'Cố định' : 'Theo sử dụng'}`
                    : 'Chưa nhập'}
            </span>
          </div>
        ))}
        <div className="rounded-lg bg-surface p-3">
          <p className="font-medium text-navy">
            Chi phí cố định đã biết:{' '}
            {d.rent ? `${formatMoney(fixedPreview(d))}/tháng` : 'Chưa cung cấp'}
          </p>
          <p className="mt-2 text-caption text-muted">
            Không gồm cọc, phí sử dụng và khoản chưa biết. Tính cho 1 người và 1 xe.
          </p>
        </div>
        <p>Tiền cọc: {d.deposit === '' ? 'Chưa cung cấp' : formatMoney(Number(d.deposit))}</p>
        <p className="text-muted">{d.depositPolicy || 'Chưa cung cấp điều kiện hoàn cọc'}</p>
      </ReviewBlock>
      <ReviewBlock title="Điều kiện thuê" step={5} onEdit={onEdit}>
        <p>
          Thuê tối thiểu {d.minLease} tháng · Tối đa {d.maxTenants} người
        </p>
        <p>
          Nhận phòng:{' '}
          {d.availability === 'now'
            ? 'Ngay'
            : d.availability === 'date'
              ? d.availableDate
              : 'Linh hoạt'}
        </p>
        <p>
          {d.curfew} · Thú cưng: {d.pets.toLowerCase()} · Nấu ăn: {d.cooking.toLowerCase()}
        </p>
      </ReviewBlock>
      <section className="rounded-xl border border-border p-4">
        <h2 className="mb-4 text-base font-semibold text-navy">Thông tin liên hệ</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Họ và tên" required error={e.contactName}>
            <input
              aria-label="Họ tên liên hệ"
              autoComplete="name"
              className="auth-input"
              value={d.contactName}
              onChange={(ev) => u('contactName', ev.target.value)}
            />
          </Field>
          <Field label="Số điện thoại" required error={e.phone}>
            <input
              aria-label="Số điện thoại liên hệ"
              type="tel"
              autoComplete="tel"
              className="auth-input"
              value={d.phone}
              onChange={(ev) => u('phone', ev.target.value)}
            />
          </Field>
        </div>
        <div className="mt-4">
          <Field label="Email nhận thông báo (không bắt buộc)" error={e.email}>
            <input
              aria-label="Email nhận thông báo"
              type="email"
              autoComplete="email"
              className="auth-input"
              value={d.email}
              onChange={(ev) => u('email', ev.target.value)}
            />
          </Field>
        </div>
        <p className="mt-3 text-caption text-muted">
          Thông tin liên hệ không xuất hiện trong bản xem trước công khai.
        </p>
      </section>
      <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border p-4 text-sm">
        <input
          type="checkbox"
          className="mt-1 size-4 shrink-0 accent-navy"
          checked={d.consent}
          onChange={(ev) => u('consent', ev.target.checked)}
        />
        Tôi xác nhận thông tin là đúng và tôi có quyền cho thuê căn nhà này.
      </label>
      {e.consent && (
        <p role="alert" className="text-sm text-[#b42318]">
          {e.consent}
        </p>
      )}
    </div>
  );
}
