/** Browser preflight mirrors worker policy; the worker still verifies the actual file. */
export function validateVideoMetadata(video: {
  duration: number;
  videoWidth: number;
  videoHeight: number;
}) {
  if (!Number.isFinite(video.duration) || video.duration < 30 || video.duration > 60)
    throw new Error('Video cần dài từ 30 đến 60 giây.');
  if (
    Math.max(video.videoWidth, video.videoHeight) < 1280 ||
    Math.min(video.videoWidth, video.videoHeight) < 720
  )
    throw new Error('Video cần tối thiểu HD: 1280 × 720 hoặc 720 × 1280 px.');
  if (video.videoWidth * video.videoHeight > 3840 * 2160)
    throw new Error('Video tối đa 4K. Hãy xuất video ở HD 720p để tải nhanh hơn.');
}

export function videoMime(file: {
  name: string;
  type: string;
}): 'video/mp4' | 'video/quicktime' | null {
  // Some browsers omit MOV's MIME or report an alias. The worker verifies the actual bytes.
  if (/\.mov$/i.test(file.name) || ['video/quicktime', 'video/x-quicktime'].includes(file.type))
    return 'video/quicktime';
  return /\.mp4$/i.test(file.name) || file.type === 'video/mp4' ? 'video/mp4' : null;
}

/** Selection is synchronous: no metadata probe, detached player, fetch or upload. */
export function createLocalVideo(file: File) {
  if (!videoMime(file)) throw new Error('Chọn video MP4 hoặc MOV.');
  if (file.size > 150 * 1024 * 1024) throw new Error('Video không được vượt quá 150 MB.');
  return {
    file,
    src: URL.createObjectURL(file),
    name: file.name,
    size: file.size,
    seconds: 0,
    width: 0,
    height: 0,
  };
}
