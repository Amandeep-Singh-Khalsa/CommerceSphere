import { ProductSearchResult, SearchParams } from '../types/product';
import { apiClient } from './client';

export async function searchProducts(params: SearchParams) {
  const { data } = await apiClient.get<ProductSearchResult[]>('/api/search/products', { params });
  return data;
}
