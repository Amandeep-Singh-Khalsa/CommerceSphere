import SaveIcon from '@mui/icons-material/Save';
import { Alert, Box, Button, Container, Paper, Stack, TextField, Typography } from '@mui/material';
import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, useParams } from 'react-router-dom';
import { z } from 'zod';
import { getApiErrorMessage } from '../../api/client';
import { ErrorState, LoadingState } from '../../components/common/PageState';
import { useProduct, useProductMutations } from '../../hooks/useProducts';

const schema = z.object({
  name: z.string().min(1, 'Name is required.').max(150),
  description: z.string().max(2000).optional(),
  category: z.string().min(1, 'Category is required.'),
  brand: z.string().min(1, 'Brand is required.'),
  price: z.coerce.number().positive('Price must be greater than 0.'),
  initialStock: z.coerce.number().int().min(0, 'Stock cannot be negative.')
});

type ProductForm = z.infer<typeof schema>;

const defaults: ProductForm = {
  name: '',
  description: '',
  category: '',
  brand: '',
  price: 1,
  initialStock: 0
};

export function AdminProductFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const productId = id ? Number(id) : null;
  const isEdit = typeof productId === 'number' && Number.isFinite(productId);
  const { data: product, isLoading, error } = useProduct(productId ?? Number.NaN);
  const mutations = useProductMutations();
  const form = useForm<ProductForm>({ resolver: zodResolver(schema), defaultValues: defaults });

  useEffect(() => {
    if (product) {
      form.reset({
        name: product.name,
        description: product.description ?? '',
        category: product.category,
        brand: product.brand,
        price: product.price,
        initialStock: product.availableStock
      });
    }
  }, [form, product]);

  function submit(values: ProductForm) {
    const request = { ...values, description: values.description || null };
    if (isEdit && productId !== null) {
      mutations.update.mutate(
        { id: productId, request },
        { onSuccess: () => navigate('/admin/products') }
      );
    } else {
      mutations.create.mutate(request, { onSuccess: () => navigate('/admin/products') });
    }
  }

  if (isEdit && isLoading) return <LoadingState label="Loading product" />;
  if (isEdit && error) return <ErrorState message={getApiErrorMessage(error)} />;

  const mutationError = mutations.create.error ?? mutations.update.error;

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <Paper variant="outlined" sx={{ p: { xs: 3, sm: 4 } }}>
        <Stack spacing={3}>
          <Typography variant="h1">{isEdit ? 'Edit Product' : 'New Product'}</Typography>
          {mutationError ? (
            <Alert severity="error">{getApiErrorMessage(mutationError)}</Alert>
          ) : null}
          <Box component="form" onSubmit={form.handleSubmit(submit)}>
            <Stack spacing={2}>
              <TextField
                label="Name"
                {...form.register('name')}
                error={Boolean(form.formState.errors.name)}
                helperText={form.formState.errors.name?.message}
              />
              <TextField
                label="Description"
                multiline
                minRows={3}
                {...form.register('description')}
                error={Boolean(form.formState.errors.description)}
                helperText={form.formState.errors.description?.message}
              />
              <TextField
                label="Category"
                {...form.register('category')}
                error={Boolean(form.formState.errors.category)}
                helperText={form.formState.errors.category?.message}
              />
              <TextField
                label="Brand"
                {...form.register('brand')}
                error={Boolean(form.formState.errors.brand)}
                helperText={form.formState.errors.brand?.message}
              />
              <TextField
                label="Price"
                type="number"
                inputProps={{ min: 0, step: '0.01' }}
                {...form.register('price')}
                error={Boolean(form.formState.errors.price)}
                helperText={form.formState.errors.price?.message}
              />
              <TextField
                label="Initial stock"
                type="number"
                inputProps={{ min: 0, step: '1' }}
                {...form.register('initialStock')}
                error={Boolean(form.formState.errors.initialStock)}
                helperText={form.formState.errors.initialStock?.message}
              />
              <Button
                type="submit"
                variant="contained"
                startIcon={<SaveIcon />}
                disabled={mutations.create.isPending || mutations.update.isPending}
              >
                Save product
              </Button>
            </Stack>
          </Box>
        </Stack>
      </Paper>
    </Container>
  );
}
