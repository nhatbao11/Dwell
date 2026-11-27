import { formatDraftPrice } from '@/lib/format';
import { normalizeListingFees } from '@dwell/types';
import { fullPublicLocationLabel } from '@/lib/location-label';
import { formatRentalCost } from '@/lib/format';
import { useRef } from 'react';
import { RefreshCw, ArrowUpRight, X } from '@/components/ui/icons';
import type { ListingDraft, LocalPhoto } from './model';
import { fixedPreview } from './model';
import { FEE_MODES, formatAmount } from './CostsStep';
import styles from './CostsSidebar.module.css';
export function CostsSidebar({
  draft: d,
  photo,
}: {
  draft: ListingDraft;
  photo?: LocalPhoto | null;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const known = /^\d+$/.test(d.rent) && Number(d.rent) > 0;
  const fees = (
    <dl className={styles.fees}>
      {normalizeListingFees(d.fees).map((f) => (
        <div key={f.id}>
          <dt>{f.name || 'Khoản phí khác'}</dt>
          <dd>
            <p>
              {f.mode === 'UNKNOWN'
                ? 'Chưa cung cấp'
                : f.mode === 'NEGOTIATED'
                  ? 'Thỏa thuận'
                  : f.amount === ''
                    ? 'Chưa nhập số tiền'
                    : formatRentalCost(
                        Number(f.amount),
                        f.mode === 'USAGE' ? `/${f.unit.replace(/^đ\//, '')}` : '',
                      )}
            </p>
            {!(
              f.amount !== '' &&
              Number(f.amount) === 0 &&
              ['FIXED', 'USAGE'].includes(f.mode)
            ) && <span data-mode={f.mode}>{FEE_MODES.find((m) => m.value === f.mode)?.label}</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
  return (
    <div className={styles.sidebar}>
      <div className={styles.heading}>
        <h2>Người thuê sẽ thấy</h2>
        <span>Bản xem trước</span>
      </div>
      <div className={styles.listing}>
        {photo && (
          <div className={styles.thumbnail}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo.src} alt="Ảnh đại diện căn nhà" />
          </div>
        )}
        <div>
          <p>{d.title || 'Tin chưa có tiêu đề'}</p>
          <span>
            {fullPublicLocationLabel({ ...d, addressLine: d.address }) || 'Chưa chọn khu vực'}
          </span>
        </div>
      </div>
      <p className={styles.rent}>
        {formatDraftPrice(d.rent)}
        <span>/tháng</span>
      </p>
      {fees}
      <div className={styles.total}>
        <p>
          Chi phí cố định đã biết{' '}
          <strong>{known ? `${formatAmount(String(fixedPreview(d)))} đ` : 'Chưa cung cấp'}</strong>
        </p>
        <span>
          Chưa gồm điện, nước theo sử dụng và phí chưa cung cấp.
          {normalizeListingFees(d.fees).some((f) => f.mode === 'FIXED' && /người|xe/.test(f.unit))
            ? ' Tạm tính cho 1 người, 1 xe.'
            : ''}
        </span>
      </div>
      <div className={styles.deposit}>
        <div>
          <p>Tiền cọc</p>
          <span>Không cộng vào chi phí hằng tháng</span>
        </div>
        <strong>{d.deposit !== '' ? formatRentalCost(Number(d.deposit)) : 'Chưa cung cấp'}</strong>
      </div>
      <p className={styles.note}>
        <RefreshCw size={12} />
        Con số này cập nhật theo những gì bạn nhập ở bên trái.
      </p>
      <button type="button" className={styles.preview} onClick={() => dialog.current?.showModal()}>
        Mở bản xem trước đầy đủ <ArrowUpRight size={13} />
      </button>
      <dialog
        ref={dialog}
        className={styles.dialog}
        onClick={(ev) => {
          if (ev.target === ev.currentTarget) dialog.current?.close();
        }}
      >
        <div className={styles.heading}>
          <h2>Bản xem trước tiền thuê và các khoản phí</h2>
          <button
            type="button"
            aria-label="Đóng bản xem trước"
            onClick={() => dialog.current?.close()}
          >
            <X size={18} />
          </button>
        </div>
        <h3>{d.title || 'Tin chưa có tiêu đề'}</h3>
        <p className={styles.rent}>{formatDraftPrice(d.rent)}</p>
        {fees}
        <div className={styles.deposit}>
          <p>Tiền cọc</p>
          <strong>
            {d.deposit !== '' ? formatRentalCost(Number(d.deposit)) : 'Chưa cung cấp'}
          </strong>
        </div>
        <p className={styles.policy}>{d.depositPolicy || 'Chưa cung cấp điều kiện hoàn cọc'}</p>
      </dialog>
    </div>
  );
}
