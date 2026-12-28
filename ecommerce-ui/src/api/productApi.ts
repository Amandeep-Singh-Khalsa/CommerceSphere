import { PageResponse } from '../types/api';
import { Product, ProductListParams, ProductRequest } from '../types/product';
import { apiClient } from './client';

export async function getProducts(params: ProductListParams = {}) {
  const { data } = await apiClient.get<PageResponse<Product>>('/api/products', { params });
  return data;
}

export async function getProduct(id: number) {
  const { data } = await apiClient.get<Product>(`/api/products/${id}`);
  return data;
}

export async function createProduct(request: ProductRequest) {
  const { data } = await apiClient.post<Product>('/api/products', request);
  return data;
}

export async function updateProduct(id: number, request: ProductRequest) {
  const { data } = await apiClient.put<Product>(`/api/products/${id}`, request);
  return data;
}

export async function deleteProduct(id: number) {
  await apiClient.delete(`/api/products/${id}`);
}
