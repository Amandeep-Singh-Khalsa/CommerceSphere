import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { addCartItem, clearCart, getCart, removeCartItem, updateCartItem } from '../api/cartApi';

export function useCart(enabled = true) {
  return useQuery({
    queryKey: ['cart'],
    queryFn: getCart,
    enabled
  });
}

export function useCartMutations() {
  const queryClient = useQueryClient();
  const invalidateCart = async () => {
    await queryClient.invalidateQueries({ queryKey: ['cart'] });
  };

  return {
    add: useMutation({ mutationFn: addCartItem, onSuccess: invalidateCart }),
    update: useMutation({
      mutationFn: ({ productId, quantity }: { productId: number; quantity: number }) =>
        updateCartItem(productId, { quantity }),
      onSuccess: invalidateCart
    }),
    remove: useMutation({ mutationFn: removeCartItem, onSuccess: invalidateCart }),
    clear: useMutation({ mutationFn: clearCart, onSuccess: invalidateCart })
  };
}
