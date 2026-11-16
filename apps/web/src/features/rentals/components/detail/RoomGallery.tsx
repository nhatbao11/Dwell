'use client';

import Image from 'next/image';
import { canOptimizeRentalImage } from '@/config/images';
import { useEffect, useId, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Images, Info, Maximize2, Play, X } from '@/components/ui/icons';
import type { RentalPhoto, RentalPhotoCategory } from '@dwell/types';

const labels: Record<RentalPhotoCategory, string> = {
  SPACE: 'Mặt bằng',
  LIVING: 'Phòng ở',
  KITCHEN: 'Bếp',
  BATHROOM: 'Phòng tắm',
  ENTRANCE: 'Lối vào',
};

// Keep the previous image visible until its replacement has loaded, then crossfade.
function GalleryPhoto({
  photo,
  contain,
  transparent = false,
}: {
  photo: RentalPhoto;
  contain: boolean;
  transparent?: boolean;
}) {
  const [displayed, setDisplayed] = useState(photo);
  const [readySrc, setReadySrc] = useState('');
  const fit = contain ? 'object-contain object-center' : 'object-cover object-center';
  return (
    <>
      <Image
        unoptimized={!canOptimizeRentalImage(displayed.src)}
        src={displayed.src || '/images/listing-placeholder.svg'}
        alt={displayed.alt}
        fill
        priority
        sizes="(max-width: 767px) 100vw, 1168px"
        className={fit}
        onError={() => {
          setDisplayed((prev) => ({
            ...prev,
            src: '/images/listing-placeholder.svg',
          }));
        }}
      />
      {photo.src !== displayed.src && (
        <Image
          key={photo.src}
          unoptimized={!canOptimizeRentalImage(photo.src)}
          src={photo.src}
          alt={photo.alt}
          fill
          loading="eager"
          sizes="(max-width: 767px) 100vw, 1168px"
          onLoad={() => {
            if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
              setDisplayed(photo);
            } else {
              setReadySrc(photo.src);
            }
          }}
          onTransitionEnd={() => {
            if (readySrc === photo.src) {
              setDisplayed(photo);
              setReadySrc('');
            }
          }}
          className={`${fit} ${transparent ? 'bg-transparent' : 'bg-white'} transition-opacity duration-300 motion-reduce:duration-0 ${readySrc === photo.src ? 'opacity-100' : 'opacity-0'}`}
        />
      )}
    </>
  );
}

export function RoomGallery({
  photos,
  title,
  video,
}: {
  photos: RentalPhoto[];
  title: string;
  video?: { url: string } | null;
}) {
  const [viewerOpen, setViewerOpen] = useState(false);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const inlineTouchStart = useRef<{ x: number; y: number } | null>(null);
  const inlineSwiped = useRef(false);
  const filmstrip = useRef<HTMLDivElement>(null);
  const [showVideo, setShowVideo] = useState(false);
  const [category, setCategory] = useState<RentalPhotoCategory | 'ALL' | 'VIDEO'>('ALL');
  const [photoId, setPhotoId] = useState(photos[0]?.id || '');
  const inlineVideo = useRef<HTMLVideoElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const dialogTitle = useId();
  const filtered =
    category === 'ALL' || category === 'VIDEO'
      ? photos
      : photos.filter((photo) => photo.category === category);
  const photo = filtered.find((item) => item.id === photoId) ?? filtered[0];
  const currentIndex = filtered.findIndex((item) => item.id === photo?.id);
  const isFiltered = category !== 'ALL';
  const secondary = filtered.filter((item) => item.id !== photo?.id).slice(0, 4);
  const categories = (Object.keys(labels) as RentalPhotoCategory[]).filter((value) =>
    photos.some((item) => item.category === value),
  );
  useEffect(() => {
    if (!viewerOpen) return;
    const previousOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.documentElement.style.overflow = previousOverflow;
    };
  }, [viewerOpen]);
  useEffect(() => {
    if (!viewerOpen) return;
    filmstrip.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView({
      block: 'nearest',
      inline: 'center',
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'instant'
        : 'smooth',
    });
  }, [viewerOpen, photoId, showVideo]);
  function open(id: string) {
    setShowVideo(false);
    setPhotoId(id);
    dialog.current?.showModal();
    setViewerOpen(true);
  }
  function move(direction: number) {
    setPhotoId(filtered[(currentIndex + direction + filtered.length) % filtered.length].id);
  }
  function moveMedia(direction: number) {
    const total = filtered.length + (video ? 1 : 0);
    const index = showVideo ? filtered.length : currentIndex;
    const next = (index + direction + total) % total;
    setShowVideo(next === filtered.length);
    if (next < filtered.length) setPhotoId(filtered[next].id);
  }
  function filter(value: RentalPhotoCategory | 'ALL') {
    setCategory(value);
    setPhotoId(value === 'ALL' ? photos[0].id : photos.find((item) => item.category === value)!.id);
  }
  if (!photo)
    return (
      <section
        className="mt-5 rounded-xl border border-dashed border-border bg-surface p-12 text-center text-muted"
        aria-label="Hình ảnh phòng"
      >
        <p>Tin đăng chưa có ảnh để hiển thị.</p>
      </section>
    );
  return (
    <section className="mt-5" aria-label="Hình ảnh phòng">
      <div
        data-testid="room-gallery-stage"
        className={`grid aspect-[4/3] gap-3 sm:aspect-square md:aspect-auto md:grid-rows-1 ${!isFiltered && secondary.length ? 'grid-rows-1 sm:grid-rows-[minmax(0,3fr)_minmax(0,1fr)]' : 'grid-rows-1'} ${photos.length > 3 ? 'md:h-[460px] xl:h-[568px]' : 'md:h-[380px] xl:h-[468px]'} ${!isFiltered && secondary.length ? 'md:grid-cols-[minmax(0,2.04fr)_minmax(0,1fr)]' : ''}`}
      >
        <div
          className={`relative h-full min-h-0 overflow-hidden rounded-xl bg-surface ${isFiltered ? 'md:h-full' : 'md:h-[380px] xl:h-[468px]'}`}
          onKeyDown={(event) => {
            if (category === 'VIDEO') return;
            if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
              event.preventDefault();
              move(event.key === 'ArrowRight' ? 1 : -1);
            }
          }}
        >
          {category === 'VIDEO' && video ? (
            <>
              <video
                ref={inlineVideo}
                src={video.url}
                controls
                playsInline
                preload="metadata"
                poster={photos[0].src}
                aria-label={`Video trong khung: ${title}`}
                className="h-full w-full object-contain object-center"
              />
              <button
                type="button"
                aria-label="Phóng to video"
                onClick={() => {
                  inlineVideo.current?.pause();
                  setShowVideo(true);
                  dialog.current?.showModal();
                  setViewerOpen(true);
                }}
                className="absolute top-3 right-3 inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-white/95 px-3 text-label font-medium text-navy shadow-sm"
              >
                <Maximize2 size={15} /> Xem video lớn
              </button>
            </>
          ) : (
            <button
              type="button"
              className="absolute inset-0 touch-pan-y text-left"
              aria-label="Phóng to ảnh chính"
              onTouchStart={(event) => {
                inlineSwiped.current = false;
                const touch = event.touches[0];
                inlineTouchStart.current = { x: touch.clientX, y: touch.clientY };
              }}
              onTouchCancel={() => {
                inlineTouchStart.current = null;
              }}
              onTouchEnd={(event) => {
                const start = inlineTouchStart.current;
                inlineTouchStart.current = null;
                if (!start || filtered.length <= 1) return;
                const touch = event.changedTouches[0];
                const dx = touch.clientX - start.x;
                const dy = touch.clientY - start.y;
                if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.3) {
                  inlineSwiped.current = true;
                  move(dx < 0 ? 1 : -1);
                }
              }}
              onClick={() => {
                if (inlineSwiped.current) {
                  inlineSwiped.current = false;
                  return;
                }
                open(photo.id);
              }}
            >
              <GalleryPhoto photo={photo} contain={isFiltered} />
              <span className="absolute top-3 right-3 inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-white/95 px-3 text-label font-medium text-navy shadow-sm">
                <Maximize2 size={15} />
                <span className="hidden sm:inline">Xem ảnh lớn</span>
              </span>
              <span className="absolute bottom-3 left-3 rounded-md bg-navy/80 px-2.5 py-1 text-caption text-white">
                Ảnh {currentIndex + 1}/{filtered.length}
              </span>
            </button>
          )}
          {isFiltered && category !== 'VIDEO' && filtered.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => move(-1)}
                aria-label="Ảnh trước trong khu vực"
                className="gallery-arrow left-3"
              >
                <ChevronLeft size={24} />
              </button>
              <button
                type="button"
                onClick={() => move(1)}
                aria-label="Ảnh tiếp theo trong khu vực"
                className="gallery-arrow right-3"
              >
                <ChevronRight size={24} />
              </button>
            </>
          )}
        </div>
        {!isFiltered && secondary.length > 0 && (
          <div
            data-testid="room-secondary-photos"
            className={`hidden grid-cols-4 gap-2 sm:grid md:h-full md:gap-3 ${secondary.length === 1 ? 'md:grid-cols-1 md:grid-rows-1' : secondary.length === 2 ? 'md:grid-cols-1 md:grid-rows-2' : 'md:grid-cols-2 md:grid-rows-2'}`}
          >
            {secondary.map((item, index) => (
              <button
                key={item.id}
                type="button"
                className="relative min-h-0 overflow-hidden rounded-lg bg-surface md:rounded-xl"
                onClick={() => open(item.id)}
                aria-label={`Xem ảnh: ${item.alt}`}
              >
                <Image
                  unoptimized={!canOptimizeRentalImage(item.src)}
                  src={item.src}
                  alt={item.alt}
                  fill
                  sizes="(max-width: 767px) 22vw, 190px"
                  className="object-cover object-center"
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
          <span className="hidden shrink-0 text-caption text-muted sm:block">
            Lọc theo khu vực ảnh
          </span>
          <button
            type="button"
            aria-pressed={category === 'ALL'}
            className={`gallery-filter ${category === 'ALL' ? 'border-navy text-navy' : 'border-border text-muted'}`}
            onClick={() => filter('ALL')}
          >
            {category === 'ALL' && <span className="mr-1.5 size-1.5 rounded-full bg-gold" />}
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
              aria-pressed={category === 'VIDEO'}
              className={`gallery-filter ${category === 'VIDEO' ? 'border-navy text-navy' : 'border-border text-muted'}`}
              onClick={() => setCategory('VIDEO')}
            >
              Video
            </button>
          )}
        </div>
        <p className="hidden items-start gap-1.5 text-caption text-muted sm:flex">
          <Info size={14} className="mt-1 shrink-0" />
          Nhãn khu vực do người đăng gắn, không phải Dwell kiểm tra.
        </p>
      </div>
      <dialog
        ref={dialog}
        aria-labelledby={dialogTitle}
        className="gallery-dialog"
        onClose={() => {
          dialog.current?.querySelector('video')?.pause();
          setShowVideo(false);
          setViewerOpen(false);
        }}
        onClick={(event) => {
          if (event.target !== event.currentTarget) return;
          const bounds = event.currentTarget.getBoundingClientRect();
          if (
            event.clientX < bounds.left ||
            event.clientX > bounds.right ||
            event.clientY < bounds.top ||
            event.clientY > bounds.bottom
          )
            dialog.current?.close();
        }}
        onKeyDown={(event) => {
          if (event.target instanceof HTMLVideoElement) return;
          if (event.key === 'ArrowRight') {
            event.preventDefault();
            moveMedia(1);
          }
          if (event.key === 'ArrowLeft') {
            event.preventDefault();
            moveMedia(-1);
          }
        }}
      >
        <header className="flex shrink-0 items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <h2 id={dialogTitle} className="min-w-0 truncate text-sm font-medium text-navy">
            {title}
          </h2>
          <button
            type="button"
            autoFocus
            className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white/80 text-navy transition hover:bg-white focus-visible:outline-2 focus-visible:outline-navy"
            aria-label="Đóng thư viện ảnh"
            onClick={() => dialog.current?.close()}
          >
            <X size={22} />
          </button>
        </header>
        <div
          className="relative mx-3 flex min-h-0 flex-1 touch-pan-y items-center justify-center overflow-hidden sm:mx-6"
          data-testid="viewer-stage"
          onTouchStart={(event) => {
            if (showVideo || (event.target instanceof Element && event.target.closest('button')))
              return;
            const touch = event.touches[0];
            touchStart.current = { x: touch.clientX, y: touch.clientY };
          }}
          onTouchCancel={() => {
            touchStart.current = null;
          }}
          onTouchEnd={(event) => {
            const start = touchStart.current;
            touchStart.current = null;
            if (!start || showVideo) return;
            const touch = event.changedTouches[0];
            const dx = touch.clientX - start.x;
            const dy = touch.clientY - start.y;
            if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.3) moveMedia(dx < 0 ? 1 : -1);
          }}
        >
          {showVideo && video ? (
            <video
              src={video.url}
              controls
              preload="metadata"
              poster={photos[0].src}
              playsInline
              aria-label={`Video ${title}`}
              className="h-full w-full bg-transparent object-contain"
            />
          ) : (
            <GalleryPhoto photo={photo} contain transparent />
          )}
          {filtered.length + (video ? 1 : 0) > 1 && (
            <>
              <button
                type="button"
                onClick={() => moveMedia(-1)}
                aria-label="Nội dung trước"
                className="viewer-arrow left-2 sm:left-4"
              >
                <ChevronLeft size={24} />
              </button>
              <button
                type="button"
                onClick={() => moveMedia(1)}
                aria-label="Nội dung tiếp theo"
                className="viewer-arrow right-2 sm:right-4"
              >
                <ChevronRight size={24} />
              </button>
            </>
          )}
        </div>
        <p className="shrink-0 px-4 py-2 text-center text-xs tabular-nums text-muted">
          {showVideo ? 'Video' : labels[photo.category]}
          <span className="mx-2" aria-hidden="true">
            ·
          </span>
          <span aria-live="polite" aria-atomic="true">
            {showVideo ? filtered.length + 1 : currentIndex + 1} /{' '}
            {filtered.length + (video ? 1 : 0)}
          </span>
        </p>
        <div className="shrink-0 px-4 pb-4 sm:px-6">
          <div
            ref={filmstrip}
            className="viewer-filmstrip mx-auto flex w-max max-w-full gap-2 overflow-x-auto py-1"
            role="group"
            aria-label="Chọn ảnh hoặc video"
          >
            {filtered.map((item, index) => (
              <button
                key={item.id}
                type="button"
                aria-label={`Chọn ảnh ${index + 1}: ${item.alt}`}
                aria-pressed={!showVideo && item.id === photo.id}
                onClick={() => {
                  setShowVideo(false);
                  setPhotoId(item.id);
                }}
                className={`relative h-16 w-24 shrink-0 overflow-hidden rounded-md border-2 ${!showVideo && item.id === photo.id ? 'border-navy' : 'border-transparent opacity-65 hover:opacity-100'}`}
              >
                <Image
                  unoptimized={!canOptimizeRentalImage(item.src)}
                  src={item.src}
                  alt={item.alt}
                  fill
                  sizes="96px"
                  className="object-cover object-center"
                />
              </button>
            ))}
            {video && (
              <button
                type="button"
                aria-label="Chọn video"
                aria-pressed={showVideo}
                onClick={() => setShowVideo(true)}
                className={`relative h-16 w-24 shrink-0 overflow-hidden rounded-md border-2 ${showVideo ? 'border-navy' : 'border-transparent opacity-65 hover:opacity-100'}`}
              >
                <video
                  src={video.url}
                  poster={photos[0].src}
                  muted
                  playsInline
                  preload="metadata"
                  aria-hidden="true"
                  tabIndex={-1}
                  className="pointer-events-none h-full w-full object-cover"
                />
                <span className="absolute inset-0 flex items-center justify-center">
                  <span className="flex size-8 items-center justify-center rounded-full bg-white/95 text-navy shadow-sm">
                    <Play size={17} fill="currentColor" />
                  </span>
                </span>
                <span className="absolute right-1 bottom-1 rounded bg-white/95 px-1 text-[10px] text-navy">
                  Video
                </span>
              </button>
            )}
          </div>
        </div>
      </dialog>
    </section>
  );
}
