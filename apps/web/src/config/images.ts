/** Keep arbitrary legacy image hosts working; optimize only configured, trusted sources. */
export function canOptimizeRentalImage(src: string): boolean {
  if (src.startsWith('/') && !src.startsWith('//')) return true;
  try {
    const url = new URL(src);
    if (url.protocol !== 'https:') return false;
    if (url.hostname.endsWith('.r2.dev') && !url.port) return true;
    const mediaOrigin = process.env.NEXT_PUBLIC_MEDIA_ORIGIN;
    return Boolean(mediaOrigin && url.origin === new URL(mediaOrigin).origin);
  } catch {
    return false;
  }
}
