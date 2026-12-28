import SearchIcon from '@mui/icons-material/Search';
import { Box, Button, Container, Grid2, Paper, Stack, TextField } from '@mui/material';
import { FormEvent, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getApiErrorMessage } from '../api/client';
import { EmptyState, ErrorState, ProductGridSkeleton } from '../components/common/PageState';
import { SectionHeader } from '../components/common/SectionHeader';
import { ProductCard } from '../components/product/ProductCard';
import { useSearch } from '../hooks/useSearch';

export function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [form, setForm] = useState({
    q: searchParams.get('q') ?? '',
    category: searchParams.get('category') ?? '',
    brand: searchParams.get('brand') ?? '',
    minPrice: searchParams.get('minPrice') ?? '',
    maxPrice: searchParams.get('maxPrice') ?? ''
  });
  const params = {
    q: searchParams.get('q') || undefined,
    category: searchParams.get('category') || undefined,
    brand: searchParams.get('brand') || undefined,
    minPrice: searchParams.get('minPrice') ? Number(searchParams.get('minPrice')) : undefined,
    maxPrice: searchParams.get('maxPrice') ? Number(searchParams.get('maxPrice')) : undefined
  };
  const { data, isLoading, error, refetch, isFetching } = useSearch(params);

  function submit(event: FormEvent) {
    event.preventDefault();
    const next = new URLSearchParams();
    Object.entries(form).forEach(([key, value]) => {
      if (value.trim()) next.set(key, value.trim());
    });
    setSearchParams(next);
  }

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Stack spacing={3.5}>
        <SectionHeader
          eyebrow="Search"
          title="Find products quickly"
          description="Search uses the backend search endpoint, so results stay aligned with the catalog."
        />
        <Paper variant="outlined" sx={{ p: 2.5 }}>
          <Box component="form" onSubmit={submit}>
            <Grid2 container spacing={2}>
              {(['q', 'category', 'brand', 'minPrice', 'maxPrice'] as const).map((field) => (
                <Grid2
                  key={field}
                  size={{ xs: 12, sm: field === 'q' ? 12 : 6, md: field === 'q' ? 4 : 2 }}
                >
                  <TextField
                    fullWidth
                    label={field === 'q' ? 'Search products' : field}
                    type={field.includes('Price') ? 'number' : 'text'}
                    value={form[field]}
                    onChange={(event) =>
                      setForm((value) => ({ ...value, [field]: event.target.value }))
                    }
                  />
                </Grid2>
              ))}
              <Grid2 size={{ xs: 12, md: 2 }}>
                <Button fullWidth variant="contained" type="submit" startIcon={<SearchIcon />}>
                  Search
                </Button>
              </Grid2>
            </Grid2>
          </Box>
        </Paper>
        {isLoading || isFetching ? <ProductGridSkeleton /> : null}
        {error ? (
          <ErrorState message={getApiErrorMessage(error)} onRetry={() => void refetch()} />
        ) : null}
        {data && data.length === 0 ? (
          <EmptyState
            title="No products found"
            description="Try another search term or adjust the price range."
          />
        ) : null}
        <Grid2 container spacing={2}>
          {data?.map((product, index) => (
            <Grid2
              key={product.id}
              size={{ xs: 6, sm: 6, md: 4 }}
              sx={{ animation: `slideUp 220ms ease ${Math.min(index, 8) * 30}ms both` }}
            >
              <ProductCard product={product} />
            </Grid2>
          ))}
        </Grid2>
      </Stack>
    </Container>
  );
}
