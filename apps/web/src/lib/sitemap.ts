import { absoluteUrl } from '../config/seo';

const XML_HEADER = '<?xml version="1.0" encoding="UTF-8"?>';
const XML_NAMESPACE = 'http://www.sitemaps.org/schemas/sitemap/0.9';

export function escapeXml(value: string): string {
  return value.replace(
    /[<>&"']/g,
    (character) =>
      ({
        '<': '&lt;',
        '>': '&gt;',
        '&': '&amp;',
        '"': '&quot;',
        "'": '&apos;',
      })[character]!,
  );
}

export function sitemapIndex(pageCount: number): string {
  const paths = [
    '/sitemaps/pages.xml',
    ...Array.from({ length: pageCount }, (_, i) => `/sitemaps/${i + 1}.xml`),
  ];
  return `${XML_HEADER}<sitemapindex xmlns="${XML_NAMESPACE}">${paths.map((path) => `<sitemap><loc>${escapeXml(absoluteUrl(path))}</loc></sitemap>`).join('')}</sitemapindex>`;
}

export function sitemapUrls(entries: { url: string; lastModified?: string }[]): string {
  return `${XML_HEADER}<urlset xmlns="${XML_NAMESPACE}">${entries
    .map(({ url, lastModified }) => {
      const date =
        lastModified && !Number.isNaN(Date.parse(lastModified))
          ? `<lastmod>${new Date(lastModified).toISOString()}</lastmod>`
          : '';
      return `<url><loc>${escapeXml(url)}</loc>${date}</url>`;
    })
    .join('')}</urlset>`;
}

export function xmlResponse(xml: string): Response {
  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
    },
  });
}

export function sitemapUnavailable(): Response {
  return new Response('Sitemap temporarily unavailable', {
    status: 503,
    headers: { 'Cache-Control': 'no-store', 'Retry-After': '60' },
  });
}
