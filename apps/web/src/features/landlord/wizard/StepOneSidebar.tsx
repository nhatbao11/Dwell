import { formatDraftPrice } from '@/lib/format';
import { fullPublicLocationLabel } from '@/lib/location-label';
import { Eye, LockKeyhole, MapPin } from '@/components/ui/icons';
import type { ListingDraft } from './model';
import styles from './StepOne.module.css';

export function StepOneSidebar({ draft, photoCount }: { draft: ListingDraft; photoCount: number }) {
  return (
    <div className={styles.sidebarCards}>
      <section>
        <h2>Thông tin nào sẽ công khai?</h2>
        <h3 className={styles.publicLabel}>
          <Eye size={13} />
          Công khai
        </h3>
        <ul>
          <li>Loại hình</li>
          <li>Phường/Xã và Tỉnh/Thành</li>
          <li>Số nhà, tên đường và vị trí bản đồ</li>
          <li>Tiêu đề, mô tả, hình ảnh</li>
        </ul>
        <div className={styles.privateInfo}>
          <h3>
            <LockKeyhole size={13} />
            Không công khai
          </h3>
          <ul>
            <li>Số điện thoại đầy đủ</li>
            <li>Email liên hệ</li>
          </ul>
        </div>
      </section>
      <section>
        <div className="flex flex-wrap items-center gap-1.5">
          <h2>Xem trước tin đăng</h2>
          <span className="size-1.5 rounded-full bg-gold" />
          <span className={styles.draftLabel}>bản nháp</span>
        </div>
        <div className={styles.previewBox}>
          <p className="text-[14.5px] font-medium">
            {draft.type || 'Chưa chọn loại hình'}
            {draft.area && (
              <span className="text-[13px] font-normal text-muted"> · {draft.area} m²</span>
            )}
          </p>
          <p className="mt-1 flex items-start gap-1.5 text-muted">
            <MapPin size={13} className="mt-0.5 shrink-0" />
            {fullPublicLocationLabel({ ...draft, addressLine: draft.address }) ||
              'Chưa chọn khu vực'}
          </p>
          <dl className="mt-2.5 space-y-1.5 border-t border-border pt-2.5">
            <div className="flex justify-between gap-2">
              <dt>Tiền thuê</dt>
              <dd>{draft.rent ? formatDraftPrice(draft.rent) : 'chưa nhập'}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt>Hình ảnh</dt>
              <dd>{photoCount ? `${photoCount} ảnh` : 'chưa có'}</dd>
            </div>
          </dl>
        </div>
        <p className={styles.previewNote}>
          Các bước sau sẽ điền phần còn lại. Phần chưa nhập sẽ hiển thị là “Chưa cung cấp”, không
          phải 0 đ.
        </p>
      </section>
    </div>
  );
}
