import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import {
  Alert,
  Button,
  Container,
  Paper,
  Stack,
  Step,
  StepLabel,
  Stepper,
  Typography
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { getApiErrorMessage } from '../api/client';
import { EmptyState, ErrorState, LoadingState } from '../components/common/PageState';
import { useCart } from '../hooks/useCart';
import { useOrderMutations } from '../hooks/useOrders';
import { formatCurrency } from '../utils/format';

export function CheckoutPage() {
  const navigate = useNavigate();
  const { data: cart, isLoading, error, refetch } = useCart();
  const { checkout } = useOrderMutations();

  function placeOrder() {
    checkout.mutate(undefined, {
      onSuccess: (order) => navigate(`/orders/${order.id}`, { replace: true })
    });
  }

  if (isLoading) return <LoadingState label="Loading checkout" />;
  if (error)
    return <ErrorState message={getApiErrorMessage(error)} onRetry={() => void refetch()} />;
  if (!cart || cart.items.length === 0) return <EmptyState title="Your cart is empty" />;

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <Stack spacing={3}>
        <Typography variant="h1">Checkout</Typography>
        <Stepper activeStep={1} alternativeLabel sx={{ display: { xs: 'none', sm: 'flex' } }}>
          {['Cart', 'Review', 'Complete'].map((label) => (
            <Step key={label}>
              <StepLabel>{label}</StepLabel>
            </Step>
          ))}
        </Stepper>
        <Paper variant="outlined" sx={{ p: 3 }}>
          <Stack spacing={2}>
            <Typography variant="h3">Review order</Typography>
            {cart.items.map((item) => (
              <Stack key={item.productId} direction="row" justifyContent="space-between" gap={2}>
                <Typography>
                  {item.name} x {item.quantity}
                </Typography>
                <Typography fontWeight={700}>{formatCurrency(item.lineTotal)}</Typography>
              </Stack>
            ))}
            <Typography variant="h4" textAlign="right">
              {formatCurrency(cart.subtotal)}
            </Typography>
            {checkout.error ? (
              <Alert severity="error">{getApiErrorMessage(checkout.error)}</Alert>
            ) : null}
            <Button
              variant="contained"
              size="large"
              startIcon={<CheckCircleIcon />}
              disabled={checkout.isPending}
              onClick={placeOrder}
            >
              {checkout.isPending ? 'Processing...' : 'Place order'}
            </Button>
          </Stack>
        </Paper>
      </Stack>
    </Container>
  );
}
