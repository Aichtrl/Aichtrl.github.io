const { test, expect } = require('@playwright/test');

const post = '/2026/11/17/2026-11-17/';

async function checkArtwork(page) {
  const image = page.locator('#rising-waves img');
  await image.scrollIntoViewIfNeeded();
  const naturalRatio = await image.evaluate(async img => {
    await img.decode();
    return img.naturalWidth / img.naturalHeight;
  });
  const box = await image.boundingBox();
  expect(naturalRatio).toBeGreaterThan(1);
  expect(Math.abs(box.height - box.width / naturalRatio)).toBeLessThan(1);
  return box;
}

for (const width of [320, 390, 767, 768, 1280]) {
  test.describe(`${width}px`, () => {
    test.use({ viewport: { width, height: 844 }, isMobile: width < 768 });

    test('文章与画作保持居中和原始比例', async ({ page }) => {
      await page.goto(post);
      const art = await checkArtwork(page);
      const { clientWidth, scrollWidth } = await page.locator('html').evaluate(el => ({
        clientWidth: el.clientWidth, scrollWidth: el.scrollWidth
      }));
      const rightGap = clientWidth - art.x - art.width;
      expect(Math.abs(art.x - rightGap)).toBeLessThan(1);
      expect(scrollWidth).toBe(clientWidth);
      if (width >= 768) return;

      expect(clientWidth).toBe(width);
      expect(art.x).toBeCloseTo(0);
      const title = await page.locator('.post-header h1').boundingBox();
      expect(title.x).toBeGreaterThanOrEqual(12);
      expect(title.x).toBeLessThanOrEqual(16);
      for (const selector of ['.post-header h1', '.markdown-body > p', '.markdown-body > ol', '#afterword hr']) {
        const box = await page.locator(selector).first().boundingBox();
        expect(box.x).toBeCloseTo(title.x);
        expect(width - box.x - box.width).toBeCloseTo(title.x, 0);
      }
    });
  });
}

test.describe('手机端', () => {
  const width = 390;
  test.use({ viewport: { width, height: 844 }, isMobile: true });

  test('缺少新版画作样式时仍按原比例显示', async ({ page }) => {
    // Keep Fluid's original image rules, as on a phone missing the new overrides.
    await page.route('**/css/custom.css*', route => route.fulfill({ contentType: 'text/css', body: '' }));
    await page.goto(post);
    await checkArtwork(page);
  });

  test('首页列表左右对齐且没有横向滚动', async ({ page }) => {
    await page.goto('/');
    const title = await page.locator('.index-header').first().boundingBox();
    expect(title.x).toBeGreaterThan(0);
    expect(Math.abs(2 * title.x + title.width - width)).toBeLessThan(1);
    expect(await page.locator('html').evaluate(el => el.scrollWidth)).toBe(width);
  });
});
