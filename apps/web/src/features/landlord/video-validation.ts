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
