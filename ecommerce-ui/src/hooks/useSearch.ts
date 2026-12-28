import { useQuery } from '@tanstack/react-query';
import { searchProducts } from '../api/searchApi';
import { SearchParams } from '../types/product';

export function useSearch(params: SearchParams) {
  return useQuery({
    queryKey: ['search', params],
    queryFn: () => searchProducts(params),
    enabled: Object.values(params).some((value) => value !== undefined && value !== '')
  });
}
