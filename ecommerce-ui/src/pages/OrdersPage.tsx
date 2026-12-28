import CancelIcon from '@mui/icons-material/Cancel';
import VisibilityIcon from '@mui/icons-material/Visibility';
import { Button, Chip, Container, Paper, Snackbar, Stack, Typography } from '@mui/material';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { getApiErrorMessage } from '../api/client';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { EmptyState, ErrorState, LoadingState } from '../components/common/PageState';
import { useOrderMutations, useOrders } from '../hooks/useOrders';
import { Order } from '../types/order';
import { formatCurrency, formatDate } from '../utils/format';

function statusColor(status: Order['status']) {
  if (status === 'CANCELLED') return 'default';
  if (status === 'PENDING') return 'warning';
  return 'success';
}

export function OrdersPage() {
  const { data, isLoading, error, refetch } = useOrders();
  const { cancel } = useOrderMutations();
  const [orderToCancel, setOrderToCancel] = useState<Order | null>(null);

  if (isLoading) return <LoadingState label="Loading orders" />;
  if (error)
    return <ErrorState message={getApiErrorMessage(error)} onRetry={() => void refetch()} />;
  if (!data || data.content.length === 0)
    return (
      <EmptyState
        title="No orders yet"
        description="Start shopping and your completed orders will appear here."
      />
    );

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Stack spacing={3}>
        <Typography variant="h1">Orders</Typography>
        {cancel.error ? <ErrorState message={getApiErrorMessage(cancel.error)} /> : null}
        {data.content.map((order, index) => (
          <Paper
            key={order.id}
            variant="outlined"
            sx={{
              p: 2,
              animation: `slideUp 200ms ease ${index * 35}ms both`,
              transition: 'border-color 180ms ease, box-shadow 180ms ease',
              '&:hover': {
                borderColor: 'rgba(31, 95, 91, 0.24)',
                boxShadow: '0 10px 24px rgba(15, 23, 42, 0.08)'
              }
            }}
          >
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={2}
              alignItems={{ sm: 'center' }}
            >
              <Stack sx={{ flex: 1 }} spacing={0.5}>
                <Typography variant="h3">Order #{order.id}</Typography>
                <Typography color="text.secondary">{formatDate(order.createdAt)}</Typography>
                <Typography>{formatCurrency(order.totalAmount)}</Typography>
              </Stack>
              <Chip color={statusColor(order.status)} label={order.status} />
              <Button component={Link} to={`/orders/${order.id}`} startIcon={<VisibilityIcon />}>
                Details
              </Button>
              <Button
                color="error"
                startIcon={<CancelIcon />}
                disabled={order.status === 'CANCELLED' || cancel.isPending}
                onClick={() => setOrderToCancel(order)}
              >
                Cancel
              </Button>
            </Stack>
          </Paper>
        ))}
      </Stack>
      <Snackbar open={cancel.isSuccess} autoHideDuration={2400} message="Order cancelled" />
      <ConfirmDialog
        open={Boolean(orderToCancel)}
        title="Cancel order?"
        description={
          orderToCancel
            ? `This will cancel order #${orderToCancel.id}. The backend determines whether cancellation is still allowed.`
            : ''
        }
        confirmLabel="Cancel order"
        confirming={cancel.isPending}
        onCancel={() => setOrderToCancel(null)}
        onConfirm={() => {
          if (!orderToCancel) return;
          cancel.mutate(orderToCancel.id, { onSuccess: () => setOrderToCancel(null) });
        }}
      />
    </Container>
  );
}
