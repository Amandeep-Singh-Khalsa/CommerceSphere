import DeleteIcon from '@mui/icons-material/Delete';
import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';
import ShoppingCartCheckoutIcon from '@mui/icons-material/ShoppingCartCheckout';
import {
  Box,
  Button,
  Container,
  IconButton,
  Paper,
  Snackbar,
  Stack,
  Typography
} from '@mui/material';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getApiErrorMessage } from '../api/client';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { EmptyState, ErrorState, LoadingState } from '../components/common/PageState';
import { ProductImage } from '../components/product/ProductImage';
import { useCart, useCartMutations } from '../hooks/useCart';
import { formatCurrency } from '../utils/format';

export function CartPage() {
  const navigate = useNavigate();
  const { data: cart, isLoading, error, refetch } = useCart();
  const mutations = useCartMutations();
  const [clearOpen, setClearOpen] = useState(false);

  if (isLoading) return <LoadingState label="Loading cart" />;
  if (error)
    return <ErrorState message={getApiErrorMessage(error)} onRetry={() => void refetch()} />;

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Stack spacing={3}>
        <Typography variant="h1">Cart</Typography>
        {mutations.update.error || mutations.remove.error || mutations.clear.error ? (
          <ErrorState
            message={getApiErrorMessage(
              mutations.update.error ?? mutations.remove.error ?? mutations.clear.error
            )}
          />
        ) : null}
        {!cart || cart.items.length === 0 ? (
          <EmptyState
            title="Your cart is empty"
            description="Discover products and start building your order."
            action={{ label: 'Explore products', onClick: () => navigate('/products') }}
          />
        ) : (
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '2fr 1fr' }, gap: 3 }}>
            <Stack spacing={2}>
              {cart.items.map((item, index) => (
                <Paper
                  key={item.productId}
                  variant="outlined"
                  sx={{
                    p: 2,
                    animation: `slideUp 200ms ease ${index * 35}ms both`,
                    transition: 'box-shadow 180ms ease, border-color 180ms ease',
                    '&:hover': {
                      boxShadow: '0 10px 24px rgba(15, 23, 42, 0.08)',
                      borderColor: 'rgba(31, 95, 91, 0.24)'
                    }
                  }}
                >
                  <Stack
                    direction={{ xs: 'column', sm: 'row' }}
                    spacing={2}
                    alignItems={{ sm: 'center' }}
                  >
                    <Box sx={{ width: { xs: '100%', sm: 132 }, flexShrink: 0 }}>
                      <ProductImage
                        product={{
                          id: item.productId,
                          name: item.name,
                          description: null,
                          category: '',
                          brand: '',
                          price: item.unitPrice
                        }}
                        rounded
                      />
                    </Box>
                    <Box sx={{ flex: 1 }}>
                      <Typography variant="h3">{item.name}</Typography>
                      <Typography color="text.secondary">
                        {formatCurrency(item.unitPrice)} each | {item.availableStock} available
                      </Typography>
                    </Box>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Button
                        variant="outlined"
                        aria-label={`Decrease ${item.name} quantity`}
                        disabled={item.quantity <= 1 || mutations.update.isPending}
                        onClick={() =>
                          mutations.update.mutate({
                            productId: item.productId,
                            quantity: item.quantity - 1
                          })
                        }
                      >
                        <RemoveIcon fontSize="small" />
                      </Button>
                      <Typography minWidth={32} textAlign="center">
                        {item.quantity}
                      </Typography>
                      <Button
                        variant="outlined"
                        aria-label={`Increase ${item.name} quantity`}
                        disabled={
                          item.quantity >= item.availableStock || mutations.update.isPending
                        }
                        onClick={() =>
                          mutations.update.mutate({
                            productId: item.productId,
                            quantity: item.quantity + 1
                          })
                        }
                      >
                        <AddIcon fontSize="small" />
                      </Button>
                      <IconButton
                        aria-label={`Remove ${item.name}`}
                        onClick={() => mutations.remove.mutate(item.productId)}
                      >
                        <DeleteIcon />
                      </IconButton>
                    </Stack>
                    <Typography fontWeight={800}>{formatCurrency(item.lineTotal)}</Typography>
                  </Stack>
                </Paper>
              ))}
            </Stack>
            <Paper variant="outlined" sx={{ p: 3, alignSelf: 'start' }}>
              <Stack spacing={2}>
                <Typography variant="h3">Summary</Typography>
                <Typography>Total items: {cart.totalItems}</Typography>
                <Typography variant="h4">{formatCurrency(cart.subtotal)}</Typography>
                <Button
                  variant="contained"
                  component={Link}
                  to="/checkout"
                  startIcon={<ShoppingCartCheckoutIcon />}
                >
                  Checkout
                </Button>
                <Button
                  color="error"
                  startIcon={<DeleteIcon />}
                  disabled={mutations.clear.isPending}
                  onClick={() => setClearOpen(true)}
                >
                  Clear cart
                </Button>
              </Stack>
            </Paper>
          </Box>
        )}
        {mutations.update.isSuccess || mutations.remove.isSuccess || mutations.clear.isSuccess ? (
          <Snackbar open autoHideDuration={2400} message="Cart updated" />
        ) : null}
      </Stack>
      <ConfirmDialog
        open={clearOpen}
        title="Clear cart?"
        description="This removes every item currently in your cart."
        confirmLabel="Clear cart"
        confirming={mutations.clear.isPending}
        onCancel={() => setClearOpen(false)}
        onConfirm={() => {
          mutations.clear.mutate(undefined, { onSuccess: () => setClearOpen(false) });
        }}
      />
    </Container>
  );
}
