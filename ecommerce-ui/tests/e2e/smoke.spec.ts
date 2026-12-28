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
    }
  ],
  page: 0,
  size: 12,
  totalElements: 1,
  totalPages: 1,
  last: true
};

const authResponse = {
  accessToken: 'header.payload.signature',
  tokenType: 'Bearer',
  expiresInMs: 3600000,
  email: 'admin@ecommerce.local',
  name: 'Admin',
  role: 'ADMIN'
};

const cart = {
  items: [
    {
      productId: 1,
      name: 'Pixel 9 Pro',
      unitPrice: 999,
      quantity: 1,
      lineTotal: 999,
      availableStock: 25
    }
  ],
  totalItems: 1,
  subtotal: 999
};

const order = {
  id: 42,
  status: 'PLACED',
  totalAmount: 999,
  createdAt: '2026-01-01T00:00:00Z',
  items: [
    {
      productId: 1,
      productName: 'Pixel 9 Pro',
      unitPrice: 999,
      quantity: 1,
      lineTotal: 999
    }
  ]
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
  await page.route('**/api/auth/login', async (route) => {
    await route.fulfill({ json: authResponse });
  });
  await page.route('**/api/cart', async (route) => {
    if (route.request().method() === 'DELETE') {
      await route.fulfill({ status: 204 });
      return;
    }
    await route.fulfill({ json: cart });
  });
  await page.route('**/api/cart/items**', async (route) => {
    await route.fulfill({ json: cart });
  });
  await page.route('**/api/orders**', async (route) => {
    const url = route.request().url();
    if (/\/api\/orders\/checkout$/.test(url)) {
      await route.fulfill({ status: 201, json: order });
      return;
    }
    if (/\/api\/orders\/42$/.test(url)) {
      await route.fulfill({ json: order });
      return;
    }
    await route.fulfill({
      json: { content: [order], page: 0, size: 20, totalElements: 1, totalPages: 1, last: true }
    });
  });
  await page.route('**/api/inventory/1', async (route) => {
    await route.fulfill({ json: { productId: 1, quantity: 25, inStock: true } });
  });
});

test('home and catalog render with gateway-backed data', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /discover products/i })).toBeVisible();

  await page
    .getByRole('link', { name: /explore products/i })
    .first()
    .click();
  await expect(page).toHaveURL(/\/products/);
  await expect(page.getByRole('heading', { name: 'Pixel 9 Pro' })).toBeVisible();
});

test('search reflects URL query parameters', async ({ page }) => {
  await page.goto('/search?q=pixel');
  await expect(page.getByRole('heading', { name: /find products quickly/i })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Pixel 9 Pro' })).toBeVisible();
});

test('customer can login, add to cart, and checkout with mocked gateway APIs', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Email').fill('jane@example.com');
  await page.getByLabel('Password').fill('Passw0rd!');
  await page.getByRole('button', { name: 'Login' }).click();

  await expect(page).toHaveURL(/\/products/);
  await page.getByRole('button', { name: 'Add to cart' }).first().click();
  await page.getByRole('link', { name: /cart/i }).click();
  await expect(page.getByRole('heading', { name: 'Cart' })).toBeVisible();
  await page.getByRole('link', { name: 'Checkout' }).click();
  await page.getByRole('button', { name: 'Place order' }).click();

  await expect(page).toHaveURL(/\/orders\/42/);
  await expect(page.getByRole('heading', { name: 'Order #42' })).toBeVisible();
});

test('admin can open product and inventory management with mocked gateway APIs', async ({
  page
}) => {
  await page.goto('/login');
  await page.getByLabel('Email').fill('admin@ecommerce.local');
  await page.getByLabel('Password').fill('Admin@12345');
  await page.getByRole('button', { name: 'Login' }).click();

  await page.goto('/admin/products');
  await expect(page.getByRole('heading', { name: 'Admin Products' })).toBeVisible();
  await expect(page.getByText(/25 in stock/i)).toBeVisible();

  await page.goto('/admin/inventory');
  await expect(page.getByRole('heading', { name: 'Inventory' })).toBeVisible();
  await expect(page.getByText(/Current backend stock: 25/i)).toBeVisible();
});
