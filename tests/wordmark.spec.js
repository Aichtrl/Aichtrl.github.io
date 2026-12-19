const { test, expect } = require('@playwright/test');

for (const width of [320, 1280]) {
  test.describe(`字标 · ${width}px`, () => {
    test.use({ viewport: { width, height: 844 }, isMobile: width < 768 });

    test('手写字标完整显示，不遮挡导航，点击返回首页', async ({ page }) => {
      await page.goto('/archives/');
      const brand = page.locator('a.navbar-brand');
      await expect(brand).toHaveAccessibleName('Aichtrl');
      const mark = brand.locator('svg.brand-wordmark, img.brand-wordmark');
      await expect(mark).toBeInViewport({ ratio: 1 });
      const isVector = await mark.evaluate(async el => {
        if (el instanceof SVGSVGElement) return !!el.querySelector('path') && !el.querySelector('text');
        await el.decode();
        return /\.svg(?:[?#]|$)|^data:image\/svg\+xml/i.test(el.currentSrc);
      });
      expect(isVector).toBe(true);

      const box = await mark.boundingBox();
      const menu = width < 992 ? '#navbar-toggler-btn' : '#navbarSupportedContent .navbar-nav';
      for (const selector of [menu, '#color-toggle-btn']) {
        const control = await page.locator(selector).boundingBox();
        expect(box.x + box.width).toBeLessThanOrEqual(control.x);
      }

      await brand.click();
      await expect(page).toHaveURL('/');
    });
  });
}
