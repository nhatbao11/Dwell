'use client';
import { useId, useState } from 'react';
import { Upload, ImagePlus, Trash2 } from 'lucide-react';
import { FormSection } from './Fields';
import { PHOTO_LABELS, type LocalPhoto, type LocalVideo } from './model';
import type { StepProps } from './PropertySteps';
async function readPhoto(file: File): Promise<LocalPhoto> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type))
    throw new Error('Chọn ảnh JPG, PNG hoặc WebP.');
  if (file.size > 10 * 1024 * 1024) throw new Error('Ảnh không được vượt quá 10 MB.');
  const src = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = src;
    await img.decode();
    if (Math.max(img.width, img.height) < 1280 || Math.min(img.width, img.height) < 720)
      throw new Error('Ảnh cần tối thiểu 1280 × 720 px (chấp nhận ảnh dọc).');
    const digest = await crypto.subtle.digest('SHA-256', await file.arrayBuffer());
    return {
      fingerprint: Array.from(new Uint8Array(digest))
        .map((v) => v.toString(16).padStart(2, '0'))
        .join(''),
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
async function readVideo(file: File): Promise<LocalVideo> {
  if (file.type !== 'video/mp4') throw new Error('Chọn video MP4.');
  if (file.size > 150 * 1024 * 1024) throw new Error('Video không được vượt quá 150 MB.');
  const src = URL.createObjectURL(file);
  const video = document.createElement('video');
  video.preload = 'metadata';
  try {
    await new Promise<void>((resolve, reject) => {
      video.onloadedmetadata = () => resolve();
      video.onerror = () => reject(new Error('Trình duyệt không đọc được video này.'));
      video.src = src;
    });
    if (!Number.isFinite(video.duration) || video.duration < 30 || video.duration > 60)
      throw new Error('Video cần dài từ 30 đến 60 giây.');
    if (video.videoWidth < 1920 || video.videoHeight < 1080)
      throw new Error('Video cần độ phân giải tối thiểu 1920 × 1080 px.');
    return {
      src,
      name: file.name,
      seconds: video.duration,
      size: file.size,
      width: video.videoWidth,
      height: video.videoHeight,
    };
  } catch (error) {
    URL.revokeObjectURL(src);
    throw error;
  } finally {
    video.removeAttribute('src');
    video.load();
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
}: StepProps & {
  photos: (LocalPhoto | null)[];
  setPhotos: (p: (LocalPhoto | null)[]) => void;
  extras: LocalPhoto[];
  setExtras: (p: LocalPhoto[]) => void;
  video: LocalVideo | null;
  setVideo: (v: LocalVideo | null) => void;
  cover: number;
  setCover: (v: number) => void;
  trackUrl: (url: string) => void;
}) {
  const [feedback, setFeedback] = useState('');
  const [busy, setBusy] = useState(false);
  const id = useId();
  async function photo(file: File | undefined, index: number) {
    if (!file) return;
    setBusy(true);
    try {
      const p = await readPhoto(file);
      if (photos.some((old, i) => i !== index && old?.fingerprint === p.fingerprint)) {
        URL.revokeObjectURL(p.src);
        throw new Error('Ảnh này đã dùng cho góc chụp khác. Chọn ảnh riêng cho từng góc.');
      }
      trackUrl(p.src);
      setPhotos(photos.map((old, i) => (i === index ? p : old)));
      setFeedback('Đã chọn ảnh trên thiết bị. Chưa tải lên máy chủ.');
    } catch (error) {
      setFeedback((error as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function addExtras(files: FileList | null) {
    if (!files) return;
    setBusy(true);
    const next = [...extras];
    try {
      for (const file of Array.from(files)) {
        if (next.length >= 20) throw new Error('Tối đa 20 ảnh bổ sung.');
        const p = await readPhoto(file);
        trackUrl(p.src);
        next.push(p);
      }
      setFeedback('Ảnh bổ sung đã sẵn sàng trong bản xem trước.');
    } catch (error) {
      setFeedback((error as Error).message);
    } finally {
      setExtras(next);
      setBusy(false);
    }
  }
  async function addVideo(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    try {
      const v = await readVideo(file);
      trackUrl(v.src);
      setVideo(v);
      setFeedback('Đã chọn video hợp lệ trên thiết bị, chưa tải lên máy chủ.');
    } catch (error) {
      setFeedback((error as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="space-y-8">
      <p className="rounded-lg bg-surface p-3 text-sm text-muted">
        Tệp chỉ dùng trên thiết bị để xem trước. Ảnh và video chưa được tải lên máy chủ; cần chọn
        lại sau khi tải lại trang.
      </p>
      <p
        role="status"
        className={feedback ? 'rounded-lg border border-border p-3 text-sm text-navy' : 'sr-only'}
      >
        {feedback}
      </p>
      <FormSection
        title="Hình ảnh thực tế của căn nhà"
        hint={`${photos.filter(Boolean).length}/5 góc chụp`}
      >
        <p className="text-sm text-muted">
          Mỗi góc cần một ảnh riêng, chụp trực tiếp tại căn nhà. JPG, PNG, WebP; tối thiểu 1280 ×
          720 px, tối đa 10 MB/ảnh.
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          {PHOTO_LABELS.map((label, i) => (
            <div key={label} className="overflow-hidden rounded-xl border border-border bg-white">
              {photos[i] ? (
                <div className="relative aspect-video bg-surface">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={photos[i]!.src} alt={label} className="h-full w-full object-cover" />
                </div>
              ) : (
                <div className="flex aspect-video items-center justify-center bg-surface/50 text-muted">
                  <ImagePlus size={28} />
                </div>
              )}
              <div className="space-y-2 p-3">
                <h3 className="text-sm font-medium text-navy">
                  {i + 1} · {label}
                </h3>
                {photos[i] && (
                  <p className="text-caption text-muted">
                    {photos[i]!.width
                      ? `${photos[i]!.width} × ${photos[i]!.height} · ${(photos[i]!.size / 1024 / 1024).toFixed(1)} MB`
                      : 'Ảnh có sẵn trong tin mẫu'}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-2">
                  <label className="button-outline cursor-pointer text-sm">
                    <Upload size={14} />
                    {photos[i] ? 'Thay ảnh' : 'Chọn ảnh'}
                    <input
                      aria-label={`Ảnh ${label}`}
                      disabled={busy}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="sr-only"
                      onChange={(e) => {
                        void photo(e.target.files?.[0], i);
                        e.target.value = '';
                      }}
                    />
                  </label>
                  {photos[i] && (
                    <>
                      <button
                        type="button"
                        aria-label={`Xóa ảnh ${label}`}
                        className="icon-button text-[#b42318]"
                        onClick={() => {
                          setPhotos(photos.map((p, n) => (n === i ? null : p)));
                          if (cover === i) setCover(0);
                        }}
                      >
                        <Trash2 size={15} />
                      </button>
                      <label className="flex min-h-11 cursor-pointer items-center gap-2 text-caption text-navy">
                        <input
                          type="radio"
                          name={`${id}-cover`}
                          checked={cover === i}
                          onChange={() => setCover(i)}
                          className="accent-navy"
                        />
                        Ảnh bìa
                      </label>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
        {errors.photos && (
          <p role="alert" className="text-sm text-[#b42318]">
            {errors.photos}
          </p>
        )}
      </FormSection>
      <FormSection title="Hình ảnh bổ sung (không bắt buộc)" hint={`${extras.length}/20 ảnh`}>
        <div className="flex flex-wrap gap-3">
          {extras.map((p, i) => (
            <div key={p.src} className="w-28">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={p.src}
                alt={`Ảnh bổ sung ${i + 1}`}
                className="aspect-video w-full rounded-lg object-cover"
              />
              <div className="flex flex-wrap">
                <button
                  type="button"
                  disabled={i === 0}
                  className="min-h-11 px-1 text-sm disabled:opacity-40"
                  aria-label={`Đưa ảnh ${i + 1} lên trước`}
                  onClick={() => {
                    const list = [...extras];
                    [list[i - 1], list[i]] = [list[i], list[i - 1]];
                    setExtras(list);
                  }}
                >
                  ←
                </button>
                <button
                  type="button"
                  className="min-h-11 px-2 text-caption text-[#b42318]"
                  onClick={() => setExtras(extras.filter((_, n) => i !== n))}
                >
                  Xóa
                </button>
              </div>
            </div>
          ))}
        </div>
        <label className="button-outline w-fit cursor-pointer">
          <ImagePlus size={17} />
          Thêm ảnh bổ sung
          <input
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            disabled={busy || extras.length >= 20}
            aria-label="Thêm ảnh bổ sung"
            className="sr-only"
            onChange={(e) => {
              void addExtras(e.target.files);
              e.target.value = '';
            }}
          />
        </label>
      </FormSection>
      <FormSection title="Video tổng quan căn nhà" hint="Bắt buộc · 30–60 giây">
        {video && (
          <>
            <video
              src={video.src}
              controls
              preload="metadata"
              className="aspect-video w-full rounded-xl bg-surface"
            />
            <p className="break-words text-sm text-navy">
              {video.name} · {Math.round(video.seconds)} giây ·{' '}
              {(video.size / 1024 / 1024).toFixed(1)} MB
            </p>
          </>
        )}
        <div className="flex flex-wrap gap-3">
          <label className="button-outline cursor-pointer">
            <Upload size={16} />
            {video ? 'Thay video' : 'Chọn video'}
            <input
              type="file"
              aria-label="Video tổng quan"
              disabled={busy}
              accept="video/mp4"
              className="sr-only"
              onChange={(e) => {
                void addVideo(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
          </label>
          {video && (
            <button
              type="button"
              className="button-outline text-[#b42318]"
              onClick={() => setVideo(null)}
            >
              Xóa video
            </button>
          )}
        </div>
        <p className="text-caption text-muted">
          MP4, tối thiểu 1920 × 1080 px, tối đa 150 MB. Trình duyệt kiểm tra định dạng, kích thước
          và thời lượng; chưa kiểm tra nội dung thực tế.
        </p>
        {errors.video && (
          <p role="alert" className="text-sm text-[#b42318]">
            {errors.video}
          </p>
        )}
        <details className="rounded-xl border border-border p-4">
          <summary className="min-h-11 text-sm font-medium text-navy">
            Hướng dẫn quay video và tiêu chuẩn hình ảnh
          </summary>
          <ul className="list-disc space-y-2 pl-5 pt-3 text-sm text-muted">
            <li>Quay liên tục từ cửa vào, không gian chính, bếp/tiện ích và nhà vệ sinh.</li>
            <li>Rõ nét, đủ sáng; không dùng ảnh căn khác hoặc chỉnh sửa làm sai hiện trạng.</li>
            <li>Không chèn số điện thoại, quảng cáo hoặc quay người khác khi chưa được phép.</li>
            <li>
              Chỉ kiểm duyệt thực tế mới có thể xác nhận nội dung; chọn tệp không có nghĩa đã được
              xác minh.
            </li>
          </ul>
        </details>
      </FormSection>
      <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border p-4 text-sm">
        <input
          type="checkbox"
          className="mt-1 size-4 shrink-0 accent-navy"
          checked={draft.mediaConsent}
          onChange={(e) => update('mediaConsent', e.target.checked)}
        />
        <span>
          Tôi xác nhận ảnh và video ghi lại tại đúng căn nhà, phản ánh trung thực hiện trạng và tôi
          có quyền sử dụng nội dung này.
        </span>
      </label>
      {errors.mediaConsent && (
        <p role="alert" className="text-sm text-[#b42318]">
          {errors.mediaConsent}
        </p>
      )}
    </div>
  );
}
