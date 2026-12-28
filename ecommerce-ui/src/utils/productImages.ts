import { Product, ProductSearchResult } from '../types/product';

const productImageByName: Record<string, string> = {
  'iphone 15': '/product-images/iphone-15.svg',
  'galaxy s24': '/product-images/galaxy-s24.svg',
  'pixel 8': '/product-images/pixel-8.svg',
  'macbook air m3': '/product-images/macbook-air-m3.svg',
  'thinkpad x1': '/product-images/thinkpad-x1.svg',
  'sony wh-1000xm5': '/product-images/sony-wh-1000xm5.svg',
  'airpods pro 2': '/product-images/airpods-pro-2.svg'
};

const productImageByCategory: Record<string, string> = {
  phones: '/product-images/phone-fallback.svg',
  laptops: '/product-images/laptop-fallback.svg',
  audio: '/product-images/audio-fallback.svg'
};

function inferCategoryKey(nameKey: string) {
  if (/(iphone|galaxy|pixel|phone)/.test(nameKey)) return 'phones';
  if (/(macbook|thinkpad|laptop)/.test(nameKey)) return 'laptops';
  if (/(sony|airpods|headphone|audio|earbud)/.test(nameKey)) return 'audio';
  return '';
}

export function getProductImage(product: Product | ProductSearchResult) {
  const nameKey = product.name.trim().toLowerCase();
  const categoryKey = product.category.trim().toLowerCase();
  const inferredCategoryKey = inferCategoryKey(nameKey);
  return (
    productImageByName[nameKey] ??
    productImageByCategory[categoryKey] ??
    productImageByCategory[inferredCategoryKey] ??
    '/product-images/laptop-fallback.svg'
  );
}

export function getProductImageAlt(product: Product | ProductSearchResult) {
  return `${product.name} product image`;
}
