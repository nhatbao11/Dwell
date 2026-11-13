'use client';

import { useEffect, useRef, useState } from 'react';
import { validateVideoMetadata } from '../video-validation';
import { transcodeLocalVideo, type PreviewMetadata } from '../local-video-transcode';

/** Uses the selected file's object URL. Native controls play only after a user gesture. */
export function LocalVideoPreview({
  src,
  file,
  onMetadata,
  active = true,
}: {
  active?: boolean;
  src: string;
  file?: File;
  onMetadata?: (metadata: PreviewMetadata & { validationError?: string }) => void;
}) {
  const playerRef = useRef<HTMLVideoElement>(null);
  const reportRef = useRef(onMetadata);
  useEffect(() => {
    if (!active) playerRef.current?.pause();
  }, [active]);
  useEffect(() => {
    reportRef.current = onMetadata;
  }, [onMetadata]);
  const [convertedSrc, setConvertedSrc] = useState<string>();
  const [converting, setConverting] = useState(false);
  const [percent, setPercent] = useState(0);
  const [failed, setFailed] = useState(false);
  const [needsPreview, setNeedsPreview] = useState(false);
  const [previewRequested, setPreviewRequested] = useState(false);
  const [validationError, setValidationError] = useState<string | undefined>();
  useEffect(() => {
    const player = playerRef.current;
    if (!player) return;
    const controller = new AbortController();
    let attempted = false;
    let previewUrl: string | undefined;
    const report = (metadata: PreviewMetadata) => {
      let message: string | undefined;
      try {
        validateVideoMetadata({
          duration: metadata.seconds,
          videoWidth: metadata.width,
          videoHeight: metadata.height,
        });
      } catch (error) {
        message = error instanceof Error ? error.message : 'Video chưa đạt yêu cầu.';
      }
      setValidationError(message);
      reportRef.current?.({ ...metadata, validationError: message });
    };
    const fallback = () => {
      if (controller.signal.aborted) return;
      // Phone browsers may not support the codec. Avoid starting a large WASM transcode
      // merely because a file was selected; the original can be processed by the server.
      if (!previewRequested && window.matchMedia('(pointer: coarse)').matches && file) {
        setNeedsPreview(true);
        return;
      }
      if (attempted || !file) {
        if (!file || previewUrl) setFailed(true);
        return;
      }
      attempted = true;
      player.pause();
      setConverting(true);
      setFailed(false);
      transcodeLocalVideo(file, controller.signal, setPercent)
        .then(({ blob, metadata }) => {
          if (controller.signal.aborted) return;
          report(metadata); // Validate ORIGINAL dimensions, not the smaller preview.
          previewUrl = URL.createObjectURL(blob);
          setConvertedSrc(previewUrl);
          setConverting(false);
        })
        .catch(() => {
          if (controller.signal.aborted) return;
          setConverting(false);
          setFailed(true);
        });
    };
    const inspect = () => {
      if (attempted || controller.signal.aborted) return;
      if (player.videoWidth && player.videoHeight && Number.isFinite(player.duration)) {
        report({ seconds: player.duration, width: player.videoWidth, height: player.videoHeight });
      } else if (player.readyState >= 1) {
        // Chrome can play only the audio track without raising a media error (e.g. HEVC on Linux).
        fallback();
      }
    };
    player.addEventListener('loadedmetadata', inspect);
    player.addEventListener('loadeddata', inspect);
    player.addEventListener('error', fallback);
    const timeout = setTimeout(() => {
      if (!player.videoWidth || !player.videoHeight) fallback();
    }, 8000);
    // Events may have fired before the effect attached on a cached/local file.
    if (player.error) queueMicrotask(fallback);
    else if (player.readyState >= 1) queueMicrotask(inspect);
    return () => {
      clearTimeout(timeout);
      controller.abort();
      player.removeEventListener('loadedmetadata', inspect);
      player.removeEventListener('loadeddata', inspect);
      player.removeEventListener('error', fallback);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [src, file, previewRequested]);
  return (
    <>
      <video
        ref={playerRef}
        src={convertedSrc || src}
        controls={!converting}
        playsInline
        preload="metadata"
        aria-label="Xem trước video đã chọn"
        aria-busy={converting}
        className="aspect-video w-full rounded-xl bg-surface"
      />
      {converting && (
        <p role="status" className="text-sm text-muted">
          Đang chuẩn bị video để xem trước trên thiết bị…{percent > 0 ? ` ${percent}%` : ''}
        </p>
      )}
      {validationError && (
        <p role="alert" className="text-sm text-error">
          {validationError}
        </p>
      )}
      {needsPreview && !previewRequested && (
        <div className="rounded-lg bg-surface p-3 text-sm text-muted">
          <p>
            Thiết bị chưa phát được định dạng này. Bạn vẫn có thể gửi video gốc để hệ thống xử lý.
          </p>
          <button
            type="button"
            className="text-link mt-2"
            onClick={() => setPreviewRequested(true)}
          >
            Tạo bản xem trước trên thiết bị
          </button>
        </div>
      )}
      {failed && (
        <p role="status" className="rounded-lg bg-warning-soft p-3 text-sm text-navy">
          Chưa tạo được bản xem trước trên thiết bị này. File gốc vẫn được giữ; bạn có thể tiếp tục
          gửi tin để hệ thống xử lý video.
        </p>
      )}
    </>
  );
}
