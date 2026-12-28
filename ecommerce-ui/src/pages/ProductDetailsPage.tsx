import AddShoppingCartIcon from '@mui/icons-material/AddShoppingCart';
import RemoveIcon from '@mui/icons-material/Remove';
import AddIcon from '@mui/icons-material/Add';
import {
  Alert,
  Box,
  Button,
  Chip,
  Container,
  IconButton,
  Paper,
  Skeleton,
  Snackbar,
  Stack,
  Typography
} from '@mui/material';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getApiErrorMessage } from '../api/client';
import { ErrorState } from '../components/common/PageState';
import { ProductImage } from '../components/product/ProductImage';
import { useCartMutations } from '../hooks/useCart';
import { useProduct } from '../hooks/useProducts';
import { useAuthStore } from '../store/authStore';
import { formatCurrency } from '../utils/format';

export function ProductDetailsPage() {
  const { id } = useParams();
  const productId = Number(id);
  const navigate = useNavigate();
  const authenticated = useAuthStore((state) => state.authenticated);
  const [quantity, setQuantity] = useState(1);
  const { data: product, isLoading, error, refetch } = useProduct(productId);
  const cartMutations = useCartMutations();

  function addToCart() {
    if (!authenticated) {
      navigate('/login', { state: { from: `/products/${productId}` } });
      return;
    }
    cartMutations.add.mutate({ productId, quantity });
  }

  if (!Number.isFinite(productId)) return <ErrorState message="Product not found." />;
  if (isLoading)
    return (
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
            gap: 4
          }}
        >
          <Skeleton variant="rounded" height={420} />
          <Stack spacing={2}>
            <Skeleton width="40%" />
            <Skeleton height={62} />
            <Skeleton width="35%" height={42} />
            <Skeleton height={88} />
            <Skeleton width="70%" height={52} />
          </Stack>
        </Box>
      </Container>
    );
  if (error)
    return <ErrorState message={getApiErrorMessage(error)} onRetry={() => void refetch()} />;
  if (!product) return <ErrorState message="Product not found." />;

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Paper
        variant="outlined"
        sx={{
          p: { xs: 2, md: 3 },
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
          gap: 4,
          alignItems: 'center'
        }}
      >
        <Box
          sx={{
            overflow: 'hidden',
            borderRadius: 2,
            animation: 'scaleIn 260ms ease both'
          }}
        >
          <ProductImage product={product} rounded />
        </Box>
        <Stack spacing={2} sx={{ animation: 'slideUp 240ms ease 70ms both' }}>
          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
            <Chip label={product.category} />
            <Chip variant="outlined" label={product.brand} />
          </Stack>
          <Typography variant="h1">{product.name}</Typography>
          <Typography variant="h4" color="primary.main">
            {formatCurrency(product.price)}
          </Typography>
          <Typography color="text.secondary">
            {product.description || 'No description available.'}
          </Typography>
          <Alert severity={product.inStock ? 'success' : 'error'}>
            {product.inStock ? `${product.availableStock} available` : 'Out of stock'}
          </Alert>
          <Stack
            direction="row"
            spacing={1}
            alignItems="center"
            aria-label="Choose quantity"
            sx={{
              width: 'fit-content',
              border: 1,
              borderColor: 'divider',
              borderRadius: 2,
              p: 0.5
            }}
          >
            <IconButton
              aria-label="Decrease quantity"
              onClick={() => setQuantity((value) => Math.max(1, value - 1))}
            >
              <RemoveIcon />
            </IconButton>
            <Typography aria-live="polite" minWidth={32} textAlign="center">
              {quantity}
            </Typography>
            <IconButton
              aria-label="Increase quantity"
              disabled={quantity >= product.availableStock}
              onClick={() => setQuantity((value) => value + 1)}
            >
              <AddIcon />
            </IconButton>
          </Stack>
          <Button
            variant="contained"
            size="large"
            startIcon={<AddShoppingCartIcon />}
            disabled={!product.inStock || cartMutations.add.isPending}
            onClick={addToCart}
          >
            {cartMutations.add.isPending ? 'Adding...' : 'Add to cart'}
          </Button>
          {cartMutations.add.error ? (
            <ErrorState message={getApiErrorMessage(cartMutations.add.error)} />
          ) : null}
          <Snackbar
            open={cartMutations.add.isSuccess}
            autoHideDuration={2400}
            message="Added to cart"
          />
        </Stack>
      </Paper>
    </Container>
  );
}
