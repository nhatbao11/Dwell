// Run after a real-data Production build with SEO_INDEXING_ENABLED=true.
// The local API fixture never publishes content or contacts a deployed backend.
import assert from 'node:assert/strict';
import { createServer, request as httpRequest } from 'node:http';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright';

const rooms = Array.from({ length: 52 }, (_, i) => ({
  id: `10000000-0000-4000-8000-${String(i + 1).padStart(12, '0')}`,
  title: `Studio cho thuê ${i + 1}`,
  typeLabel: 'Studio',
  areaSqm: 25,
  basePriceMonthly: 3500000,
  depositAmount: 7000000,
  maxTenants: 2,
  amenities: [],
  fees: [],
  costNote: 'Chưa gồm phí',
  availableFrom: null,
  minimumLeaseMonths: 6,
  updatedAt: '2026-11-01T00:00:00Z',
  location: { latitude: 10.8, longitude: 106.7 },
  property: {
    propertyType: 'MINI_APARTMENT',
    province: 'TP. Hồ Chí Minh',
    district: 'Quận 1',
    ward: 'Phường Bến Thành',
    addressLine: '123 Nguyễn Trãi',
  },
  image: { src: '/images/studio-loft.jpg', alt: 'Studio sáng thoáng', credit: '' },
}));
let unavailable = false;
let emptyCatalog = false;
let relatedUnavailable = false;
const calls = [];
const api = createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  calls.push(url);
  res.setHeader('Content-Type', 'application/json');
  if (unavailable || (relatedUnavailable && url.searchParams.has('district'))) {
    res.writeHead(503).end('{}');
    return;
  }
  let data, meta;
  if (url.pathname.endsWith('/areas')) data = [{ ...rooms[0].property, listingCount: 52 }];
  else if (url.pathname.endsWith('/facets')) data = { Studio: 52 };
  else if (url.pathname === '/api/v1/rentals') {
    const page = Number(url.searchParams.get('page') || 1),
      limit = Number(url.searchParams.get('limit') || 9);
    const province = url.searchParams.get('province');
    const matches = emptyCatalog || (province && !province.includes('Hồ Chí Minh')) ? [] : rooms;
    data = matches.slice((page - 1) * limit, page * limit);
    meta = { total: matches.length, totalPages: Math.ceil(matches.length / limit) };
  } else {
    const room = rooms.find((item) => url.pathname.endsWith(`/${item.id}`));
    if (!room) {
      res.writeHead(404).end('{}');
      return;
    }
    data = {
      ...room,
      gallery: [{ ...room.image, id: 'photo', category: 'LIVING' }],
      description: ['Studio thoáng, giá thuê minh bạch.'],
      bedroomDescription: null,
      furnishingDescription: null,
      paymentTerms: null,
      foreignTenantsAllowed: null,
      houseRules: [],
      depositReturnPolicy: null,
      additionalAmenities: [],
      unavailableAmenities: [],
      areaImage: null,
      advertiser: null,
    };
  }
  res.end(JSON.stringify({ success: true, data, meta }));
});
api.listen(0, '127.0.0.1');
await once(api, 'listening');
const reserve = createServer();
reserve.listen(0, '127.0.0.1');
await once(reserve, 'listening');
const port = reserve.address().port;
await new Promise((resolve) => reserve.close(resolve));
const web = `http://127.0.0.1:${port}`;
let logs = '';
const server = spawn(
  process.execPath,
  [
    '../../node_modules/next/dist/bin/next',
    'start',
    '--hostname',
    '127.0.0.1',
    '--port',
    String(port),
  ],
  {
    cwd: new URL('..', import.meta.url),
    env: {
      ...process.env,
      NODE_ENV: 'production',
      VERCEL_ENV: 'production',
      SEO_INDEXING_ENABLED: 'true',
      RENTALS_DATA_SOURCE: 'api',
      SITE_URL: 'https://dwell.vn',
      API_BASE_URL: `http://127.0.0.1:${api.address().port}/api/v1`,
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  },
);
server.stdout.on('data', (chunk) => {
  logs += chunk;
});
server.stderr.on('data', (chunk) => {
  logs += chunk;
});
let browser;
try {
  for (let i = 0; i < 150; i++) {
    if (server.exitCode !== null) throw new Error(logs);
    try {
      if ((await fetch(`${web}/robots.txt`)).ok) break;
    } catch {
      /* starting */
    }
    await delay(100);
  }
  const robots = await (await fetch(`${web}/robots.txt`)).text();
  assert.match(robots, /Sitemap: https:\/\/dwell.vn\/sitemap.xml/);
  assert.equal(robots.includes('Disallow: /\n'), false);
  const redirect = await new Promise((resolve, reject) => {
    const request = httpRequest(
      `${web}/search?page=2`,
      { headers: { host: 'www.dwell.vn' } },
      (response) => {
        response.resume();
        resolve({ status: response.statusCode, location: response.headers.location });
      },
    );
    request.on('error', reject);
    request.end();
  });
  assert.equal(redirect.status, 308);
  assert.equal(redirect.location, 'https://dwell.vn/search?page=2');
  const staticSitemap = await (await fetch(`${web}/sitemaps/pages.xml`)).text();
  assert.match(staticSitemap, /https:\/\/dwell.vn\/khu-vuc\/ho-chi-minh/);
  assert.equal(staticSitemap.includes('/account'), false);
  const index = await fetch(`${web}/sitemap.xml`);
  assert.equal(index.status, 200);
  assert.match(await index.text(), /https:\/\/dwell.vn\/sitemaps\/2.xml/);
  const first = await (await fetch(`${web}/sitemaps/1.xml`)).text();
  const second = await (await fetch(`${web}/sitemaps/2.xml`)).text();
  assert.equal((first.match(/<url>/g) || []).length, 50);
  assert.equal((second.match(/<url>/g) || []).length, 2);
  assert.match(second, /2026-11-01T00:00:00.000Z/);
  for (const invalid of ['0.xml', '03.xml', '50000.xml', '3.xml', 'not-a-page'])
    assert.equal((await fetch(`${web}/sitemaps/${invalid}`)).status, 404);
  unavailable = true;
  const failure = await fetch(`${web}/sitemap.xml`);
  assert.equal(failure.status, 503);
  assert.equal(failure.headers.get('cache-control'), 'no-store');
  unavailable = false;
  const image = await fetch(`${web}/share-image`);
  assert.equal(image.status, 200);
  assert.match(image.headers.get('content-type'), /image\/png/);
  assert.ok((await image.arrayBuffer()).byteLength > 1000);
  const html = await (
    await fetch(`${web}/rooms/${rooms[0].id}`, { headers: { 'User-Agent': 'Googlebot' } })
  ).text();
  assert.match(html, /<h1[^>]*>Studio cho thuê 1<\/h1>/);
  assert.match(html, /type="application\/ld\+json"/);

  browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage();
  await page.route('https://www.google.com/maps?**', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: '<html><body>Google Maps iframe fixture</body></html>',
    }),
  );
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(`${web}/`, { waitUntil: 'networkidle' });
  assert.equal(await page.locator('meta[name="robots"]').getAttribute('content'), 'index, follow');
  assert.equal(
    new URL(await page.locator('link[rel="canonical"]').getAttribute('href')).href,
    'https://dwell.vn/',
  );
  assert.match(await page.title(), /Tìm phòng trọ/);
  assert.match(await page.locator('article').first().innerText(), /123 Nguyễn Trãi/);
  const homeGraph = JSON.parse(
    await page.locator('script[type="application/ld+json"]').textContent(),
  );
  assert.equal(
    homeGraph['@graph'].find((node) => node['@type'] === 'WebSite').url,
    'https://dwell.vn/',
  );
  await page
    .getByRole('navigation', { name: 'Tìm phòng theo tỉnh thành' })
    .getByRole('link')
    .first()
    .waitFor();
  assert.equal(
    await page
      .getByRole('link', { name: 'hotrokhachhang.dwell@gmail.com', exact: true })
      .getAttribute('href'),
    'mailto:hotrokhachhang.dwell@gmail.com',
  );
  assert.equal(
    await page.getByRole('link', { name: '0868 379 377', exact: true }).getAttribute('href'),
    'tel:0868379377',
  );
  await page.goto(`${web}/rooms/${rooms[0].id}`, { waitUntil: 'networkidle' });
  assert.equal(
    await page.locator('link[rel="canonical"]').getAttribute('href'),
    `https://dwell.vn/rooms/${rooms[0].id}`,
  );
  assert.equal(await page.locator('meta[name="robots"]').getAttribute('content'), 'index, follow');
  const graph = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent());
  assert.equal(graph['@graph'][0]['@type'], 'RealEstateListing');
  assert.equal(graph['@graph'][0].offers.priceSpecification.price, 3500000);
  assert.equal(graph['@graph'][0].mainEntity.address.streetAddress, '123 Nguyễn Trãi');
  const mapFrame = page.locator('iframe[title^="Google Maps:"]');
  assert.equal(new URL(await mapFrame.getAttribute('src')).searchParams.get('q'), '10.8,106.7');
  const mapLink = page.getByRole('link', { name: 'Mở Google Maps', exact: false });
  assert.equal(new URL(await mapLink.getAttribute('href')).searchParams.get('query'), '10.8,106.7');
  assert.equal(await mapLink.getAttribute('target'), '_blank');
  assert.equal(
    new URL(
      await page.getByRole('link', { name: 'Chỉ đường', exact: true }).getAttribute('href'),
    ).searchParams.get('destination'),
    '10.8,106.7',
  );
  assert.match(
    await page.getByRole('heading', { name: /123 Nguyễn Trãi/ }).textContent(),
    /123 Nguyễn Trãi, Phường Bến Thành, Quận 1, TP HCM/,
  );
  const imgSrc = await page
    .getByRole('button', { name: 'Phóng to ảnh chính' })
    .locator('img')
    .getAttribute('src');
  assert.match(imgSrc, /\/_next\/image\?/);
  assert.ok(
    await page
      .getByRole('button', { name: 'Phóng to ảnh chính' })
      .locator('img')
      .evaluate((img) => img.naturalWidth > 0),
  );
  relatedUnavailable = true;
  await page.goto(`${web}/rooms/${rooms[0].id}`, { waitUntil: 'networkidle' });
  await page.getByRole('heading', { level: 1, name: rooms[0].title, exact: true }).waitFor();
  relatedUnavailable = false;
  await page.goto(`${web}/khu-vuc/ho-chi-minh`, { waitUntil: 'networkidle' });
  assert.equal(
    await page.locator('link[rel="canonical"]').getAttribute('href'),
    'https://dwell.vn/khu-vuc/ho-chi-minh',
  );
  assert.equal(await page.locator('meta[name="robots"]').getAttribute('content'), 'index, follow');
  await page
    .getByRole('heading', { level: 1, name: /cho thuê tại Thành phố Hồ Chí Minh/ })
    .waitFor();
  const provinceGraph = JSON.parse(
    await page.locator('script[type="application/ld+json"]').textContent(),
  );
  assert.equal(provinceGraph['@graph'][0]['@type'], 'CollectionPage');
  assert.equal(provinceGraph['@graph'][0].mainEntity.itemListElement.length, 9);
  for (const width of [375, 768, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      true,
      `province page fits ${width}px`,
    );
    await page.screenshot({ path: `/tmp/dwell-seo-province-${width}.png`, fullPage: true });
  }
  await page
    .getByRole('navigation', { name: 'Phân trang khu vực' })
    .getByRole('link', { name: 'Trang sau' })
    .click();
  await page.waitForURL('**/khu-vuc/ho-chi-minh?page=2');
  await page
    .locator('link[rel="canonical"][href="https://dwell.vn/khu-vuc/ho-chi-minh?page=2"]')
    .waitFor({ state: 'attached' });
  for (const path of [
    '/khu-vuc/not-a-place',
    '/khu-vuc/ha-noi',
    '/khu-vuc/ho-chi-minh?page=99999',
  ]) {
    const response = await fetch(`${web}${path}`, {
      headers: { 'User-Agent': 'Google-InspectionTool' },
    });
    assert.equal(response.status, 404, path);
    assert.match(await response.text(), /noindex/);
    const streaming = await fetch(`${web}${path}`, { headers: { 'User-Agent': 'Googlebot' } });
    assert.match(
      await streaming.text(),
      /noindex/,
      `${path} stays excluded for streaming crawlers`,
    );
  }
  await page.goto(`${web}/search?page=2`, { waitUntil: 'networkidle' });
  assert.equal(
    await page.locator('link[rel="canonical"]').getAttribute('href'),
    'https://dwell.vn/search?page=2',
  );
  await page
    .getByRole('navigation', { name: 'Phân trang kết quả' })
    .getByRole('link', { name: 'Trang sau' })
    .waitFor();
  await page.getByText('10–18', { exact: true }).waitFor();
  await page.getByRole('button', { name: /Xem thêm tin khác/ }).click();
  await page.getByText('10–27', { exact: true }).waitFor();
  assert.ok(
    calls.some(
      (url) => url.searchParams.get('page') === '3' && url.searchParams.get('limit') === '9',
    ),
  );
  await page.goto(`${web}/search?maxPrice=5000000`, { waitUntil: 'networkidle' });
  assert.match(
    await page.locator('meta[name="robots"]').getAttribute('content'),
    /noindex, follow/,
  );
  for (const privatePath of ['/login', '/saved', '/account', '/search?page=99999', '/not-a-page']) {
    await page.goto(`${web}${privatePath}`, { waitUntil: 'networkidle' });
    const robots = await page.locator('meta[name="robots"]').allTextContents();
    assert.ok(robots.length > 0);
    assert.ok(
      (
        await page
          .locator('meta[name="robots"]')
          .evaluateAll((elements) => elements.map((el) => el.content))
      ).some((value) => value.includes('noindex')),
      privatePath,
    );
  }
  emptyCatalog = true;
  await page.goto(`${web}/search`, { waitUntil: 'networkidle' });
  assert.match(await page.locator('meta[name="robots"]').getAttribute('content'), /noindex/);
  emptyCatalog = false;
  for (const path of [
    '/login',
    '/register',
    '/account',
    '/landlord',
    '/admin/users',
    '/collaborator',
    '/api/rentals',
  ]) {
    const response = await fetch(`${web}${path}`, { redirect: 'manual' });
    assert.match(response.headers.get('x-robots-tag') || '', /noindex/, path);
  }
  assert.deepEqual(errors, []);
  console.log(
    'SEO smoke passed: production HTML, metadata, JSON-LD, sitemap shards/outages, share PNG, optimized image, pagination, filtered/private noindex.',
  );
} catch (error) {
  console.error(logs.slice(-6000));
  throw error;
} finally {
  await browser?.close();
  server.kill('SIGTERM');
  await new Promise((resolve) => api.close(resolve));
}
