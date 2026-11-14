/** Canonical origin is explicit: never derive it from a request or preview hostname. */
export function siteUrl(): string {
  const url = new URL(process.env.SITE_URL || 'https://dwell.vn');
  if (
    url.protocol !== 'https:' ||
    url.username ||
    url.password ||
    url.pathname !== '/' ||
    url.search ||
    url.hash
  )
    throw new Error('SITE_URL must be an HTTPS origin, for example https://dwell.vn');
  return url.origin;
}

export function absoluteUrl(path = '/'): string {
  return new URL(path, `${siteUrl()}/`).href;
}

/** Production builds with demo fixtures must never become search results. */
export function isIndexingEnabled(): boolean {
  return (
    process.env.NODE_ENV === 'production' &&
    (!process.env.VERCEL_ENV || process.env.VERCEL_ENV === 'production') &&
    process.env.RENTALS_DATA_SOURCE !== 'preview' &&
    process.env.SEO_INDEXING_ENABLED !== 'false'
  );
}

export const SITE_NAME = 'Dwell';
export const SITE_DESCRIPTION =
  'Tìm phòng trọ, studio và căn hộ cho thuê. So sánh giá thuê, tiền cọc, tiện ích và từng khoản phí rõ ràng cùng Dwell.';

// Reserve one of the sitemap index's 50,000 entries for static public pages.
export const MAX_SITEMAP_SHARDS = 49_999;
export const SITEMAP_PAGE_SIZE = 50;
