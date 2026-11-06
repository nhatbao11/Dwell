import { MapPin, Images } from '@/components/ui/icons';
import type { ListingDraft, LocalPhoto, LocalVideo } from './model';
import { PHOTO_LABELS } from './model';
import styles from './PropertySidebar.module.css';
export function MediaSidebar({
  draft,
  photos,
  extras,
  video,
  cover,
}: {
  draft: ListingDraft;
  photos: (LocalPhoto | null)[];
  extras: LocalPhoto[];
  video: LocalVideo | null;
  cover: number;
}) {
  const count = photos.filter(Boolean).length,
    photo = photos[cover] || photos.find(Boolean);
  const duration = video?.seconds
    ? `${Math.floor(video.seconds / 60)
        .toString()
        .padStart(2, '0')}:${Math.round(video.seconds % 60)
        .toString()
        .padStart(2, '0')}`
    : '';
  const ready = count === 5 && video && !video.validationError && draft.mediaConsent;
  return (
    <div className={`${styles.cards} ${styles.mediaCards}`}>
      <section>
        <div className={styles.header}>
          <h2>Xem trước tin đăng</h2>
          <span>
            <i />
            bản nháp
          </span>
        </div>
        {photo && (
          <div className={styles.coverImage}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo.src} alt="Ảnh đại diện tin đăng" />
            <span>
              <Images size={12} />
              {count + extras.length} ảnh
            </span>
          </div>
        )}
        <p className={styles.title}>{draft.title || 'Tin chưa có tiêu đề'}</p>
        <p className={styles.location}>
          <MapPin size={13} />
          {[draft.ward, draft.province].filter(Boolean).join(', ') || 'Chưa chọn khu vực'}
        </p>
        <h3 className="mt-3 text-[15px] font-medium">Hình ảnh căn nhà</h3>
        <dl>
          {[
            ['Ảnh bắt buộc', `${count}/5`],
            ['Ảnh bổ sung', String(extras.length)],
            [
              'Ảnh đại diện',
              photo
                ? photos.indexOf(photo) === 0
                  ? 'Toàn cảnh'
                  : PHOTO_LABELS[photos.indexOf(photo)] || 'Đã chọn'
                : 'Chưa chọn',
            ],
            [
              'Video',
              video
                ? `${video.assetId ? 'Đã tải lên' : 'Đã chọn'}${duration ? ` · ${duration}` : ''}`
                : 'Chưa chọn',
            ],
            [
              'Trạng thái',
              count < 5
                ? 'Chưa đủ ảnh bắt buộc'
                : !video
                  ? 'Chưa có video'
                  : video.validationError
                    ? 'Video cần kiểm tra'
                    : !draft.mediaConsent
                      ? 'Chưa xác nhận nội dung'
                      : 'Đã đủ nội dung',
            ],
          ].map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd
                className={
                  label === 'Ảnh bắt buộc'
                    ? count < 5
                      ? styles.statusWarning
                      : styles.statusReady
                    : label === 'Video' && video
                      ? video.validationError
                        ? styles.statusWarning
                        : styles.statusReady
                      : label === 'Trạng thái'
                        ? ready
                          ? styles.statusReady
                          : styles.statusWarning
                        : undefined
                }
              >
                {value}
              </dd>
            </div>
          ))}
        </dl>
        <p className={styles.mediaNote}>
          Thông tin này sẽ được hiển thị trên trang tin đăng sau khi DWELL kiểm duyệt.
        </p>
      </section>
      <section>
        <h2>DWELL kiểm tra gì?</h2>
        <p className={styles.mediaIntro}>
          Tự động: số lượng tệp, định dạng, dung lượng, độ phân giải, thời lượng video, trạng thái
          tải lên.
        </p>
        <p className={styles.reviewNote}>
          Kiểm duyệt bổ sung: ảnh có đúng góc chụp, đúng căn nhà và phản ánh trung thực hiện trạng
          hay không.
        </p>
      </section>
    </div>
  );
}
