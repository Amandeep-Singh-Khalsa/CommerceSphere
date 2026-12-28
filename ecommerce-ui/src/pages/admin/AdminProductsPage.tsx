import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import { Button, Container, IconButton, Paper, Snackbar, Stack, Typography } from '@mui/material';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { getApiErrorMessage } from '../../api/client';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { ErrorState, LoadingState } from '../../components/common/PageState';
import { useProductMutations, useProducts } from '../../hooks/useProducts';
import { Product } from '../../types/product';
import { formatCurrency } from '../../utils/format';

export function AdminProductsPage() {
  const { data, isLoading, error, refetch } = useProducts({ page: 0, size: 100 });
  const mutations = useProductMutations();
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);

  if (isLoading) return <LoadingState label="Loading products" />;
  if (error)
    return <ErrorState message={getApiErrorMessage(error)} onRetry={() => void refetch()} />;

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Stack spacing={3}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" gap={2}>
          <Typography variant="h1">Admin Products</Typography>
          <Button
            component={Link}
            to="/admin/products/new"
            variant="contained"
            startIcon={<AddIcon />}
          >
            New product
          </Button>
        </Stack>
        {mutations.remove.error ? (
          <ErrorState message={getApiErrorMessage(mutations.remove.error)} />
        ) : null}
        <Stack spacing={2}>
          {data?.content.map((product, index) => (
            <Paper
              key={product.id}
              variant="outlined"
              sx={{
                p: 2,
                animation: `slideUp 200ms ease ${index * 30}ms both`,
                transition: 'background-color 160ms ease, border-color 160ms ease',
                '&:hover': {
                  bgcolor: 'rgba(31, 95, 91, 0.035)',
                  borderColor: 'rgba(31, 95, 91, 0.24)'
                }
              }}
            >
              <Stack
                direction={{ xs: 'column', sm: 'row' }}
                spacing={2}
                alignItems={{ sm: 'center' }}
              >
                <Stack sx={{ flex: 1 }}>
                  <Typography variant="h3">{product.name}</Typography>
                  <Typography color="text.secondary">
                    {product.brand} | {product.category} | {formatCurrency(product.price)}
                  </Typography>
                </Stack>
                <Typography>{product.availableStock} in stock</Typography>
                <IconButton
                  component={Link}
                  to={`/admin/products/${product.id}/edit`}
                  aria-label={`Edit ${product.name}`}
                >
                  <EditIcon />
                </IconButton>
                <IconButton
                  color="error"
                  aria-label={`Delete ${product.name}`}
                  onClick={() => setProductToDelete(product)}
                >
                  <DeleteIcon />
                </IconButton>
              </Stack>
            </Paper>
          ))}
        </Stack>
      </Stack>
      <Snackbar
        open={mutations.remove.isSuccess}
        autoHideDuration={2400}
        message="Product deleted"
      />
      <ConfirmDialog
        open={Boolean(productToDelete)}
        title="Delete product?"
        description={
          productToDelete
            ? `Are you sure you want to delete ${productToDelete.name}? This cannot be undone.`
            : ''
        }
        confirmLabel="Delete product"
        confirming={mutations.remove.isPending}
        onCancel={() => setProductToDelete(null)}
        onConfirm={() => {
          if (!productToDelete) return;
          mutations.remove.mutate(productToDelete.id, {
            onSuccess: () => setProductToDelete(null)
          });
        }}
      />
    </Container>
  );
}
