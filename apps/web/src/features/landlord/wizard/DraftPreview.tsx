import { formatDraftPrice } from '@/lib/format';
import { normalizeListingFees } from '@dwell/types';
import { fullPublicLocationLabel } from '@/lib/location-label';
import { formatMoney, formatRentalCost } from '@/lib/format';
import { fixedPreview, type ListingDraft, type LocalPhoto } from './model';
export function DraftPreview({
  draft: d,
  photo,
  step = 4,
  photoCount = 0,
  hasVideo = false,
}: {
  draft: ListingDraft;
  photo?: LocalPhoto | null;
  step?: number;
  photoCount?: number;
  hasVideo?: boolean;
}) {
  return (
    <div className="space-y-4">
      <section className="rounded-xl border border-border bg-white p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-navy">Người thuê sẽ thấy</h2>
          <span className="text-caption text-muted">Bản nháp</span>
        </div>
        {photo && (
          <div className="mt-4 overflow-hidden rounded-lg">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={photo.src}
              alt="Ảnh bìa đang chọn"
              className="aspect-video w-full object-cover"
            />
          </div>
        )}
        <p className="mt-4 text-body font-medium text-navy">
          {d.title || `${d.type || 'Căn nhà'} · ${d.area || '—'} m²`}
        </p>
        <p className="mt-1 text-caption text-muted">
          {fullPublicLocationLabel({ ...d, addressLine: d.address }) || 'Chưa chọn khu vực'}
        </p>
        <p className="mt-4 border-t border-border pt-3 text-lg font-semibold text-navy">
          {d.rent ? `${formatDraftPrice(d.rent)}/tháng` : 'Chưa nhập tiền thuê'}
        </p>
        {step <= 3 && (
          <dl className="mt-3 divide-y divide-border">
            {[
              ['Loại hình', d.type || 'Chưa chọn'],
              ['Diện tích', d.area ? `${d.area} m²` : 'Chưa nhập'],
              ...(['Căn hộ', 'Căn hộ dịch vụ', 'Villa', 'Biệt thự'].includes(d.type)
                ? [['Số phòng ngủ', d.bedrooms || 'Chưa nhập']]
                : []),
              ['Nhà vệ sinh', d.bathroom],
              ['Bếp', d.kitchen],
              ['Nội thất', d.furnishing],
              ...(step === 3
                ? [
                    ['Ảnh bắt buộc', `${photoCount}/5`],
                    ['Video', hasVideo ? 'Đã chọn trên thiết bị' : 'Chưa có'],
                  ]
                : []),
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between gap-3 py-3 text-sm">
                <dt className="text-muted">{label}</dt>
                <dd className="text-right">{value}</dd>
              </div>
            ))}
          </dl>
        )}
        {step >= 4 && (
          <>
            <dl className="mt-3 divide-y divide-border">
              {normalizeListingFees(d.fees).map((f) => (
                <div
                  key={f.id}
                  className="flex flex-wrap justify-between gap-x-3 gap-y-1 py-3 text-sm"
                >
                  <dt>{f.name || 'Khoản phí mới'}</dt>
                  <dd className="text-right">
                    <p>
                      {f.mode === 'UNKNOWN'
                        ? 'Chưa cung cấp'
                        : f.mode === 'NEGOTIATED'
                          ? 'Thỏa thuận'
                          : f.amount !== ''
                            ? formatRentalCost(Number(f.amount), f.unit.replace('đ', ''))
                            : 'Chưa nhập'}
                    </p>
                    {!(f.amount !== '' && Number(f.amount) === 0) && (
                      <span className="text-caption text-muted">
                        {f.mode === 'FIXED' ? 'Cố định' : f.mode === 'USAGE' ? 'Theo sử dụng' : ''}
                      </span>
                    )}
                  </dd>
                </div>
              ))}
            </dl>
            <div className="mt-2 rounded-lg bg-surface p-3">
              <p className="text-sm font-medium text-navy">Chi phí cố định đã biết</p>
              <p className="mt-1 font-semibold tabular-nums text-navy">
                {/^\d+$/.test(d.rent) ? `${formatMoney(fixedPreview(d))}/tháng` : 'Chưa cung cấp'}
              </p>
              <p className="mt-2 text-caption text-muted">
                Không gồm cọc, phí sử dụng, thỏa thuận và khoản chưa cung cấp. Tính mẫu cho 1 người,
                1 xe.
              </p>
            </div>
            <div className="mt-3 flex flex-wrap justify-between gap-2 border-t border-border pt-3 text-sm">
              <span>Tiền cọc</span>
              <strong className="font-medium">
                {d.deposit === '' ? 'Chưa cung cấp' : formatRentalCost(Number(d.deposit))}
              </strong>
            </div>
          </>
        )}
        {step >= 2 && (
          <dl className="mt-4 divide-y divide-border">
            {[
              [
                'Nhận phòng',
                d.availability === 'now'
                  ? 'Ngay'
                  : d.availability === 'date'
                    ? d.availableDate || 'Chưa chọn ngày'
                    : 'Linh hoạt',
              ],
              ['Thuê tối thiểu', `${d.minLease} tháng`],
              ['Hợp đồng', `${d.contractMonths} tháng`],
              ['Số người tối đa', `${d.maxTenants} người`],
              [
                'Giờ giấc',
                d.curfew === 'Có quy định giờ giấc'
                  ? `${d.curfew} (${d.closeTime}–${d.openTime})${d.curfewNote ? ` · ${d.curfewNote}` : ''}`
                  : d.curfew,
              ],
              [
                'Thú cưng',
                `${d.pets}${d.pets === 'Cần trao đổi trước' && d.petsNote ? ` · ${d.petsNote}` : ''}`,
              ],
              ['Nấu ăn', d.cooking],
              [
                'Báo trước khi trả phòng',
                /^\d+$/.test(d.noticeDays) ? `${d.noticeDays} ngày` : d.noticeDays,
              ],
              ['Gia hạn hợp đồng', d.renewal],
              ['Hút thuốc', d.smoking],
              [
                'Tiếng ồn',
                d.noise === 'Có khung giờ hạn chế' ? `${d.quietStart}–${d.quietEnd}` : d.noise,
              ],
              ['Quy định khác', d.otherRules || 'Chưa cung cấp'],
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between gap-3 py-3 text-sm">
                <dt className="text-muted">{label}</dt>
                <dd className="text-right">{value}</dd>
              </div>
            ))}
          </dl>
        )}
        <p className="mt-4 text-caption text-muted">
          Thông tin cập nhật theo dữ liệu bạn nhập, chưa phải tin công khai.
        </p>
      </section>
      <section className="rounded-xl border border-border bg-white p-4">
        <h2 className="text-sm font-semibold text-navy">Thông tin nào được công khai?</h2>
        <h3 className="mt-4 text-caption font-medium uppercase text-success">Công khai</h3>
        <p className="mt-2 text-sm text-muted">
          Loại hình; phường/xã, quận/huyện; mô tả, hình ảnh, chi phí và điều kiện thuê.
        </p>
        <h3 className="mt-4 border-t border-border pt-4 text-caption font-medium uppercase text-muted">
          Không công khai
        </h3>
        <p className="mt-2 text-sm text-muted">
          Số nhà, tên đường, số điện thoại đầy đủ và email liên hệ không xuất hiện trong bản xem
          trước này.
        </p>
      </section>
    </div>
  );
}
