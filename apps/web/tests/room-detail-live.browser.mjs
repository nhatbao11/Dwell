import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const api = process.env.API_TEST_URL || 'http://127.0.0.1:4000/api/v1';
const web = process.env.WEB_TEST_URL || 'http://localhost:3001';
const list = await (await fetch(`${api}/rentals?limit=4`)).json();
assert.ok(
  list.data?.length,
  'This smoke check requires an existing public listing; it never publishes or creates one.',
);
const room = (await (await fetch(`${api}/rentals/${list.data[0].id}`)).json()).data;
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--no-sandbox'],
});
try {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    permissions: ['clipboard-read', 'clipboard-write'],
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route('**/api/auth/session', (route) =>
    route.fulfill({
      json: {
        success: true,
        data: {
          id: 'b0000000-0000-4000-8000-000000000002',
          fullName: 'Detail Test',
          email: 'detail@example.test',
          phone: '0912345678',
          roles: ['TENANT'],
        },
      },
    }),
  );
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
  });
  await page.goto(`${web}/rooms/${room.id}`, { waitUntil: 'networkidle' });
  await page.getByRole('heading', { name: room.title, exact: true }).waitFor();
  assert.equal((await page.locator('body').innerText()).includes('Tin đăng mẫu'), false);
  const main = page.getByRole('button', { name: 'Phóng to ảnh chính' });
  const renderedImage = await main.locator('img').getAttribute('src');
  assert.equal(
    new URL(renderedImage, web).searchParams.get('url') || renderedImage,
    room.gallery[0].src,
  );
  const facts = page.getByTestId('room-detail-facts');
  const thumbnails = page.getByTestId('room-secondary-photos');
  if (room.gallery.length >= 5) {
    const a = await facts.boundingBox(),
      b = await thumbnails.boundingBox(),
      c = await main.boundingBox();
    const filterBox = await page.getByRole('group', { name: 'Lọc theo khu vực ảnh' }).boundingBox();
    const priceBox = await page
      .getByRole('complementary', { name: 'Giá thuê và người đăng' })
      .boundingBox();
    assert.ok(filterBox.y >= b.y + b.height, 'filters sit below the entire gallery');
    assert.ok(Math.abs(a.y - priceBox.y) < 2, 'facts align with the top of the price card');
    assert.ok(b.height > c.height, 'right photos are taller than the main image');
  }
  await main.click();
  const viewer = page.getByRole('dialog');
  assert.equal(await viewer.getByRole('group', { name: 'Chọn ảnh hoặc video' }).count(), 1);
  const viewerBox = await viewer.boundingBox();
  assert.ok(viewerBox.height <= 1000 && viewerBox.width <= 1440);
  if (room.video) {
    await viewer.getByRole('button', { name: 'Chọn video', exact: true }).click();
    assert.equal(await viewer.locator('video[controls]').getAttribute('src'), room.video.url);
    await viewer.getByRole('button', { name: 'Nội dung tiếp theo', exact: true }).click();
    assert.equal(
      await viewer.locator('video[controls]').count(),
      0,
      'next from video loops to first photo',
    );
    await viewer.getByRole('button', { name: 'Nội dung trước', exact: true }).click();
    assert.equal(
      await viewer.locator('video[controls]').count(),
      1,
      'previous from first photo selects video',
    );
    await viewer.getByRole('button', { name: /^Chọn ảnh 1:/ }).click();
    assert.equal(
      await viewer.locator('video[controls]').count(),
      0,
      'video stops when switching back to images',
    );
  }
  assert.equal(await page.evaluate(() => document.documentElement.style.overflow), 'hidden');
  await page.getByRole('button', { name: 'Nội dung tiếp theo', exact: true }).click();
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => document.documentElement.style.overflow !== 'hidden');
  const filters = page.getByRole('group', { name: 'Lọc theo khu vực ảnh' });
  await filters.getByRole('button', { name: 'Bếp', exact: true }).click();
  assert.equal(
    await filters.getByRole('button', { name: 'Bếp', exact: true }).getAttribute('aria-pressed'),
    'true',
  );
  const stage = page.getByTestId('room-gallery-stage');
  const filteredBox = await main.boundingBox();
  const stageBox = await stage.boundingBox();
  assert.ok(Math.abs(filteredBox.width - stageBox.width) < 2, 'filtered photo spans the gallery');
  assert.ok(
    Math.abs(filteredBox.height - stageBox.height) < 2,
    'filtered photo fills the gallery height',
  );
  assert.equal(await thumbnails.count(), 0, 'filtered view uses one large frame');
  const categoryLabels = {
    LIVING: 'Phòng ở',
    KITCHEN: 'Bếp',
    BATHROOM: 'Phòng tắm',
    ENTRANCE: 'Lối vào',
  };
  for (const [category, label] of Object.entries(categoryLabels)) {
    const group = room.gallery.filter((photo) => photo.category === category);
    if (!group.length) continue;
    await filters.getByRole('button', { name: label, exact: true }).click();
    await page.waitForFunction((src) => {
      const images = document
        .querySelector('[aria-label="Phóng to ảnh chính"]')
        .querySelectorAll('img');
      if (images.length !== 1) return false;
      const rendered = images[0].getAttribute('src');
      return (new URL(rendered, location.origin).searchParams.get('url') || rendered) === src;
    }, group[0].src);
    assert.equal(
      await main.locator('img').evaluate((img) => getComputedStyle(img).objectFit),
      'contain',
    );
    assert.equal(
      await main.locator('img').evaluate((img) => getComputedStyle(img).objectPosition),
      '50% 50%',
    );
    const next = page.getByRole('button', { name: 'Ảnh tiếp theo trong khu vực', exact: true });
    assert.equal(await next.count(), group.length > 1 ? 1 : 0);
    if (group.length > 1) {
      await next.click();
      await page.waitForFunction((src) => {
        const images = document
          .querySelector('[aria-label="Phóng to ảnh chính"]')
          .querySelectorAll('img');
        if (images.length !== 1) return false;
        const rendered = images[0].getAttribute('src');
        return (new URL(rendered, location.origin).searchParams.get('url') || rendered) === src;
      }, group[1].src);
      assert.ok((await main.innerText()).includes(`Ảnh 2/${group.length}`));
    }
    assert.ok(
      Math.abs((await stage.boundingBox()).height - stageBox.height) < 2,
      'no layout jump between categories',
    );
  }
  await filters.getByRole('button', { name: `Tất cả ${room.gallery.length}`, exact: true }).click();
  if (room.video) {
    await filters.getByRole('button', { name: 'Video', exact: true }).click();
    assert.equal(await viewer.isVisible(), false, 'Video filter stays inline');
    const inlineVideo = stage.locator('video[controls]');
    assert.equal(await inlineVideo.getAttribute('src'), room.video.url);
    const videoBox = await inlineVideo.boundingBox();
    const containerBox = await stage.boundingBox();
    assert.ok(Math.abs(videoBox.width - containerBox.width) < 2);
    assert.ok(Math.abs(videoBox.height - containerBox.height) < 2);
    await page.getByRole('button', { name: 'Phóng to video', exact: true }).click();
    assert.equal(await viewer.locator('video[controls]').getAttribute('src'), room.video.url);
    assert.equal(await inlineVideo.evaluate((video) => video.paused), true);
    await page.keyboard.press('Escape');
    await filters
      .getByRole('button', { name: `Tất cả ${room.gallery.length}`, exact: true })
      .click();
  }
  const saveName = `Lưu tin: ${room.title}`;
  await page.getByRole('button', { name: saveName, exact: true }).first().click();
  await page
    .getByRole('button', { name: `Bỏ lưu: ${room.title}`, exact: true })
    .first()
    .waitFor();
  await page.reload({ waitUntil: 'networkidle' });
  await page
    .getByRole('button', { name: `Bỏ lưu: ${room.title}`, exact: true })
    .first()
    .waitFor();
  await page.getByRole('button', { name: 'Chia sẻ', exact: true }).first().click();
  await page.getByText('Đã sao chép liên kết tin đăng.', { exact: true }).first().waitFor();
  await page.getByRole('button', { name: 'Liên hệ chủ nhà', exact: true }).first().click();
  await page
    .getByRole('dialog')
    .getByText(/chưa hỗ trợ nhắn tin trực tiếp/)
    .waitFor();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Báo cáo tin đăng', exact: true }).first().click();
  await page
    .getByRole('dialog')
    .getByText(/chưa tiếp nhận báo cáo/)
    .waitFor();
  await page.keyboard.press('Escape');
  const summary = page.getByTestId('known-cost-summary');
  assert.ok((await summary.innerText()).includes('Đã cộng tiền thuê'));
  assert.ok((await summary.innerText()).includes('Tiền cọc không nằm trong con số này.'));
  const ruleRow = page.getByTestId('room-house-rules');
  assert.equal(await ruleRow.locator('dt').innerText(), 'Yêu cầu khác của chủ nhà');
  assert.equal(
    await ruleRow.locator('dd').innerText(),
    room.houseRules.length ? room.houseRules.join('; ') : 'Chưa cung cấp',
  );
  for (const width of [1440, 1024, 768, 375]) {
    await page.setViewportSize({ width, height: 900 });
    assert.ok(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      `no overflow at ${width}px`,
    );
    const beforeFilter = await stage.boundingBox();
    await filters.getByRole('button', { name: 'Bếp', exact: true }).click();
    const afterFilter = await stage.boundingBox();
    const largePhoto = await main.boundingBox();
    assert.ok(
      Math.abs(beforeFilter.height - afterFilter.height) < 2,
      `stable gallery height at ${width}px`,
    );
    assert.ok(
      Math.abs(afterFilter.width - largePhoto.width) < 2,
      `full-width filtered photo at ${width}px`,
    );
    assert.ok(
      Math.abs(afterFilter.height - largePhoto.height) < 2,
      `full-height filtered photo at ${width}px`,
    );
    await filters
      .getByRole('button', { name: `Tất cả ${room.gallery.length}`, exact: true })
      .click();
    const amenities = page
      .getByRole('heading', { name: 'Tiện ích', exact: true })
      .locator('..')
      .getByRole('listitem');
    for (const item of await amenities.all()) {
      assert.equal(await item.locator('svg').count(), 1, 'every amenity has an icon');
      assert.equal(
        await item.locator('svg.lucide-check').count(),
        0,
        'no tick substitutes for an amenity icon',
      );
      assert.ok(
        await item.evaluate(
          (el) =>
            el.getBoundingClientRect().height <= parseFloat(getComputedStyle(el).lineHeight) + 1,
        ),
        `amenity stays on one line at ${width}px`,
      );
    }
    if (width === 1440) {
      const factsBox = await facts.boundingBox();
      const costsBox = await page
        .getByRole('heading', { name: 'Chi phí thuê nhà', exact: true })
        .boundingBox();
      assert.ok(
        costsBox.y - factsBox.y - factsBox.height < 50,
        'costs sit close below the facts row',
      );
    }
  }
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.screenshot({ path: '/tmp/dwell-room-detail-desktop.png', fullPage: true });
  await page.setViewportSize({ width: 375, height: 812 });
  await page.screenshot({ path: '/tmp/dwell-room-detail-mobile.png', fullPage: true });
  await main.click();
  const swipeStage = page.getByTestId('viewer-stage');
  await swipeStage.dispatchEvent('touchstart', {
    touches: [{ identifier: 0, clientX: 280, clientY: 300 }],
  });
  await swipeStage.dispatchEvent('touchend', {
    changedTouches: [{ identifier: 0, clientX: 100, clientY: 305 }],
  });
  await viewer
    .getByRole('button', { name: /^Chọn ảnh 2:/ })
    .getAttribute('aria-pressed')
    .then((value) => assert.equal(value, 'true'));
  if (room.video) {
    await viewer.getByRole('button', { name: 'Chọn video', exact: true }).click();
    await page.waitForFunction(() => {
      const button = document.querySelector('[aria-label="Chọn video"]');
      const strip = button.parentElement.getBoundingClientRect();
      const rect = button.getBoundingClientRect();
      return rect.left >= strip.left - 1 && rect.right <= strip.right + 1;
    });
  }
  await page.screenshot({ path: '/tmp/dwell-gallery-polished-mobile.png' });
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => document.documentElement.style.overflow !== 'hidden');
  await page.setViewportSize({ width: 1440, height: 1000 });
  await main.click();
  await page.screenshot({ path: '/tmp/dwell-gallery-polished-desktop.png' });
  await page.getByRole('button', { name: 'Đóng thư viện ảnh', exact: true }).click();
  assert.deepEqual(errors, []);
  console.log({
    realListing: room.id,
    galleryAndVideo: true,
    savedAfterReload: true,
    share: true,
    referenceGalleryAndSidebarLayout: true,
    responsive: [375, 768, 1024, 1440],
  });
} finally {
  await browser.close();
}
