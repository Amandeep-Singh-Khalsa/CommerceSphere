import { expect, test } from '@playwright/test';

const productPage = {
  content: [
    {
      id: 1,
      name: 'Pixel 9 Pro',
      description: 'Google flagship phone',
      category: 'Phones',
      brand: 'Google',
      price: 999,
      availableStock: 25,
      inStock: true,
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-01T00:00:00Z'
    },
    {
      id: 2,
      name: 'AirPods Pro 2',
      description: 'Wireless earbuds',
      category: 'Audio',
      brand: 'Apple',
      price: 249,
      availableStock: 15,
      inStock: true,
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-01T00:00:00Z'
    }
  ],
  page: 0,
  size: 12,
  totalElements: 2,
  totalPages: 1,
  last: true
};

test.beforeEach(async ({ page }) => {
  await page.route('**/api/products**', async (route) => {
    if (/\/api\/products\/1(\?.*)?$/.test(route.request().url())) {
      await route.fulfill({ json: productPage.content[0] });
      return;
    }
    await route.fulfill({ json: productPage });
  });

  await page.route('**/api/search/products**', async (route) => {
    await route.fulfill({ json: productPage.content });
  });
});

test.describe('responsive QA', () => {
  for (const width of [375, 390, 768, 1024, 1280, 1440]) {
    test(`main routes avoid overflow and broken images at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });

      for (const path of ['/', '/products', '/products/1', '/search?q=pixel']) {
        await page.goto(path);
        await expect(page.locator('main')).toBeVisible();

        const result = await page.evaluate(() => {
          const doc = (
            globalThis as unknown as {
              document: {
                documentElement: { scrollWidth: number; clientWidth: number };
                images: ArrayLike<{ complete: boolean; naturalWidth: number }>;
              };
            }
          ).document;
          const root = doc.documentElement;
          const brokenImages = Array.from(doc.images).filter(
            (image) => image.complete && image.naturalWidth === 0
          ).length;

          return {
            overflows: root.scrollWidth > root.clientWidth + 1,
            brokenImages
          };
        });

        expect(result.overflows, `${path} overflows at ${width}px`).toBe(false);
        expect(result.brokenImages, `${path} has broken images at ${width}px`).toBe(0);
      }
    });
  }
});
