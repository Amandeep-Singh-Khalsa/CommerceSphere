import AddShoppingCartIcon from '@mui/icons-material/AddShoppingCart';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import VisibilityIcon from '@mui/icons-material/Visibility';
import {
  Button,
  Card,
  CardActions,
  CardContent,
  Chip,
  Stack,
  Tooltip,
  Typography
} from '@mui/material';
import { Link } from 'react-router-dom';
import { Product, ProductSearchResult } from '../../types/product';
import { formatCurrency } from '../../utils/format';
import { ProductImage } from './ProductImage';

function hasStock(product: Product | ProductSearchResult): product is Product {
  return 'inStock' in product;
}

export function ProductCard({
  product,
  onAddToCart,
  adding,
  added
}: {
  product: Product | ProductSearchResult;
  onAddToCart?: (productId: number) => void;
  adding?: boolean;
  added?: boolean;
}) {
  const stockKnown = hasStock(product);
  const inStock = stockKnown ? product.inStock : true;

  return (
    <Card
      variant="outlined"
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        transition: 'transform 180ms ease, box-shadow 180ms ease, border-color 180ms ease',
        '&:hover': {
          transform: { xs: 'none', md: 'translateY(-4px)' },
          boxShadow: { md: '0 16px 34px rgba(15, 23, 42, 0.12)' },
          borderColor: 'rgba(31, 95, 91, 0.28)'
        },
        '&:hover img': {
          transform: { md: 'scale(1.035)' }
        }
      }}
    >
      <ProductImage product={product} />
      <CardContent
        sx={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          gap: 1.25,
          p: { xs: 1.5, sm: 2 }
        }}
      >
        <Stack spacing={1.2} height="100%">
          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
            <Chip size="small" label={product.category} sx={{ fontWeight: 700 }} />
            <Chip size="small" variant="outlined" label={product.brand} />
          </Stack>
          <Typography variant="h3" component="h2" sx={{ fontSize: { xs: '1rem', sm: '1.35rem' } }}>
            {product.name}
          </Typography>
          <Typography
            color="text.secondary"
            sx={{
              minHeight: { xs: 40, sm: 48 },
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden'
            }}
          >
            {product.description || 'No description available.'}
          </Typography>
          <Stack direction="row" justifyContent="space-between" alignItems="center" mt="auto">
            <Typography variant="h6" color="primary.main" fontWeight={850}>
              {formatCurrency(product.price)}
            </Typography>
            {stockKnown ? (
              <Chip
                size="small"
                color={inStock ? 'success' : 'error'}
                variant={inStock ? 'outlined' : 'filled'}
                label={inStock ? `${product.availableStock} in stock` : 'Out of stock'}
              />
            ) : null}
          </Stack>
        </Stack>
      </CardContent>
      <CardActions
        sx={{
          p: { xs: 1.5, sm: 2 },
          pt: 0,
          flexDirection: { xs: 'column', sm: 'row' },
          alignItems: 'stretch',
          gap: 1,
          '& > :not(style) ~ :not(style)': { ml: 0 }
        }}
      >
        <Tooltip title="View details">
          <Button startIcon={<VisibilityIcon />} component={Link} to={`/products/${product.id}`}>
            Details
          </Button>
        </Tooltip>
        {onAddToCart ? (
          <Tooltip title="Add to cart">
            <span>
              <Button
                variant="contained"
                color={added ? 'success' : 'primary'}
                startIcon={added ? <CheckCircleIcon /> : <AddShoppingCartIcon />}
                disabled={!inStock || adding || added}
                onClick={() => onAddToCart(product.id)}
              >
                {added ? 'Added' : adding ? 'Adding...' : 'Add to cart'}
              </Button>
            </span>
          </Tooltip>
        ) : null}
      </CardActions>
    </Card>
  );
}
