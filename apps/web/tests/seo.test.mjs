import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { transpileModule, ModuleKind, ScriptTarget } from 'typescript';

async function moduleUrl(file, dependencies = {}) {
  let source = await readFile(new URL(`../src/${file}`, import.meta.url), 'utf8');
  for (const [specifier, url] of Object.entries(dependencies))
    source = source.replaceAll(`from '${specifier}'`, `from ${JSON.stringify(url)}`);
  return (
    'data:text/javascript;base64,' +
    Buffer.from(
      transpileModule(source, {
        compilerOptions: { module: ModuleKind.ESNext, target: ScriptTarget.ES2022 },
      }).outputText,
    ).toString('base64')
  );
}
const configUrl = await moduleUrl('config/seo.ts');
const { isIndexingEnabled, siteUrl } = await import(configUrl);
const { publicPageMetadata, serializeJsonLd } = await import(
  await moduleUrl('lib/seo.ts', { '../config/seo': configUrl })
);
const { sitemapIndex, sitemapUrls, sitemapUnavailable } = await import(
  await moduleUrl('lib/sitemap.ts', { '../config/seo': configUrl })
);
const { canOptimizeRentalImage } = await import(await moduleUrl('config/images.ts'));
const locationUrl = await moduleUrl('lib/location-label.ts');
const routesUrl = await moduleUrl('lib/routes.ts');
const { roomStructuredData } = await import(
  await moduleUrl('features/rentals/utils/room-seo.ts', {
    '@/config/seo': configUrl,
    '@/lib/location-label': locationUrl,
    '@/lib/routes': routesUrl,
  })
);

function env(t, values) {
  const original = { ...process.env };
  for (const [key, value] of Object.entries(values)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  t.after(() => {
    process.env = original;
  });
}
const production = {
  NODE_ENV: 'production',
  VERCEL_ENV: 'production',
  RENTALS_DATA_SOURCE: 'api',
  SEO_INDEXING_ENABLED: 'true',
  SITE_URL: 'https://dwell.vn',
};

test('only real production can opt in, including with an explicit true flag', (t) => {
  env(t, production);
  assert.equal(isIndexingEnabled(), true);
  for (const [key, value] of [
    ['VERCEL_ENV', 'preview'],
    ['VERCEL_ENV', 'development'],
    ['RENTALS_DATA_SOURCE', 'preview'],
    ['NODE_ENV', 'development'],
    ['SEO_INDEXING_ENABLED', 'false'],
  ]) {
    process.env[key] = value;
    assert.equal(isIndexingEnabled(), false, `${key}=${value}`);
    process.env[key] = production[key];
  }
  delete process.env.VERCEL_ENV;
  assert.equal(isIndexingEnabled(), true, 'self-hosted production');
});

test('canonical and share URLs use the trusted origin, including room images', (t) => {
  env(t, production);
  const metadata = publicPageMetadata({
    title: 'Phòng trọ',
    description: 'Chi phí rõ ràng',
    path: '/rooms/test',
    image: '/images/room.jpg',
  });
  assert.equal(metadata.alternates.canonical, 'https://dwell.vn/rooms/test');
  assert.equal(metadata.openGraph.url, metadata.alternates.canonical);
  assert.equal(metadata.openGraph.images[0].url, 'https://dwell.vn/images/room.jpg');
  assert.equal(metadata.twitter.card, 'summary_large_image');
  assert.equal(metadata.robots.index, true);
  assert.equal(
    publicPageMetadata({
      title: 'Lọc phòng',
      description: '',
      path: '/search?maxPrice=3000000',
      index: false,
    }).robots.index,
    false,
  );
  process.env.VERCEL_ENV = 'preview';
  assert.equal(
    publicPageMetadata({ title: 'Phòng', description: '', path: '/' }).robots.index,
    false,
  );
  for (const invalid of [
    'http://dwell.vn',
    'https://dwell.vn/path',
    'https://user:pass@dwell.vn',
    'https://dwell.vn?test=1',
  ]) {
    process.env.SITE_URL = invalid;
    assert.throws(siteUrl);
  }
});

test('JSON-LD cannot close its script and preserves Vietnamese and hostile input on parse', () => {
  const data = { name: '</script><script>alert("x")</script> Phòng trọ & căn hộ' };
  const serialized = serializeJsonLd(data);
  assert.equal(serialized.includes('<'), false);
  assert.deepEqual(JSON.parse(serialized), data);
});

test('sitemap escapes XML and uses real timestamps without inventing dates', (t) => {
  env(t, production);
  const index = sitemapIndex(2);
  assert.equal((index.match(/<sitemap>/g) || []).length, 3);
  assert.match(index, /https:\/\/dwell.vn\/sitemaps\/2.xml/);
  const xml = sitemapUrls([
    { url: 'https://dwell.vn/search?a=1&b=2', lastModified: '2026-11-01T10:00:00Z' },
    { url: 'https://dwell.vn/', lastModified: 'bad date' },
  ]);
  assert.match(xml, /a=1&amp;b=2/);
  assert.equal((xml.match(/<lastmod>/g) || []).length, 1);
  assert.match(xml, /2026-11-01T10:00:00.000Z/);
  const unavailable = sitemapUnavailable();
  assert.equal(unavailable.status, 503);
  assert.equal(unavailable.headers.get('Cache-Control'), 'no-store');
});

test('listing schema uses visible monthly rent and public area with the published street address and without invented reviews', (t) => {
  env(t, production);
  const room = {
    title: 'Studio <hẻm>',
    id: 'one',
    typeLabel: 'Studio',
    description: ['Phòng thoáng'],
    updatedAt: '2026-11-01',
    areaSqm: 25,
    basePriceMonthly: 3500000,
    depositAmount: 7000000,
    property: {
      ward: 'Phường 1',
      district: '',
      province: 'Hồ Chí Minh',
      addressLine: 'PRIVATE ADDRESS',
      propertyType: 'MINI_APARTMENT',
    },
    gallery: [],
    image: { src: '/room.jpg' },
  };
  const data = roomStructuredData(room, 'https://dwell.vn/rooms/one');
  const listing = data['@graph'][0];
  assert.equal(listing.offers.priceSpecification.price, 3500000);
  assert.equal(listing.offers.priceSpecification.unitText, 'tháng');
  assert.equal(listing.mainEntity.floorSize.unitCode, 'MTK');
  assert.equal(data['@graph'][1].itemListElement.at(-1).item, 'https://dwell.vn/rooms/one');
  assert.equal(listing.mainEntity.address.streetAddress, 'PRIVATE ADDRESS');
  assert.equal(JSON.stringify(data).includes('aggregateRating'), false);
});

test('only local images and explicitly allowed HTTPS hosts use the optimizer', (t) => {
  env(t, { NEXT_PUBLIC_MEDIA_ORIGIN: 'https://media.dwell.vn' });
  for (const src of [
    '/room.jpg',
    'https://bucket.r2.dev/image.jpg',
    'https://media.dwell.vn/image.jpg',
  ])
    assert.equal(canOptimizeRentalImage(src), true, src);
  for (const src of [
    '//unknown.com/a.jpg',
    'http://media.dwell.vn/a.jpg',
    'https://media.dwell.vn.evil.com/a.jpg',
    'https://r2.dev.evil.com/a.jpg',
    'https://legacy.example/a.jpg',
  ])
    assert.equal(canOptimizeRentalImage(src), false, src);
});

test('the canonical default is dwell.vn when deployment has no SITE_URL override', (t) => {
  env(t, { SITE_URL: undefined });
  assert.equal(siteUrl(), 'https://dwell.vn');
});

test('province SEO routes are finite, alias-safe and keep pagination canonical', async () => {
  const propertyTypes =
    'data:text/javascript,' +
    encodeURIComponent(
      'export const PropertyType={BOARDING_HOUSE:"BOARDING_HOUSE",MINI_APARTMENT:"MINI_APARTMENT",APARTMENT:"APARTMENT"};',
    );
  const options = await moduleUrl('features/rentals/config/search-options.ts', {
    '@dwell/types': propertyTypes,
  });
  const { rentalProvinceBySlug, rentalProvinceHref, rentalProvincePageHref } = await import(
    await moduleUrl('features/rentals/utils/area-seo.ts', { '../config/search-options': options })
  );
  assert.equal(rentalProvinceHref('TP. Hồ Chí Minh'), null);
  assert.equal(rentalProvinceHref('79'), null);
  assert.equal(rentalProvinceHref('Tỉnh Đắk Lắk'), '/khu-vuc/dak-lak');
  assert.equal(rentalProvinceBySlug('ho-chi-minh'), undefined);
  assert.equal(rentalProvinceBySlug('dak-lak').code, '66');
  assert.equal(rentalProvinceBySlug('arbitrary-keyword-page'), undefined);
  assert.equal(rentalProvinceHref('Unknown place'), null);
  assert.equal(rentalProvincePageHref('/khu-vuc/ho-chi-minh', 1), '/khu-vuc/ho-chi-minh');
  assert.equal(rentalProvincePageHref('/khu-vuc/ho-chi-minh', 2), '/khu-vuc/ho-chi-minh?page=2');
});

test('rental guides provide rich SEO metadata, Article + FAQPage schema and canonical URLs', async (t) => {
  env(t, production);
  const {
    getRentalGuides,
    getRentalGuideBySlug,
    guideArticleStructuredData,
    guideCollectionStructuredData,
  } = await import(
    await moduleUrl('features/guides/data/guides.ts', { '@/config/seo': configUrl })
  );
  const guides = getRentalGuides();
  assert.ok(guides.length >= 6);
  const collection = guideCollectionStructuredData(guides);
  assert.equal(collection['@graph'][0]['@type'], 'CollectionPage');
  assert.equal(collection['@graph'][0].mainEntity.numberOfItems, guides.length);

  for (const guide of guides) {
    assert.equal(getRentalGuideBySlug(guide.slug)?.slug, guide.slug);
    assert.ok(guide.heroImage.src.startsWith('/images/'));
    assert.ok(guide.sections.length >= 3);
    assert.ok(guide.faqs.length >= 2);
    const metadata = publicPageMetadata({
      title: guide.seoTitle,
      description: guide.description,
      path: `/cam-nang/${guide.slug}`,
      image: guide.heroImage.src,
      type: 'article',
    });
    assert.equal(metadata.alternates.canonical, `https://dwell.vn/cam-nang/${guide.slug}`);
    assert.equal(metadata.openGraph.type, 'article');
    const schema = guideArticleStructuredData(guide);
    const articleNode = schema['@graph'].find((node) => node['@type'] === 'Article');
    const faqNode = schema['@graph'].find((node) => node['@type'] === 'FAQPage');
    assert.equal(articleNode.mainEntityOfPage, `https://dwell.vn/cam-nang/${guide.slug}`);
    assert.ok(articleNode.image.includes(`https://dwell.vn${guide.heroImage.src}`));
    assert.equal(faqNode.mainEntity.length, guide.faqs.length);
  }
});
