import { AddToCartRequest, Cart, UpdateCartItemRequest } from '../types/cart';
import { apiClient } from './client';

export async function getCart() {
  const { data } = await apiClient.get<Cart>('/api/cart');
  return data;
}

export async function addCartItem(request: AddToCartRequest) {
  const { data } = await apiClient.post<Cart>('/api/cart/items', request);
  return data;
}

export async function updateCartItem(productId: number, request: UpdateCartItemRequest) {
  const { data } = await apiClient.put<Cart>(`/api/cart/items/${productId}`, request);
  return data;
}

export async function removeCartItem(productId: number) {
  const { data } = await apiClient.delete<Cart>(`/api/cart/items/${productId}`);
  return data;
}

export async function clearCart() {
  await apiClient.delete('/api/cart');
}
