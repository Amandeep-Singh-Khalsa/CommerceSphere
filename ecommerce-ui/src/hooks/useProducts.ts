import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createProduct,
  deleteProduct,
  getProduct,
  getProducts,
  updateProduct
} from '../api/productApi';
import { ProductListParams, ProductRequest } from '../types/product';

export function useProducts(params: ProductListParams) {
  return useQuery({
    queryKey: ['products', params],
    queryFn: () => getProducts(params)
  });
}

export function useProduct(id: number) {
  return useQuery({
    queryKey: ['product', id],
    queryFn: () => getProduct(id),
    enabled: Number.isFinite(id)
  });
}

export function useProductMutations() {
  const queryClient = useQueryClient();

  const onSuccess = async () => {
    await queryClient.invalidateQueries({ queryKey: ['products'] });
  };

  return {
    create: useMutation({ mutationFn: createProduct, onSuccess }),
    update: useMutation({
      mutationFn: ({ id, request }: { id: number; request: ProductRequest }) =>
        updateProduct(id, request),
      onSuccess: async (_data, variables) => {
        await queryClient.invalidateQueries({ queryKey: ['products'] });
        await queryClient.invalidateQueries({ queryKey: ['product', variables.id] });
      }
    }),
    remove: useMutation({ mutationFn: deleteProduct, onSuccess })
  };
}
