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
  return file.type === 'video/mp4' ? 'video/mp4' : null;
}

export async function readVideoMetadata(src: string, allowDeferred: boolean) {
  const video = document.createElement('video');
  video.preload = 'metadata';
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    try {
      await new Promise<void>((resolve, reject) => {
        timer = setTimeout(() => reject(new Error('Không đọc được thông tin video.')), 8000);
        video.onloadedmetadata = () => resolve();
        video.onerror = () => reject(new Error('Trình duyệt không đọc được video này.'));
        video.src = src;
      });
    } catch (error) {
      if (allowDeferred) return null;
      throw error;
    }
    if (
      allowDeferred &&
      (!Number.isFinite(video.duration) || !video.videoWidth || !video.videoHeight)
    )
      return null;
    validateVideoMetadata(video);
    return { seconds: video.duration, width: video.videoWidth, height: video.videoHeight };
  } finally {
    clearTimeout(timer);
    video.onloadedmetadata = null;
    video.onerror = null;
    video.removeAttribute('src');
    video.load();
  }
}
