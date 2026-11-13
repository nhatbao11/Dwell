import type { MetadataRoute } from 'next';
import { absoluteUrl, isIndexingEnabled } from '@/config/seo';

export default function robots(): MetadataRoute.Robots {
  if (!isIndexingEnabled()) return { rules: { userAgent: '*', disallow: '/' } };
  return {
    // Let crawlers read private pages' noindex metadata. robots.txt is not access control.
    rules: { userAgent: '*', allow: '/', disallow: '/api/' },
    sitemap: absoluteUrl('/sitemap.xml'),
  };
}
