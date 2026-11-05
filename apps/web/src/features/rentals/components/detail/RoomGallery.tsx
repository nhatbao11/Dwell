'use client';

import Image from 'next/image';
import { useId, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Images, Info, Maximize2, X } from '@/components/ui/icons';
import type { RentalPhoto, RentalPhotoCategory } from '@dwell/types';

const labels: Record<RentalPhotoCategory, string> = {
  LIVING: 'Phòng ở',
  KITCHEN: 'Bếp',
  BATHROOM: 'Phòng tắm',
  ENTRANCE: 'Lối vào',
};

export function RoomGallery({
  photos,
  title,
  video,
}: {
  photos: RentalPhoto[];
  title: string;
  video?: { url: string } | null;
}) {
  const [showVideo, setShowVideo] = useState(false);
  const [category, setCategory] = useState<RentalPhotoCategory | 'ALL'>('ALL');
  const [photoId, setPhotoId] = useState(photos[0].id);
  const dialog = useRef<HTMLDialogElement>(null);
  const dialogTitle = useId();
  const filtered =
    category === 'ALL' ? photos : photos.filter((photo) => photo.category === category);
  const photo = filtered.find((item) => item.id === photoId) ?? filtered[0];
  const currentIndex = filtered.findIndex((item) => item.id === photo.id);
  const secondary = filtered.filter((item) => item.id !== photo.id).slice(0, 4);
  const categories = [...new Set(photos.map((item) => item.category))];
  function open(id: string) {
    setShowVideo(false);
    setPhotoId(id);
    dialog.current?.showModal();
  }
  function move(direction: number) {
    setPhotoId(filtered[(currentIndex + direction + filtered.length) % filtered.length].id);
  }
  function filter(value: RentalPhotoCategory | 'ALL') {
    setCategory(value);
    setPhotoId(value === 'ALL' ? photos[0].id : photos.find((item) => item.category === value)!.id);
  }
  return (
    <section className="mt-5" aria-label="Hình ảnh phòng">
      <div className={`grid gap-2 sm:gap-3 ${secondary.length ? 'md:grid-cols-[2fr_1fr]' : ''}`}>
        <button
          type="button"
          className="relative aspect-[4/3] overflow-hidden rounded-xl bg-surface text-left md:aspect-auto md:h-[380px] xl:h-[468px]"
          aria-label="Phóng to ảnh chính"
          onClick={() => open(photo.id)}
        >
          <Image
            unoptimized
            src={photo.src}
            alt={photo.alt}
            fill
            priority
            sizes="(max-width: 767px) calc(100vw - 32px), (max-width: 1279px) 64vw, 770px"
            className="object-cover"
          />
          <span className="absolute top-3 right-3 inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-white/95 px-3 text-label font-medium text-navy shadow-sm">
            <Maximize2 size={15} />
            <span className="hidden sm:inline">Xem ảnh lớn</span>
          </span>
          <span className="absolute bottom-3 left-3 rounded-md bg-navy/80 px-2.5 py-1 text-caption text-white">
            Ảnh {currentIndex + 1}/{filtered.length}
          </span>
        </button>
        {secondary.length > 0 && (
          <div className="grid grid-cols-4 gap-2 md:grid-cols-2 md:grid-rows-2 md:gap-3">
            {secondary.map((item, index) => (
              <button
                key={item.id}
                type="button"
                className="relative aspect-square overflow-hidden rounded-lg bg-surface md:aspect-auto md:min-h-0 md:rounded-xl"
                onClick={() => open(item.id)}
                aria-label={`Xem ảnh: ${item.alt}`}
              >
                <Image
                  unoptimized
                  src={item.src}
                  alt={item.alt}
                  fill
                  sizes="(max-width: 767px) 22vw, 190px"
                  className="object-cover"
                />
                {index === 3 && photos.length > 5 && category === 'ALL' && (
                  <span className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-navy/70 px-2 text-caption font-medium text-white">
                    <Images size={22} />
                    <span className="hidden text-center sm:inline">
                      Xem tất cả {photos.length} ảnh
                    </span>
                    <span className="sm:hidden">+{photos.length - 4}</span>
                  </span>
                )}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="mt-4 flex flex-col gap-2 xl:flex-row xl:items-center xl:justify-between">
        <div
          className="flex min-w-0 items-center gap-2 overflow-x-auto"
          role="group"
          aria-label="Lọc theo khu vực ảnh"
        >
          <button
            type="button"
            aria-pressed={category === 'ALL'}
            className={`gallery-filter ${category === 'ALL' ? 'border-navy text-navy' : 'border-border text-muted'}`}
            onClick={() => filter('ALL')}
          >
            Tất cả {photos.length}
          </button>
          {categories.map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={category === value}
              className={`gallery-filter ${category === value ? 'border-navy text-navy' : 'border-border text-muted'}`}
              onClick={() => filter(value)}
            >
              {labels[value]}
            </button>
          ))}
          {video && (
            <button
              type="button"
              className="gallery-filter border-border text-muted"
              onClick={() => {
                setShowVideo(true);
                dialog.current?.showModal();
              }}
            >
              Video
            </button>
          )}
        </div>
        <p className="flex items-start gap-1.5 text-caption text-muted">
          <Info size={14} className="mt-1 shrink-0" />
          Ảnh do chủ nhà cung cấp; nhãn khu vực chưa được xác minh.
        </p>
      </div>
      <dialog
        ref={dialog}
        aria-labelledby={dialogTitle}
        className="gallery-dialog"
        onClose={() => {
          dialog.current?.querySelector('video')?.pause();
          setShowVideo(false);
        }}
        onKeyDown={(event) => {
          if (showVideo) return;
          if (event.key === 'ArrowRight') {
            event.preventDefault();
            move(1);
          }
          if (event.key === 'ArrowLeft') {
            event.preventDefault();
            move(-1);
          }
        }}
      >
        <div className="flex items-center justify-between gap-4 p-4 text-white">
          <h2 id={dialogTitle} className="min-w-0 truncate text-body font-medium">
            {title}
          </h2>
          <button
            type="button"
            autoFocus
            className="icon-button shrink-0 text-white"
            aria-label="Đóng thư viện ảnh"
            onClick={() => dialog.current?.close()}
          >
            <X size={23} />
          </button>
        </div>
        <div className="relative flex h-[55dvh] items-center justify-center sm:h-[65dvh]">
          {showVideo && video ? (
            <video
              src={video.url}
              controls
              preload="none"
              poster={photos[0].src}
              playsInline
              aria-label={`Video ${title}`}
              className="h-full w-full object-contain"
            />
          ) : (
            <Image
              unoptimized
              src={photo.src}
              alt={photo.alt}
              fill
              sizes="(max-width: 767px) 100vw, 1200px"
              className="object-contain"
            />
          )}
          {!showVideo && filtered.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => move(-1)}
                aria-label="Ảnh trước"
                className="gallery-arrow left-2"
              >
                <ChevronLeft size={24} />
              </button>
              <button
                type="button"
                onClick={() => move(1)}
                aria-label="Ảnh tiếp theo"
                className="gallery-arrow right-2"
              >
                <ChevronRight size={24} />
              </button>
            </>
          )}
        </div>
        <div className="flex flex-col justify-between gap-2 p-4 text-label text-white/80 sm:flex-row">
          <p>
            {showVideo ? 'Video do chủ nhà cung cấp' : photo.alt}
            <span className="mt-1 block text-caption text-white/65">
              {!showVideo && `Ảnh: ${photo.credit}`}
            </span>
          </p>
          <p className="shrink-0 tabular-nums">
            {!showVideo && `Ảnh ${currentIndex + 1}/${filtered.length}`}
          </p>
        </div>
      </dialog>
    </section>
  );
}
