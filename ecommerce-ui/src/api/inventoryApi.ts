import { StockResponse, UpdateStockRequest } from '../types/inventory';
import { apiClient } from './client';

export async function getStock(productId: number) {
  const { data } = await apiClient.get<StockResponse>(`/api/inventory/${productId}`);
  return data;
}

export async function updateStock(productId: number, request: UpdateStockRequest) {
  const { data } = await apiClient.put<StockResponse>(`/api/inventory/${productId}`, request);
  return data;
}
