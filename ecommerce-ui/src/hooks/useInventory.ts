import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getStock, updateStock } from '../api/inventoryApi';

export function useStock(productId: number | null) {
  return useQuery({
    queryKey: ['stock', productId],
    queryFn: () => getStock(productId ?? 0),
    enabled: typeof productId === 'number' && Number.isFinite(productId)
  });
}

export function useInventoryMutations() {
  const queryClient = useQueryClient();
  return {
    update: useMutation({
      mutationFn: ({ productId, quantity }: { productId: number; quantity: number }) =>
        updateStock(productId, { quantity }),
      onSuccess: async (_data, variables) => {
        await queryClient.invalidateQueries({ queryKey: ['stock', variables.productId] });
        await queryClient.invalidateQueries({ queryKey: ['products'] });
        await queryClient.invalidateQueries({ queryKey: ['product', variables.productId] });
      }
    })
  };
}
