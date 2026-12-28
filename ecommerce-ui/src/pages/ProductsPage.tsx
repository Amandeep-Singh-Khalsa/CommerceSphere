import FilterAltIcon from '@mui/icons-material/FilterAlt';
import {
  Alert,
  Box,
  Button,
  Container,
  Grid2,
  MenuItem,
  Pagination,
  Paper,
  Snackbar,
  Stack,
  TextField
} from '@mui/material';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { getApiErrorMessage } from '../api/client';
import { EmptyState, ErrorState, ProductGridSkeleton } from '../components/common/PageState';
import { SectionHeader } from '../components/common/SectionHeader';
import { ProductCard } from '../components/product/ProductCard';
import { useCartMutations } from '../hooks/useCart';
import { useProducts } from '../hooks/useProducts';
import { useAuthStore } from '../store/authStore';

export function ProductsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const authenticated = useAuthStore((state) => state.authenticated);
  const page = Number(searchParams.get('page') ?? 0);
  const [filters, setFilters] = useState({
    search: searchParams.get('search') ?? '',
    category: searchParams.get('category') ?? '',
    brand: searchParams.get('brand') ?? ''
  });
  const [addingProductId, setAddingProductId] = useState<number | null>(null);
  const [addedProductId, setAddedProductId] = useState<number | null>(null);
  const [toast, setToast] = useState<{ message: string; severity: 'success' | 'error' } | null>(
    null
  );
  const { data, isLoading, error, refetch } = useProducts({
    page,
    size: 12,
    search: filters.search || undefined,
    category: filters.category || undefined,
    brand: filters.brand || undefined
  });
  const { data: filterData } = useProducts({ page: 0, size: 100 });
  const cartMutations = useCartMutations();

  const categories = useMemo(
    () => Array.from(new Set(filterData?.content.map((product) => product.category) ?? [])),
    [filterData]
  );
  const brands = useMemo(
    () => Array.from(new Set(filterData?.content.map((product) => product.brand) ?? [])),
    [filterData]
  );

  useEffect(() => {
    setFilters({
      search: searchParams.get('search') ?? '',
      category: searchParams.get('category') ?? '',
      brand: searchParams.get('brand') ?? ''
    });
  }, [searchParams]);

  function submitFilters(event: FormEvent) {
    event.preventDefault();
    const next = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value.trim()) next.set(key, value.trim());
    });
    next.set('page', '0');
    setSearchParams(next);
  }

  function addToCart(productId: number) {
    if (!authenticated) {
      navigate('/login', { state: { from: '/products' } });
      return;
    }
    setAddingProductId(productId);
    cartMutations.add.mutate(
      { productId, quantity: 1 },
      {
        onSuccess: () => {
          setAddedProductId(productId);
          setToast({ message: 'Added to cart', severity: 'success' });
          window.setTimeout(() => setAddedProductId(null), 1200);
        },
        onError: () => setToast({ message: 'Could not add this product', severity: 'error' }),
        onSettled: () => setAddingProductId(null)
      }
    );
  }

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Stack spacing={3.5}>
        <SectionHeader
          eyebrow="Catalog"
          title="Products"
          description="Browse live products from the backend catalog with stock-aware actions."
        />
        <Paper variant="outlined" sx={{ p: 2.5 }}>
          <Box component="form" onSubmit={submitFilters}>
            <Grid2 container spacing={2}>
              <Grid2 size={{ xs: 12, md: 6 }}>
                <TextField
                  fullWidth
                  label="Search catalog"
                  value={filters.search}
                  onChange={(event) =>
                    setFilters((value) => ({ ...value, search: event.target.value }))
                  }
                />
              </Grid2>
              <Grid2 size={{ xs: 12, sm: 6, md: 2 }}>
                <TextField
                  select
                  fullWidth
                  label="Category"
                  value={filters.category}
                  onChange={(event) =>
                    setFilters((value) => ({ ...value, category: event.target.value }))
                  }
                >
                  <MenuItem value="">All</MenuItem>
                  {categories.map((category) => (
                    <MenuItem key={category} value={category}>
                      {category}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid2>
              <Grid2 size={{ xs: 12, sm: 6, md: 2 }}>
                <TextField
                  select
                  fullWidth
                  label="Brand"
                  value={filters.brand}
                  onChange={(event) =>
                    setFilters((value) => ({ ...value, brand: event.target.value }))
                  }
                >
                  <MenuItem value="">All</MenuItem>
                  {brands.map((brand) => (
                    <MenuItem key={brand} value={brand}>
                      {brand}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid2>
              <Grid2 size={{ xs: 12, md: 2 }}>
                <Button fullWidth type="submit" variant="contained" startIcon={<FilterAltIcon />}>
                  Apply
                </Button>
              </Grid2>
            </Grid2>
          </Box>
        </Paper>

        {isLoading ? <ProductGridSkeleton /> : null}
        {error ? (
          <ErrorState message={getApiErrorMessage(error)} onRetry={() => void refetch()} />
        ) : null}
        {data && data.content.length === 0 ? (
          <EmptyState
            title="No products found"
            description="Try another keyword, category, or brand."
          />
        ) : null}
        <Grid2 container spacing={2}>
          {data?.content.map((product, index) => (
            <Grid2
              key={product.id}
              size={{ xs: 6, sm: 6, md: 4 }}
              sx={{ animation: `slideUp 220ms ease ${Math.min(index, 8) * 30}ms both` }}
            >
              <ProductCard
                product={product}
                onAddToCart={addToCart}
                adding={cartMutations.add.isPending && addingProductId === product.id}
                added={addedProductId === product.id}
              />
            </Grid2>
          ))}
        </Grid2>
        {data && data.totalPages > 1 ? (
          <Pagination
            count={data.totalPages}
            page={page + 1}
            onChange={(_event, value) => {
              const next = new URLSearchParams(searchParams);
              next.set('page', String(value - 1));
              setSearchParams(next);
            }}
          />
        ) : null}
        <Snackbar
          open={Boolean(toast)}
          autoHideDuration={3000}
          onClose={() => setToast(null)}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        >
          {toast ? (
            <Alert severity={toast.severity} onClose={() => setToast(null)}>
              {toast.message}
            </Alert>
          ) : undefined}
        </Snackbar>
      </Stack>
    </Container>
  );
}
