import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { cancelOrder, checkout, getOrder, getOrders } from '../api/orderApi';

export function useOrders(page = 0, size = 20) {
  return useQuery({
    queryKey: ['orders', page, size],
    queryFn: () => getOrders({ page, size })
  });
}

export function useOrder(id: number) {
  return useQuery({
    queryKey: ['order', id],
    queryFn: () => getOrder(id),
    enabled: Number.isFinite(id)
  });
}

export function useOrderMutations() {
  const queryClient = useQueryClient();
  return {
    checkout: useMutation({
      mutationFn: checkout,
      onSuccess: async () => {
        await queryClient.invalidateQueries({ queryKey: ['cart'] });
        await queryClient.invalidateQueries({ queryKey: ['orders'] });
      }
    }),
    cancel: useMutation({
      mutationFn: cancelOrder,
      onSuccess: async (_data, id) => {
        await queryClient.invalidateQueries({ queryKey: ['orders'] });
        await queryClient.invalidateQueries({ queryKey: ['order', id] });
      }
    })
  };
}
