import AddShoppingCartIcon from '@mui/icons-material/AddShoppingCart';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import BoltIcon from '@mui/icons-material/Bolt';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import HeadphonesIcon from '@mui/icons-material/Headphones';
import Inventory2Icon from '@mui/icons-material/Inventory2';
import LaptopMacIcon from '@mui/icons-material/LaptopMac';
import LockIcon from '@mui/icons-material/Lock';
import PhoneIphoneIcon from '@mui/icons-material/PhoneIphone';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import SearchIcon from '@mui/icons-material/Search';
import ShoppingBagIcon from '@mui/icons-material/ShoppingBag';
import ShoppingCartCheckoutIcon from '@mui/icons-material/ShoppingCartCheckout';
import {
  Alert,
  Box,
  Button,
  Chip,
  Container,
  Grid2,
  InputAdornment,
  Paper,
  Snackbar,
  Stack,
  TextField,
  Typography
} from '@mui/material';
import { FormEvent, ReactNode, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { SectionHeader } from '../components/common/SectionHeader';
import { SlideUp } from '../components/motion/SlideUp';
import { ProductCard } from '../components/product/ProductCard';
import { ProductImage } from '../components/product/ProductImage';
import { useCartMutations } from '../hooks/useCart';
import { useProducts } from '../hooks/useProducts';
import { useAuthStore } from '../store/authStore';

function categoryIcon(category: string) {
  const value = category.toLowerCase();
  if (value.includes('phone')) return <PhoneIphoneIcon fontSize="large" />;
  if (value.includes('laptop')) return <LaptopMacIcon fontSize="large" />;
  if (value.includes('audio') || value.includes('headphone'))
    return <HeadphonesIcon fontSize="large" />;
  return <ShoppingBagIcon fontSize="large" />;
}

function CapabilityCard({ icon, title, text }: { icon: ReactNode; title: string; text: string }) {
  return (
    <Paper variant="outlined" sx={{ p: 2.5, height: '100%' }}>
      <Stack spacing={1}>
        <Box sx={{ color: 'primary.main' }}>{icon}</Box>
        <Typography variant="h3">{title}</Typography>
        <Typography color="text.secondary">{text}</Typography>
      </Stack>
    </Paper>
  );
}

export function HomePage() {
  const navigate = useNavigate();
  const authenticated = useAuthStore((state) => state.authenticated);
  const { data: exploreData } = useProducts({ page: 0, size: 4 });
  const { data: catalogData } = useProducts({ page: 0, size: 100 });
  const cartMutations = useCartMutations();
  const [searchQuery, setSearchQuery] = useState('');
  const [addingProductId, setAddingProductId] = useState<number | null>(null);
  const [addedProductId, setAddedProductId] = useState<number | null>(null);
  const [toast, setToast] = useState<{ message: string; severity: 'success' | 'error' } | null>(
    null
  );

  const exploreProducts = exploreData?.content ?? [];
  const catalogProducts = catalogData?.content ?? exploreProducts;
  const heroProduct = exploreProducts[0];
  const categories = useMemo(
    () =>
      Array.from(
        catalogProducts.reduce((map, product) => {
          map.set(product.category, (map.get(product.category) ?? 0) + 1);
          return map;
        }, new Map<string, number>())
      ),
    [catalogProducts]
  );

  function handleSearch(event: FormEvent) {
    event.preventDefault();
    const params = new URLSearchParams();
    if (searchQuery.trim()) params.set('q', searchQuery.trim());
    navigate(`/search?${params.toString()}`);
  }

  function handleAddToCart(productId: number) {
    if (!authenticated) {
      navigate('/login');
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
    <>
      <Box
        sx={{
          bgcolor: 'primary.main',
          color: 'primary.contrastText',
          py: { xs: 6, md: 9 },
          overflow: 'hidden'
        }}
      >
        <Container maxWidth="lg">
          <Grid2 container spacing={5} alignItems="center">
            <Grid2 size={{ xs: 12, md: 6 }}>
              <Stack spacing={3}>
                <SlideUp>
                  <Typography variant="overline" sx={{ opacity: 0.82 }}>
                    Modern shopping, powered by your microservices
                  </Typography>
                </SlideUp>
                <SlideUp delay={45}>
                  <Typography variant="h1">
                    Discover products you will actually want to use.
                  </Typography>
                </SlideUp>
                <SlideUp delay={90}>
                  <Typography variant="h5" sx={{ lineHeight: 1.5, maxWidth: 620, opacity: 0.86 }}>
                    Browse live catalog data, search quickly, manage your cart, and check out
                    through a single gateway-backed experience.
                  </Typography>
                </SlideUp>
                <SlideUp delay={135}>
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                    <Button
                      variant="contained"
                      color="secondary"
                      size="large"
                      component={Link}
                      to="/products"
                      startIcon={<ShoppingBagIcon />}
                    >
                      Explore products
                    </Button>
                    <Button
                      variant="outlined"
                      color="inherit"
                      size="large"
                      component={Link}
                      to="/search"
                      startIcon={<SearchIcon />}
                    >
                      Search catalog
                    </Button>
                  </Stack>
                </SlideUp>
              </Stack>
            </Grid2>
            {heroProduct ? (
              <Grid2 size={{ xs: 12, md: 6 }}>
                <Box sx={{ position: 'relative', animation: 'scaleIn 320ms ease both' }}>
                  <Paper
                    variant="outlined"
                    sx={{
                      overflow: 'hidden',
                      borderColor: 'rgba(255,255,255,0.28)',
                      bgcolor: 'rgba(255,255,255,0.92)'
                    }}
                  >
                    <ProductImage product={heroProduct} />
                  </Paper>
                  <Stack
                    direction="row"
                    spacing={1}
                    flexWrap="wrap"
                    useFlexGap
                    sx={{ position: 'absolute', left: 16, right: 16, bottom: 16 }}
                  >
                    <Chip icon={<CheckCircleIcon />} label="In stock" color="success" />
                    <Chip icon={<ShoppingCartCheckoutIcon />} label="Fast checkout" />
                  </Stack>
                </Box>
              </Grid2>
            ) : null}
          </Grid2>
        </Container>
      </Box>

      <Box sx={{ bgcolor: 'background.paper', borderBottom: 1, borderColor: 'divider' }}>
        <Container maxWidth="lg" sx={{ py: 2 }}>
          <Grid2 container spacing={1.5}>
            {[
              { icon: <BoltIcon />, title: 'Fast Search', text: 'Full-text catalog search' },
              {
                icon: <Inventory2Icon />,
                title: 'Live Stock',
                text: 'Availability from inventory'
              },
              { icon: <LockIcon />, title: 'Secure Auth', text: 'JWT protected accounts' },
              {
                icon: <ShoppingCartCheckoutIcon />,
                title: 'Simple Checkout',
                text: 'Cart to order flow'
              }
            ].map((item) => (
              <Grid2 key={item.title} size={{ xs: 6, md: 3 }}>
                <Stack direction="row" spacing={1.25} alignItems="center" sx={{ minHeight: 56 }}>
                  <Box sx={{ color: 'secondary.main', display: 'flex' }}>{item.icon}</Box>
                  <Box>
                    <Typography variant="subtitle2" fontWeight={850}>
                      {item.title}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {item.text}
                    </Typography>
                  </Box>
                </Stack>
              </Grid2>
            ))}
          </Grid2>
        </Container>
      </Box>

      <Container maxWidth="lg" sx={{ py: { xs: 5, md: 7 } }}>
        <Stack spacing={{ xs: 6, md: 8 }}>
          <Stack spacing={2}>
            <SectionHeader
              eyebrow="Browse faster"
              title="Shop by category"
              description="Categories are derived from products returned by the backend catalog."
            />
            <Grid2 container spacing={2}>
              {categories.map(([category, count], index) => (
                <Grid2
                  key={category}
                  size={{ xs: 12, sm: 6, md: 4 }}
                  sx={{ animation: `slideUp 220ms ease ${index * 45}ms both` }}
                >
                  <Paper
                    component={Link}
                    to={`/products?category=${encodeURIComponent(category)}`}
                    variant="outlined"
                    sx={{
                      display: 'block',
                      p: 2.5,
                      height: '100%',
                      transition:
                        'transform 180ms ease, box-shadow 180ms ease, border-color 180ms ease',
                      '&:hover': {
                        transform: { md: 'translateY(-4px)' },
                        boxShadow: { md: '0 14px 30px rgba(15, 23, 42, 0.1)' },
                        borderColor: 'rgba(31, 95, 91, 0.28)'
                      },
                      '&:hover .category-icon': {
                        transform: { md: 'scale(1.03)' }
                      }
                    }}
                  >
                    <Stack spacing={1.5}>
                      <Box
                        className="category-icon"
                        sx={{
                          color: 'primary.main',
                          display: 'flex',
                          transition: 'transform 180ms ease'
                        }}
                      >
                        {categoryIcon(category)}
                      </Box>
                      <Box>
                        <Typography variant="h3">{category}</Typography>
                        <Typography color="text.secondary">
                          {count} {count === 1 ? 'product' : 'products'}
                        </Typography>
                      </Box>
                    </Stack>
                  </Paper>
                </Grid2>
              ))}
            </Grid2>
          </Stack>

          <Stack spacing={3}>
            <SectionHeader
              eyebrow="Explore products"
              title="From the live catalog"
              description="Products, prices, and stock states come from the gateway-backed product APIs."
              action={
                <Button component={Link} to="/products" endIcon={<ArrowForwardIcon />}>
                  View all
                </Button>
              }
            />
            <Grid2 container spacing={2}>
              {exploreProducts.map((product, index) => (
                <Grid2
                  key={product.id}
                  size={{ xs: 12, sm: 6, md: 3 }}
                  sx={{ animation: `slideUp 220ms ease ${index * 45}ms both` }}
                >
                  <ProductCard
                    product={product}
                    onAddToCart={handleAddToCart}
                    adding={cartMutations.add.isPending && addingProductId === product.id}
                    added={addedProductId === product.id}
                  />
                </Grid2>
              ))}
            </Grid2>
          </Stack>

          <Box
            sx={{
              bgcolor: 'primary.dark',
              color: 'primary.contrastText',
              px: { xs: 2.5, md: 5 },
              py: { xs: 4, md: 5 },
              borderRadius: 2
            }}
          >
            <Grid2 container spacing={3} alignItems="center">
              <Grid2 size={{ xs: 12, md: 5 }}>
                <Typography variant="overline" sx={{ opacity: 0.8 }}>
                  Find it faster
                </Typography>
                <Typography variant="h2">Search across the catalog.</Typography>
                <Typography sx={{ mt: 1, opacity: 0.82 }}>
                  Use backend search with category, brand, and price filters when you need a more
                  precise product match.
                </Typography>
              </Grid2>
              <Grid2 size={{ xs: 12, md: 7 }}>
                <Box component="form" onSubmit={handleSearch}>
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                    <TextField
                      fullWidth
                      placeholder="Search products..."
                      value={searchQuery}
                      onChange={(event) => setSearchQuery(event.target.value)}
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <SearchIcon />
                          </InputAdornment>
                        )
                      }}
                    />
                    <Button
                      type="submit"
                      variant="contained"
                      color="secondary"
                      size="large"
                      endIcon={<ArrowForwardIcon />}
                    >
                      Search
                    </Button>
                  </Stack>
                </Box>
              </Grid2>
            </Grid2>
          </Box>

          <Stack spacing={3}>
            <SectionHeader
              eyebrow="How it works"
              title="A simple path from discovery to order"
              description="The UI follows the backend workflow: browse or search, add to cart, then check out."
            />
            <Grid2 container spacing={2}>
              {[
                {
                  icon: <SearchIcon />,
                  step: '01',
                  title: 'Discover',
                  text: 'Browse products or search the catalog.'
                },
                {
                  icon: <AddShoppingCartIcon />,
                  step: '02',
                  title: 'Add',
                  text: 'Build a cart using live stock state.'
                },
                {
                  icon: <ReceiptLongIcon />,
                  step: '03',
                  title: 'Checkout',
                  text: 'Place an order through the gateway.'
                }
              ].map((item, index) => (
                <Grid2
                  key={item.step}
                  size={{ xs: 12, md: 4 }}
                  sx={{ animation: `slideUp 220ms ease ${index * 55}ms both` }}
                >
                  <Paper variant="outlined" sx={{ p: 2.5, height: '100%' }}>
                    <Stack spacing={1.5}>
                      <Stack direction="row" spacing={1.25} alignItems="center">
                        <Chip label={item.step} color="primary" />
                        <Box sx={{ color: 'secondary.main', display: 'flex' }}>{item.icon}</Box>
                      </Stack>
                      <Typography variant="h3">{item.title}</Typography>
                      <Typography color="text.secondary">{item.text}</Typography>
                    </Stack>
                  </Paper>
                </Grid2>
              ))}
            </Grid2>
          </Stack>

          <Stack spacing={3}>
            <SectionHeader
              eyebrow="Why Commerce"
              title="Built around real buying tasks"
              description="The experience stays focused on capabilities your backend already supports."
            />
            <Grid2 container spacing={2}>
              <Grid2 size={{ xs: 12, sm: 6, md: 3 }}>
                <CapabilityCard
                  icon={<BoltIcon />}
                  title="Fast discovery"
                  text="Catalog browsing and search stay close at hand."
                />
              </Grid2>
              <Grid2 size={{ xs: 12, sm: 6, md: 3 }}>
                <CapabilityCard
                  icon={<Inventory2Icon />}
                  title="Live stock"
                  text="Availability is visible before checkout."
                />
              </Grid2>
              <Grid2 size={{ xs: 12, sm: 6, md: 3 }}>
                <CapabilityCard
                  icon={<LockIcon />}
                  title="Secure actions"
                  text="Cart, checkout, and orders require authentication."
                />
              </Grid2>
              <Grid2 size={{ xs: 12, sm: 6, md: 3 }}>
                <CapabilityCard
                  icon={<ShoppingCartCheckoutIcon />}
                  title="Order flow"
                  text="Checkout creates orders from the backend cart."
                />
              </Grid2>
            </Grid2>
          </Stack>

          <Box sx={{ textAlign: 'center', py: { xs: 4, md: 5 } }}>
            <Stack spacing={2} alignItems="center">
              <Typography variant="h2">Ready to explore?</Typography>
              <Typography color="text.secondary" sx={{ maxWidth: 520 }}>
                Find products, confirm stock, and move from cart to order without leaving the
                gateway-backed experience.
              </Typography>
              <Button
                variant="contained"
                size="large"
                component={Link}
                to="/products"
                endIcon={<ArrowForwardIcon />}
              >
                Explore products
              </Button>
            </Stack>
          </Box>
        </Stack>
      </Container>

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
    </>
  );
}
