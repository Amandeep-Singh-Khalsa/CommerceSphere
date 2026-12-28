import { PageResponse } from '../types/api';
import { Order } from '../types/order';
import { apiClient } from './client';

export async function checkout() {
  const { data } = await apiClient.post<Order>('/api/orders/checkout');
  return data;
}

export async function getOrders(params: { page?: number; size?: number } = {}) {
  const { data } = await apiClient.get<PageResponse<Order>>('/api/orders', { params });
  return data;
}

export async function getOrder(id: number) {
  const { data } = await apiClient.get<Order>(`/api/orders/${id}`);
  return data;
}

export async function cancelOrder(id: number) {
  const { data } = await apiClient.post<Order>(`/api/orders/${id}/cancel`);
  return data;
}
