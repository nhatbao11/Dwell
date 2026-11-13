import { connection } from 'next/server';
import { absoluteUrl, isIndexingEnabled, MAX_SITEMAP_SHARDS } from '@/config/seo';
import { getRentalSitemapPage, RentalDataError } from '@/features/rentals/data/rentals.server';
import { sitemapUrls, sitemapUnavailable, xmlResponse } from '@/lib/sitemap';

export async function GET(_request: Request, { params }: { params: Promise<{ page: string }> }) {
  await connection();
  if (!isIndexingEnabled()) return new Response(null, { status: 404 });
  const { page } = await params;
  if (page === 'pages.xml') {
    return xmlResponse(sitemapUrls([{ url: absoluteUrl('/') }, { url: absoluteUrl('/search') }]));
  }
  if (!/^[1-9]\d{0,4}\.xml$/.test(page) || Number.parseInt(page) > MAX_SITEMAP_SHARDS)
    return new Response(null, { status: 404 });
  try {
    const number = Number.parseInt(page);
    const result = await getRentalSitemapPage(number);
    if (number > result.meta.totalPages || !result.data.length)
      return new Response(null, { status: 404 });
    return xmlResponse(
      sitemapUrls(
        result.data.map((room) => ({
          url: absoluteUrl(`/rooms/${encodeURIComponent(room.id)}`),
          lastModified: room.updatedAt,
        })),
      ),
    );
  } catch (error) {
    if (!(error instanceof RentalDataError)) throw error;
    return sitemapUnavailable();
  }
}
