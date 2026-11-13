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
  SITE_URL: 'https://well.vn',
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
  assert.equal(metadata.alternates.canonical, 'https://well.vn/rooms/test');
  assert.equal(metadata.openGraph.url, metadata.alternates.canonical);
  assert.equal(metadata.openGraph.images[0].url, 'https://well.vn/images/room.jpg');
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
    'http://well.vn',
    'https://well.vn/path',
    'https://user:pass@well.vn',
    'https://well.vn?test=1',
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
  assert.match(index, /https:\/\/well.vn\/sitemaps\/2.xml/);
  const xml = sitemapUrls([
    { url: 'https://well.vn/search?a=1&b=2', lastModified: '2026-11-01T10:00:00Z' },
    { url: 'https://well.vn/', lastModified: 'bad date' },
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
  const data = roomStructuredData(room, 'https://well.vn/rooms/one');
  const listing = data['@graph'][0];
  assert.equal(listing.offers.priceSpecification.price, 3500000);
  assert.equal(listing.offers.priceSpecification.unitText, 'tháng');
  assert.equal(listing.mainEntity.floorSize.unitCode, 'MTK');
  assert.equal(data['@graph'][1].itemListElement.at(-1).item, 'https://well.vn/rooms/one');
  assert.equal(listing.mainEntity.address.streetAddress, 'PRIVATE ADDRESS');
  assert.equal(JSON.stringify(data).includes('aggregateRating'), false);
});

test('only local images and explicitly allowed HTTPS hosts use the optimizer', (t) => {
  env(t, { NEXT_PUBLIC_MEDIA_ORIGIN: 'https://media.well.vn' });
  for (const src of [
    '/room.jpg',
    'https://bucket.r2.dev/image.jpg',
    'https://media.well.vn/image.jpg',
  ])
    assert.equal(canOptimizeRentalImage(src), true, src);
  for (const src of [
    '//unknown.com/a.jpg',
    'http://media.well.vn/a.jpg',
    'https://media.well.vn.evil.com/a.jpg',
    'https://r2.dev.evil.com/a.jpg',
    'https://legacy.example/a.jpg',
  ])
    assert.equal(canOptimizeRentalImage(src), false, src);
});
