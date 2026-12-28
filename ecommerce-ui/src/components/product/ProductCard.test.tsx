import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '../../test/render';
import { Product } from '../../types/product';
import { ProductCard } from './ProductCard';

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

describe('ProductCard', () => {
  it('renders product details and actions', () => {
    renderWithProviders(<ProductCard product={product} onAddToCart={vi.fn()} />);

    expect(screen.getByRole('heading', { name: 'Pixel 9 Pro' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Pixel 9 Pro product image' })).toHaveAttribute(
      'src',
      '/product-images/phone-fallback.svg'
    );
    expect(screen.getByText('$999.00')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /details/i })).toHaveAttribute('href', '/products/1');
    expect(screen.getByRole('button', { name: /add/i })).toBeEnabled();
  });

  it('disables add to cart when out of stock', () => {
    renderWithProviders(
      <ProductCard
        product={{ ...product, inStock: false, availableStock: 0 }}
        onAddToCart={vi.fn()}
      />
    );

    expect(screen.getByRole('button', { name: /add/i })).toBeDisabled();
  });
});
