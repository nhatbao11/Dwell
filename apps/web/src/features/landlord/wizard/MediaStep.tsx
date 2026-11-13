'use client';

import { DialogSurface } from '@/components/ui/DialogSurface';
import styles from './MediaStep.module.css';

import { FieldError } from '@/components/ui/FieldError';
import { useToast } from '@/components/providers/ToastProvider';
import { useEffect, useId, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import {
  Upload,
  ImagePlus,
  Trash2,
  Plus,
  Check,
  Maximize2,
  RefreshCw,
  GripVertical,
  ChevronDown,
  X,
} from '@/components/ui/icons';
import { LocalVideoPreview } from './LocalVideoPreview';
import { PHOTO_LABELS, type LocalPhoto, type LocalVideo } from './model';
import type { StepProps } from './PropertySteps';
import { createLocalVideo } from '../video-validation';
import { mediaFingerprint } from '../media-fingerprint';
async function readPhoto(file: File): Promise<LocalPhoto> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type))
    throw new Error('Chọn ảnh JPG, PNG hoặc WebP.');
  if (file.size > 10 * 1024 * 1024) throw new Error('Ảnh không được vượt quá 10 MB.');
  const src = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = 'async';
    const dimensions = new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('Không đọc được ảnh. Chọn lại tệp JPG, PNG hoặc WebP.'));
      img.src = src;
    });
    // Read dimensions and hash concurrently; no need to fully decode pixels before showing the file.
    const [, fingerprint] = await Promise.all([dimensions, mediaFingerprint(file)]);
    return {
      file,
      fingerprint,
      src,
      name: file.name,
      width: img.width,
      height: img.height,
      size: file.size,
    };
  } catch (error) {
    URL.revokeObjectURL(src);
    throw error;
  }
}
export function MediaStep({
  draft,
  update,
  errors,
  photos,
  setPhotos,
  extras,
  setExtras,
  video,
  setVideo,
  cover,
  setCover,
  trackUrl,
  active = true,
}: StepProps & {
  active?: boolean;
  photos: (LocalPhoto | null)[];
  setPhotos: Dispatch<SetStateAction<(LocalPhoto | null)[]>>;
  extras: LocalPhoto[];
  setExtras: (p: LocalPhoto[]) => void;
  video: LocalVideo | null;
  setVideo: (v: LocalVideo | null) => void;
  cover: number;
  setCover: (v: number) => void;
  trackUrl: (url: string) => void;
}) {
  const { notify } = useToast();
  const [feedback, setFeedback] = useState('');
  const [feedbackError, setFeedbackError] = useState(false);
  const [busyPhotos, setBusyPhotos] = useState<Set<number>>(() => new Set());
  const [busyExtras, setBusyExtras] = useState(false);
  const photoState = useRef(photos);
  useEffect(() => {
    photoState.current = photos;
  }, [photos]);
  const id = useId();
  const [dragging, setDragging] = useState<number | null>(null);
  const [expanded, setExpanded] = useState<{ src: string; name: string } | null>(null);
  async function photo(file: File | undefined, index: number) {
    if (!file) return;
    if (busyPhotos.has(index)) return;
    setBusyPhotos((current) => new Set(current).add(index));
    setFeedbackError(false);
    setFeedback('Đang đọc ảnh trên thiết bị…');
    try {
      const p = await readPhoto(file);
      if (photoState.current.some((old, i) => i !== index && old?.fingerprint === p.fingerprint)) {
        URL.revokeObjectURL(p.src);
        throw new Error('Ảnh này đã dùng cho góc chụp khác. Chọn ảnh riêng cho từng góc.');
      }
      trackUrl(p.src);
      if (!photoState.current[cover]) setCover(index);
      photoState.current = photoState.current.map((old, i) => (i === index ? p : old));
      setPhotos((current) => current.map((old, i) => (i === index ? p : old)));
      setFeedback('Đã chọn ảnh trên thiết bị.');
    } catch (error) {
      const message = (error as Error).message;
      setFeedbackError(true);
      setFeedback(message);
      notify({
        id: 'wizard-media-error',
        tone: 'error',
        message: 'Tệp chưa hợp lệ. Kiểm tra lại.',
      });
    } finally {
      setBusyPhotos((current) => {
        const next = new Set(current);
        next.delete(index);
        return next;
      });
    }
  }
  async function addExtras(files: FileList | null) {
    if (!files || busyExtras) return;
    setBusyExtras(true);
    setFeedbackError(false);
    setFeedback('Đang đọc ảnh bổ sung trên thiết bị…');
    const next = [...extras];
    try {
      const selected = Array.from(files);
      for (let offset = 0; offset < selected.length; offset += 2) {
        const room = 20 - next.length;
        if (room <= 0) throw new Error('Tối đa 20 ảnh bổ sung.');
        const batch = selected.slice(offset, offset + Math.min(2, room));
        const results = await Promise.allSettled(batch.map(readPhoto));
        for (const result of results) {
          if (result.status === 'fulfilled') {
            trackUrl(result.value.src);
            next.push(result.value);
          }
        }
        setExtras([...next]);
        const failure = results.find((result) => result.status === 'rejected');
        if (failure?.status === 'rejected') throw failure.reason;
        if (batch.length < 2 && offset + batch.length < selected.length)
          throw new Error('Tối đa 20 ảnh bổ sung.');
      }
      setFeedback('Ảnh bổ sung đã sẵn sàng trong bản xem trước.');
    } catch (error) {
      const message = (error as Error).message;
      setFeedbackError(true);
      setFeedback(message);
      notify({
        id: 'wizard-media-error',
        tone: 'error',
        message: 'Tệp chưa hợp lệ. Kiểm tra lại.',
      });
    } finally {
      setExtras(next);
      setBusyExtras(false);
    }
  }
  function addVideo(file: File | undefined) {
    if (!file) return;
    setFeedbackError(false);
    try {
      const v = createLocalVideo(file);
      trackUrl(v.src);
      setVideo(v);
      setFeedback(
        v.seconds
          ? 'Đã chọn video trên thiết bị.'
          : 'Đã chọn video trên thiết bị. Bấm nút phát để xem; hệ thống sẽ kiểm tra khi gửi tin.',
      );
    } catch (error) {
      const message = (error as Error).message;
      setFeedbackError(true);
      setFeedback(message);
      notify({
        id: 'wizard-media-error',
        tone: 'error',
        message: 'Tệp chưa hợp lệ. Kiểm tra lại.',
      });
    }
  }
  const selectedCount = photos.filter(Boolean).length;
  const mediaHasInput =
    selectedCount > 0 || extras.length > 0 || Boolean(video) || draft.mediaConsent;
  const duration = video?.seconds
    ? `${Math.floor(video.seconds / 60)
        .toString()
        .padStart(2, '0')}:${Math.round(video.seconds % 60)
        .toString()
        .padStart(2, '0')}`
    : '';
  function moveExtra(from: number, to: number) {
    if (busyExtras) return;
    if (from === to || from < 0 || to < 0 || from >= extras.length || to >= extras.length) return;
    const list = [...extras];
    const [item] = list.splice(from, 1);
    list.splice(to, 0, item);
    setExtras(list);
  }
  const extraInput = (label: string) => (
    <label className={styles.addExtras}>
      <Plus size={20} />
      <strong>{label}</strong>
      <span>Tối đa 20 ảnh mỗi tin</span>
      <input
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp"
        disabled={busyExtras || extras.length >= 20}
        aria-label={label}
        className="sr-only"
        onChange={(event) => {
          void addExtras(event.target.files);
          event.target.value = '';
        }}
      />
    </label>
  );
  return (
    <div className={styles.media}>
      {feedback && (
        <p
          role={feedbackError ? 'alert' : 'status'}
          className={feedbackError ? styles.feedback : 'text-sm text-muted'}
        >
          {feedback}
        </p>
      )}
      <section className={styles.section}>
        <div className={styles.sectionHeading}>
          <h2>
            Hình ảnh thực tế của căn nhà <span className="text-error">*</span>
          </h2>
          <span>
            Đã chọn <strong>{selectedCount}/5</strong> ảnh bắt buộc
          </span>
        </div>
        <p className={styles.hint}>
          Mỗi góc chụp cần một ảnh riêng, chụp trực tiếp tại căn nhà. Ảnh bổ sung không thay thế
          được năm góc bắt buộc.
        </p>
        <div className={styles.photoGrid}>
          {PHOTO_LABELS.map((label, index) => {
            const item = photos[index];
            const upload = (
              <label className={styles.smallButton}>
                <Upload size={13} />
                {item ? 'Thay ảnh' : 'Tải ảnh lên'}
                <input
                  aria-label={`Ảnh ${label}`}
                  disabled={busyPhotos.has(index)}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  onChange={(event) => {
                    void photo(event.target.files?.[0], index);
                    event.target.value = '';
                  }}
                />
              </label>
            );
            return (
              <div key={label} className={`${styles.photoSlot} ${!item ? styles.emptySlot : ''}`}>
                {item ? (
                  <>
                    <div className={styles.imageArea}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={item.src} alt={label} />
                      {cover === index && <span className={styles.coverBadge}>Ảnh đại diện</span>}
                      <div className={styles.photoActions}>
                        <button
                          type="button"
                          aria-label={`Xem ảnh ${label}`}
                          onClick={() => setExpanded({ src: item.src, name: label })}
                        >
                          <Maximize2 size={14} />
                        </button>
                        {upload}
                        <button
                          type="button"
                          aria-label={`Xóa ảnh ${label}`}
                          disabled={busyPhotos.has(index)}
                          onClick={() => {
                            const next = photos.map((p, i) => (i === index ? null : p));
                            photoState.current = next;
                            setPhotos(next);
                            if (cover === index) setCover(Math.max(0, next.findIndex(Boolean)));
                          }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                    <div className={styles.photoFooter}>
                      <div>
                        <h3>
                          {index + 1} · {label}
                        </h3>
                        <p>
                          {item.width
                            ? `${item.width} × ${item.height} · ${(item.size / 1024 / 1024).toFixed(1)} MB`
                            : 'Ảnh đã lưu trong tin đăng'}
                        </p>
                      </div>
                      <Check size={15} />
                    </div>
                    <label className={styles.coverChoice}>
                      <input
                        type="radio"
                        name={`${id}-cover`}
                        checked={cover === index}
                        onChange={() => setCover(index)}
                      />
                      Đặt làm ảnh đại diện
                    </label>
                  </>
                ) : (
                  <div className={styles.emptyContent}>
                    <div>
                      <ImagePlus size={22} />
                      <span>
                        <h3>
                          {index + 1} · {label}
                        </h3>
                        <p>
                          {index === 3
                            ? 'Chụp bếp, giặt phơi hoặc tiện ích sinh hoạt thực tế.'
                            : 'Chụp trực tiếp, rõ nét và đủ sáng.'}
                        </p>
                      </span>
                    </div>
                    {index === 3 && (
                      <label className={styles.noKitchen}>
                        <input
                          type="checkbox"
                          checked={draft.kitchen === 'Không có'}
                          onChange={(event) =>
                            update('kitchen', event.target.checked ? 'Không có' : 'Riêng')
                          }
                        />
                        Căn nhà không có bếp
                      </label>
                    )}
                    <div>
                      {upload}
                      <span>Chưa có ảnh</span>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
          {extraInput('Thêm ảnh bổ sung')}
        </div>
        {(errors.photos || (mediaHasInput && selectedCount < 5)) && (
          <FieldError
            message={
              errors.photos ||
              `Vui lòng bổ sung đủ 5 góc chụp bắt buộc. Còn thiếu ${5 - selectedCount} ảnh.`
            }
          />
        )}
        <div className={styles.extrasSection}>
          <div className={styles.extrasHeading}>
            <h3>Hình ảnh bổ sung (không bắt buộc)</h3>
            <span>{extras.length}/20 ảnh</span>
          </div>
          <p className={styles.hint}>
            Ban công, cửa sổ, nội thất, bãi xe hoặc khu vực khác. Kéo để sắp xếp thứ tự hiển thị.
          </p>
          <div className={styles.extrasGrid}>
            {extras.map((item, index) => (
              <div
                key={item.src}
                draggable={!busyExtras}
                onDragStart={() => setDragging(index)}
                onDragEnd={() => setDragging(null)}
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => {
                  event.preventDefault();
                  if (dragging !== null) moveExtra(dragging, index);
                  setDragging(null);
                }}
              >
                <button
                  type="button"
                  className={styles.extraImage}
                  aria-label={`Xem ảnh bổ sung ${index + 1}`}
                  onClick={() => setExpanded({ src: item.src, name: item.name })}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={item.src} alt={`Ảnh bổ sung ${index + 1}`} />
                  <GripVertical size={15} />
                </button>
                <div className={styles.extraCaption}>
                  <span title={item.name}>{item.name}</span>
                  <button
                    type="button"
                    aria-label={`Xóa ảnh bổ sung ${index + 1}`}
                    disabled={busyExtras}
                    onClick={() => setExtras(extras.filter((_, i) => i !== index))}
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
                <div className={styles.reorder}>
                  <button
                    type="button"
                    disabled={index === 0}
                    aria-label={`Đưa ảnh ${index + 1} lên trước`}
                    onClick={() => moveExtra(index, index - 1)}
                  >
                    ←
                  </button>
                  <button
                    type="button"
                    disabled={index === extras.length - 1}
                    aria-label={`Đưa ảnh ${index + 1} ra sau`}
                    onClick={() => moveExtra(index, index + 1)}
                  >
                    →
                  </button>
                </div>
              </div>
            ))}
            {extraInput('Thêm ảnh')}
          </div>
        </div>
      </section>
      <section className={styles.section}>
        <div className={styles.sectionHeading}>
          <h2>
            Video tổng quan căn nhà <span className="text-error">*</span>
          </h2>
          <span>
            {video ? `Đã chọn${duration ? ` · ${duration}` : ''}` : 'Bắt buộc · từ 30 giây'}
          </span>
        </div>
        <p className={styles.hint}>
          Một video quay thực tế, liên tục, dài từ 30 giây trở lên. Video là yêu cầu riêng, không
          thay thế bằng ảnh.
        </p>
        <div className={video ? styles.videoRow : styles.videoEmpty}>
          {video && (
            <div>
              <LocalVideoPreview
                key={video.src}
                active={active}
                src={video.src}
                file={video.file}
                onMetadata={(metadata) => {
                  if (
                    metadata.validationError &&
                    metadata.validationError !== video.validationError
                  ) {
                    notify({
                      id: 'wizard-media-error',
                      tone: 'error',
                      message: 'Video chưa hợp lệ. Kiểm tra lại.',
                    });
                  }
                  if (
                    metadata.seconds !== video.seconds ||
                    metadata.width !== video.width ||
                    metadata.height !== video.height ||
                    metadata.validationError !== video.validationError
                  )
                    setVideo({ ...video, ...metadata });
                }}
              />
            </div>
          )}
          <div className={styles.videoDetails}>
            {video && (
              <>
                <h3>{video.name}</h3>
                <dl>
                  <div>
                    <dt>Định dạng</dt>
                    <dd>{video.name.split('.').pop()?.toUpperCase() || 'Video'}</dd>
                  </div>
                  <div>
                    <dt>Độ phân giải</dt>
                    <dd>{video.width ? `${video.width} × ${video.height}` : 'Đang kiểm tra'}</dd>
                  </div>
                  <div>
                    <dt>Dung lượng</dt>
                    <dd>{(video.size / 1024 / 1024).toFixed(1)} MB / 150 MB</dd>
                  </div>
                  <div>
                    <dt>Thời lượng</dt>
                    <dd>
                      {duration
                        ? `${duration} · ${Math.round(video!.seconds)} giây`
                        : 'Kiểm tra khi gửi tin'}
                    </dd>
                  </div>
                </dl>
              </>
            )}
            <div className={styles.videoActions}>
              <label className={styles.smallButton}>
                <RefreshCw size={14} />
                {video ? 'Thay video' : 'Chọn video'}
                <input
                  type="file"
                  aria-label="Video tổng quan"
                  accept="video/mp4,video/quicktime,.mp4,.mov"
                  className="sr-only"
                  onChange={(event) => {
                    addVideo(event.target.files?.[0]);
                    event.target.value = '';
                  }}
                />
              </label>
              {video && (
                <button
                  type="button"
                  className={`${styles.smallButton} ${styles.deleteButton}`}
                  onClick={() => setVideo(null)}
                >
                  <Trash2 size={14} />
                  Xóa video
                </button>
              )}
            </div>
          </div>
        </div>
        <FieldError message={errors.video} />
        <details className={styles.details} open>
          <summary>
            Hướng dẫn quay video 30 giây
            <ChevronDown size={14} />
          </summary>
          <div className={styles.guide}>
            <dl>
              {[
                ['0–5s', 'Từ cửa ra vào, thể hiện toàn cảnh'],
                ['5–12s', 'Di chuyển chậm qua không gian chính'],
                ['12–20s', 'Bếp, cửa sổ hoặc tiện ích'],
                ['20–26s', 'Nhà vệ sinh'],
                ['26–30s', 'Quay lại không gian chính'],
              ].map(([time, text]) => (
                <div key={time}>
                  <dt>{time}</dt>
                  <dd>{text}</dd>
                </div>
              ))}
            </dl>
            <ul>
              <li>Quay liên tục, không cắt ghép</li>
              <li>Không dùng bộ lọc làm sai hiện trạng</li>
              <li>Không chèn logo, số điện thoại, đường dẫn</li>
              <li>Đủ sáng để quan sát rõ</li>
              <li>Không quay người khác khi chưa được phép</li>
            </ul>
          </div>
          <p className={styles.detailFooter}>
            Bố cục căn nhà khác hướng dẫn thì được đổi thứ tự quay, miễn thể hiện đủ các khu vực
            thực tế.
          </p>
        </details>
      </section>
      <section className={styles.section}>
        <details className={styles.details} open>
          <summary>
            Tiêu chuẩn hình ảnh và video
            <ChevronDown size={14} />
          </summary>
          <div className={styles.guide}>
            <div>
              <h3>Hình ảnh</h3>
              <ul>
                <li>JPG, JPEG, PNG hoặc WebP</li>
                <li>Tối đa 10 MB/ảnh, không yêu cầu kích thước pixel tối thiểu</li>
                <li>Chấp nhận ảnh ngang hoặc dọc</li>
                <li>Rõ nét, đủ sáng, đúng hiện trạng</li>
              </ul>
            </div>
            <div>
              <h3>Không được dùng</h3>
              <ul>
                <li>Ảnh minh họa hoặc ảnh của bất động sản khác</li>
                <li>Số điện thoại, watermark quảng cáo, đường dẫn</li>
                <li>Ảnh do AI tạo hoặc chỉnh sửa làm sai lệch căn nhà</li>
                <li>Video quảng cáo, video không quay tại căn nhà</li>
              </ul>
            </div>
          </div>
          <p className={styles.detailFooter}>
            Chỉnh sáng, cân bằng màu và cắt ảnh hợp lý được phép nếu không làm sai lệch hiện trạng.
            Video MP4/MOV H.264/HEVC, tối thiểu HD 720p (ngang hoặc dọc), dài từ 30 giây, tối đa 150
            MB.
          </p>
        </details>
      </section>
      <div className={styles.consent}>
        <label>
          <input
            type="checkbox"
            checked={draft.mediaConsent}
            onChange={(event) => update('mediaConsent', event.target.checked)}
          />
          <span>
            Tôi xác nhận hình ảnh và video được ghi lại tại căn nhà đang cho thuê, phản ánh trung
            thực hiện trạng và tôi có quyền sử dụng nội dung này.
          </span>
        </label>
        <p>
          DWELL có quyền yêu cầu bổ sung hoặc thay thế hình ảnh, video nếu nội dung không đáp ứng
          tiêu chuẩn đăng tin.
        </p>
        <p>
          Xác nhận này không phải nhãn “Đã xác minh thực tế”. DWELL chỉ gắn nhãn xác minh sau khi
          kiểm duyệt.
        </p>
        <FieldError message={errors.mediaConsent} />
        <p>
          Chọn tệp không tự tải. Bấm “Bắt đầu tải ảnh/video” bên dưới để tải trong lúc điền tiếp.
          Lưu nháp giữ nội dung trên trình duyệt; tải lại trang cần chọn lại ảnh/video.
        </p>
      </div>
      <DialogSurface
        open={active && Boolean(expanded)}
        onClose={() => setExpanded(null)}
        labelledBy={`${id}-expanded`}
      >
        <div className="p-4">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 id={`${id}-expanded`} className="font-medium text-navy">
              {expanded?.name}
            </h2>
            <button type="button" aria-label="Đóng xem ảnh" onClick={() => setExpanded(null)}>
              <X size={20} />
            </button>
          </div>
          {expanded && (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={expanded.src}
                alt={expanded.name}
                className="max-h-[80vh] w-full object-contain"
              />
            </>
          )}
        </div>
      </DialogSurface>
    </div>
  );
}
