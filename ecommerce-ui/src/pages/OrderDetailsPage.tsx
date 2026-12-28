import CancelIcon from '@mui/icons-material/Cancel';
import { Button, Chip, Container, Paper, Stack, Typography } from '@mui/material';
import { useParams } from 'react-router-dom';
import { getApiErrorMessage } from '../api/client';
import { ErrorState, LoadingState } from '../components/common/PageState';
import { useOrder, useOrderMutations } from '../hooks/useOrders';
import { formatCurrency, formatDate } from '../utils/format';

export function OrderDetailsPage() {
  const { id } = useParams();
  const orderId = Number(id);
  const { data: order, isLoading, error, refetch } = useOrder(orderId);
  const { cancel } = useOrderMutations();

  if (!Number.isFinite(orderId)) return <ErrorState message="Order not found." />;
  if (isLoading) return <LoadingState label="Loading order" />;
  if (error)
    return <ErrorState message={getApiErrorMessage(error)} onRetry={() => void refetch()} />;
  if (!order) return <ErrorState message="Order not found." />;

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <Stack spacing={3}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" gap={2}>
          <Typography variant="h1">Order #{order.id}</Typography>
          <Chip color={order.status === 'CANCELLED' ? 'default' : 'success'} label={order.status} />
        </Stack>
        <Typography color="text.secondary">{formatDate(order.createdAt)}</Typography>
        <Paper variant="outlined" sx={{ p: 3 }}>
          <Stack spacing={2}>
            {order.items.map((item) => (
              <Stack key={item.productId} direction="row" justifyContent="space-between" gap={2}>
                <Typography>
                  {item.productName} x {item.quantity}
                </Typography>
                <Typography>{formatCurrency(item.lineTotal)}</Typography>
              </Stack>
            ))}
            <Typography variant="h4" textAlign="right">
              {formatCurrency(order.totalAmount)}
            </Typography>
            {cancel.error ? <ErrorState message={getApiErrorMessage(cancel.error)} /> : null}
            <Button
              color="error"
              startIcon={<CancelIcon />}
              disabled={order.status === 'CANCELLED' || cancel.isPending}
              onClick={() => cancel.mutate(order.id)}
            >
              Cancel order
            </Button>
          </Stack>
        </Paper>
      </Stack>
    </Container>
  );
}
