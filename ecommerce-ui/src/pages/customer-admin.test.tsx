import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LoginPage } from './LoginPage';
import { RegisterPage } from './RegisterPage';
import { ProductsPage } from './ProductsPage';
import { CartPage } from './CartPage';
import { CheckoutPage } from './CheckoutPage';
import { OrdersPage } from './OrdersPage';
import { AdminProductFormPage } from './admin/AdminProductFormPage';
import { renderWithProviders } from '../test/render';
import { useAuthStore } from '../store/authStore';
import { Product } from '../types/product';
import { Cart } from '../types/cart';
import { Order } from '../types/order';

const mocks = vi.hoisted(() => ({
  login: vi.fn(),
  register: vi.fn(),
  getProducts: vi.fn(),
  getProduct: vi.fn(),
  createProduct: vi.fn(),
  updateProduct: vi.fn(),
  deleteProduct: vi.fn(),
  getCart: vi.fn(),
  addCartItem: vi.fn(),
  updateCartItem: vi.fn(),
  removeCartItem: vi.fn(),
  clearCart: vi.fn(),
  checkout: vi.fn(),
  getOrders: vi.fn(),
  getOrder: vi.fn(),
  cancelOrder: vi.fn()
}));

vi.mock('../api/authApi', () => ({
  login: mocks.login,
  register: mocks.register
}));

vi.mock('../api/productApi', () => ({
  getProducts: mocks.getProducts,
  getProduct: mocks.getProduct,
  createProduct: mocks.createProduct,
  updateProduct: mocks.updateProduct,
  deleteProduct: mocks.deleteProduct
}));

vi.mock('../api/cartApi', () => ({
  getCart: mocks.getCart,
  addCartItem: mocks.addCartItem,
  updateCartItem: mocks.updateCartItem,
  removeCartItem: mocks.removeCartItem,
  clearCart: mocks.clearCart
}));

vi.mock('../api/orderApi', () => ({
  checkout: mocks.checkout,
  getOrders: mocks.getOrders,
  getOrder: mocks.getOrder,
  cancelOrder: mocks.cancelOrder
}));

const product: Product = {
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
};

const cart: Cart = {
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

const order: Order = {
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

beforeEach(() => {
  vi.clearAllMocks();
  sessionStorage.clear();
  useAuthStore.setState({
    accessToken: null,
    user: null,
    authenticated: false,
    role: null
  });

  mocks.login.mockResolvedValue({
    accessToken: 'header.payload.signature',
    tokenType: 'Bearer',
    expiresInMs: 3600000,
    email: 'jane@example.com',
    name: 'Jane',
    role: 'CUSTOMER'
  });
  mocks.register.mockResolvedValue({
    accessToken: 'header.payload.signature',
    tokenType: 'Bearer',
    expiresInMs: 3600000,
    email: 'jane@example.com',
    name: 'Jane',
    role: 'CUSTOMER'
  });
  mocks.getProducts.mockResolvedValue({
    content: [product],
    page: 0,
    size: 12,
    totalElements: 1,
    totalPages: 1,
    last: true
  });
  mocks.getProduct.mockResolvedValue(product);
  mocks.createProduct.mockResolvedValue(product);
  mocks.getCart.mockResolvedValue(cart);
  mocks.addCartItem.mockResolvedValue(cart);
  mocks.updateCartItem.mockResolvedValue(cart);
  mocks.removeCartItem.mockResolvedValue(cart);
  mocks.clearCart.mockResolvedValue(undefined);
  mocks.checkout.mockResolvedValue(order);
  mocks.getOrders.mockResolvedValue({
    content: [order],
    page: 0,
    size: 20,
    totalElements: 1,
    totalPages: 1,
    last: true
  });
  mocks.cancelOrder.mockResolvedValue({ ...order, status: 'CANCELLED' });
});

describe('customer and admin pages', () => {
  it('submits the login form to the auth API', async () => {
    const user = userEvent.setup();

    renderWithProviders(<LoginPage />, { route: '/login' });

    await user.type(screen.getByLabelText('Email'), 'jane@example.com');
    await user.type(screen.getByLabelText('Password'), 'Passw0rd!');
    await user.click(screen.getByRole('button', { name: 'Login' }));

    await waitFor(() => expect(mocks.login).toHaveBeenCalled());
    expect(mocks.login.mock.calls[0][0]).toEqual({
      email: 'jane@example.com',
      password: 'Passw0rd!'
    });
  });

  it('submits the register form to the auth API', async () => {
    const user = userEvent.setup();

    renderWithProviders(<RegisterPage />, { route: '/register' });

    await user.type(screen.getByLabelText('Name'), 'Jane Customer');
    await user.type(screen.getByLabelText('Email'), 'jane@example.com');
    await user.type(screen.getByLabelText('Password'), 'Passw0rd!');
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    await waitFor(() => expect(mocks.register).toHaveBeenCalled());
    expect(mocks.register.mock.calls[0][0]).toEqual({
      name: 'Jane Customer',
      email: 'jane@example.com',
      password: 'Passw0rd!'
    });
  });

  it('renders products and sends add-to-cart mutations for authenticated users', async () => {
    const user = userEvent.setup();
    useAuthStore.setState({
      accessToken: 'token',
      authenticated: true,
      role: 'CUSTOMER',
      user: { email: 'jane@example.com', name: 'Jane', role: 'CUSTOMER' }
    });

    renderWithProviders(<ProductsPage />, { route: '/products' });

    expect(await screen.findByRole('heading', { name: 'Pixel 9 Pro' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Add to cart' }));

    await waitFor(() => expect(mocks.addCartItem).toHaveBeenCalled());
    expect(mocks.addCartItem.mock.calls[0][0]).toEqual({ productId: 1, quantity: 1 });
  });

  it('renders cart items and calls quantity, remove, and clear APIs', async () => {
    const user = userEvent.setup();

    renderWithProviders(<CartPage />, { route: '/cart' });

    expect(await screen.findByRole('heading', { name: 'Pixel 9 Pro' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /increase pixel 9 pro quantity/i }));
    await waitFor(() => expect(mocks.updateCartItem).toHaveBeenCalled());
    expect(mocks.updateCartItem.mock.calls[0][0]).toBe(1);
    expect(mocks.updateCartItem.mock.calls[0][1]).toEqual({ quantity: 2 });

    await user.click(screen.getByRole('button', { name: /remove pixel 9 pro/i }));
    await waitFor(() => expect(mocks.removeCartItem).toHaveBeenCalled());
    expect(mocks.removeCartItem.mock.calls[0][0]).toBe(1);

    await user.click(screen.getByRole('button', { name: 'Clear cart' }));
    await screen.findByRole('dialog');
    await user.click(screen.getAllByRole('button', { name: 'Clear cart' }).at(-1)!);
    await waitFor(() => expect(mocks.clearCart).toHaveBeenCalled());
  });

  it('places checkout through the order API without a request body', async () => {
    const user = userEvent.setup();

    renderWithProviders(<CheckoutPage />, { route: '/checkout' });

    expect(await screen.findByText('Pixel 9 Pro x 1')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Place order' }));

    await waitFor(() => expect(mocks.checkout).toHaveBeenCalled());
    expect(mocks.checkout.mock.calls[0][0]).toBeUndefined();
  });

  it('renders orders and calls cancel where supported', async () => {
    const user = userEvent.setup();

    renderWithProviders(<OrdersPage />, { route: '/orders' });

    expect(await screen.findByRole('heading', { name: 'Order #42' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    await user.click(screen.getByRole('button', { name: 'Cancel order' }));

    await waitFor(() => expect(mocks.cancelOrder).toHaveBeenCalled());
    expect(mocks.cancelOrder.mock.calls[0][0]).toBe(42);
  });

  it('submits admin product creation with the backend DTO shape', async () => {
    const user = userEvent.setup();

    renderWithProviders(<AdminProductFormPage />, { route: '/admin/products/new' });

    await user.clear(screen.getByLabelText('Name'));
    await user.type(screen.getByLabelText('Name'), 'Pixel Stand');
    await user.type(screen.getByLabelText('Description'), 'Wireless charging stand');
    await user.type(screen.getByLabelText('Category'), 'Accessories');
    await user.type(screen.getByLabelText('Brand'), 'Google');
    await user.clear(screen.getByLabelText('Price'));
    await user.type(screen.getByLabelText('Price'), '79.99');
    await user.clear(screen.getByLabelText('Initial stock'));
    await user.type(screen.getByLabelText('Initial stock'), '12');
    await user.click(screen.getByRole('button', { name: 'Save product' }));

    await waitFor(() => expect(mocks.createProduct).toHaveBeenCalled());
    expect(mocks.createProduct.mock.calls[0][0]).toEqual({
      name: 'Pixel Stand',
      description: 'Wireless charging stand',
      category: 'Accessories',
      brand: 'Google',
      price: 79.99,
      initialStock: 12
    });
  });
});
