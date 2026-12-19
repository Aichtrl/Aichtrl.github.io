const { test, expect } = require('@playwright/test');

for (const width of [390, 1280]) {
  test.describe(`404 · ${width}px`, () => {
    test.use({ viewport: { width, height: 844 }, isMobile: width < 768 });

    test('页面不存在时显示提示，并提供返回首页的链接', async ({ page }) => {
      await page.goto('/404.html');
      const heading = page.getByRole('heading', { name: '404 · 页面不存在' });
      const home = page.getByRole('link', { name: '返回首页' });
      await expect(heading).toBeInViewport();
      await expect(home).toBeInViewport();
      await expect(home).toHaveAttribute('href', '/');
      await home.click();
      await expect(page).toHaveURL('/');
      await expect(page.locator('.index-header').first()).toBeVisible();
    });
  });
}
