import SaveIcon from '@mui/icons-material/Save';
import {
  Box,
  Button,
  Container,
  Grid2,
  MenuItem,
  Paper,
  Snackbar,
  Stack,
  TextField,
  Typography
} from '@mui/material';
import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { getApiErrorMessage } from '../../api/client';
import { ErrorState, LoadingState } from '../../components/common/PageState';
import { useInventoryMutations, useStock } from '../../hooks/useInventory';
import { useProducts } from '../../hooks/useProducts';

const schema = z.object({
  quantity: z.coerce.number().int().min(0, 'Stock cannot be negative.')
});

type InventoryForm = z.infer<typeof schema>;

export function AdminInventoryPage() {
  const { data: products, isLoading, error, refetch } = useProducts({ page: 0, size: 100 });
  const [selectedProductId, setSelectedProductId] = useState<number | null>(null);
  const { data: stock, error: stockError } = useStock(selectedProductId);
  const mutations = useInventoryMutations();
  const form = useForm<InventoryForm>({
    resolver: zodResolver(schema),
    defaultValues: { quantity: 0 }
  });

  useEffect(() => {
    if (!selectedProductId && products?.content[0]) {
      setSelectedProductId(products.content[0].id);
    }
  }, [products, selectedProductId]);

  useEffect(() => {
    if (stock) form.reset({ quantity: stock.quantity });
  }, [form, stock]);

  function submit(values: InventoryForm) {
    if (selectedProductId !== null) {
      mutations.update.mutate({ productId: selectedProductId, quantity: values.quantity });
    }
  }

  if (isLoading) return <LoadingState label="Loading inventory" />;
  if (error)
    return <ErrorState message={getApiErrorMessage(error)} onRetry={() => void refetch()} />;

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <Stack spacing={3}>
        <Typography variant="h1">Inventory</Typography>
        {stockError ? <ErrorState message={getApiErrorMessage(stockError)} /> : null}
        {mutations.update.error ? (
          <ErrorState message={getApiErrorMessage(mutations.update.error)} />
        ) : null}
        <Snackbar
          open={mutations.update.isSuccess}
          autoHideDuration={2400}
          message="Stock updated"
        />
        <Paper variant="outlined" sx={{ p: 3 }}>
          <Box component="form" onSubmit={form.handleSubmit(submit)}>
            <Stack spacing={3}>
              <Grid2 container spacing={2}>
                <Grid2 size={{ xs: 12, md: 8 }}>
                  <TextField
                    select
                    fullWidth
                    label="Product"
                    value={selectedProductId ?? ''}
                    onChange={(event) => setSelectedProductId(Number(event.target.value))}
                  >
                    {products?.content.map((product) => (
                      <MenuItem key={product.id} value={product.id}>
                        {product.name}
                      </MenuItem>
                    ))}
                  </TextField>
                </Grid2>
                <Grid2 size={{ xs: 12, md: 4 }}>
                  <TextField
                    label="New stock"
                    type="number"
                    fullWidth
                    inputProps={{ min: 0, step: '1' }}
                    {...form.register('quantity')}
                    error={Boolean(form.formState.errors.quantity)}
                    helperText={form.formState.errors.quantity?.message}
                  />
                </Grid2>
              </Grid2>
              <Typography color="text.secondary">
                Current backend stock: {stock ? stock.quantity : 'select a product'}
              </Typography>
              <Button
                type="submit"
                variant="contained"
                startIcon={<SaveIcon />}
                disabled={selectedProductId === null || mutations.update.isPending}
              >
                Update stock
              </Button>
            </Stack>
          </Box>
        </Paper>
      </Stack>
    </Container>
  );
}
