import { connection } from 'next/server';
import { isIndexingEnabled } from '@/config/seo';
import { getRentalSitemapPage, RentalDataError } from '@/features/rentals/data/rentals.server';
import { sitemapIndex, sitemapUnavailable, xmlResponse } from '@/lib/sitemap';

export async function GET() {
  await connection();
  if (!isIndexingEnabled()) return new Response(null, { status: 404 });
  try {
    const result = await getRentalSitemapPage();
    return xmlResponse(sitemapIndex(result.meta.totalPages));
  } catch (error) {
    if (!(error instanceof RentalDataError)) throw error;
    // An API outage must not replace a healthy sitemap with an empty catalogue.
    return sitemapUnavailable();
  }
}
