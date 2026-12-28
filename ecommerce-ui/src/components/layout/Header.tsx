import AccountCircleIcon from '@mui/icons-material/AccountCircle';
import LogoutIcon from '@mui/icons-material/Logout';
import SearchIcon from '@mui/icons-material/Search';
import ShoppingCartIcon from '@mui/icons-material/ShoppingCart';
import {
  AppBar,
  Badge,
  Box,
  Button,
  Container,
  Collapse,
  Divider,
  IconButton,
  Menu,
  MenuItem,
  Stack,
  TextField,
  Toolbar,
  Tooltip,
  Typography
} from '@mui/material';
import { FormEvent, MouseEvent, useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useCart } from '../../hooks/useCart';
import { useAuthStore } from '../../store/authStore';

export function Header() {
  const navigate = useNavigate();
  const location = useLocation();
  const [query, setQuery] = useState('');
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [elevated, setElevated] = useState(false);
  const [userMenuAnchor, setUserMenuAnchor] = useState<null | HTMLElement>(null);
  const authenticated = useAuthStore((state) => state.authenticated);
  const role = useAuthStore((state) => state.role);
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const { data: cart } = useCart(authenticated);
  const cartTotal = cart?.totalItems ?? 0;

  useEffect(() => {
    const updateElevation = () => setElevated(window.scrollY > 8);
    updateElevation();
    window.addEventListener('scroll', updateElevation, { passive: true });
    return () => window.removeEventListener('scroll', updateElevation);
  }, []);

  function handleSearch(event: FormEvent) {
    event.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    navigate(`/search?${params.toString()}`);
    setMobileSearchOpen(false);
  }

  function openUserMenu(event: MouseEvent<HTMLElement>) {
    setUserMenuAnchor(event.currentTarget);
  }

  function closeUserMenu() {
    setUserMenuAnchor(null);
  }

  function handleLogout() {
    closeUserMenu();
    logout();
    if (location.pathname.startsWith('/admin')) navigate('/products');
  }

  const navStyles = {
    position: 'relative',
    color: 'text.primary',
    '&.active': {
      color: 'primary.main'
    },
    '&::after': {
      content: '""',
      position: 'absolute',
      left: 10,
      right: 10,
      bottom: 4,
      height: 2,
      borderRadius: 999,
      bgcolor: 'primary.main',
      transform: 'scaleX(0)',
      transformOrigin: 'center',
      transition: 'transform 180ms ease'
    },
    '&.active::after, &:hover::after': {
      transform: 'scaleX(1)'
    }
  };

  return (
    <AppBar
      position="sticky"
      color="inherit"
      elevation={0}
      sx={{
        borderBottom: 1,
        borderColor: elevated ? 'transparent' : 'divider',
        boxShadow: elevated ? '0 10px 28px rgba(15, 23, 42, 0.08)' : 'none',
        backdropFilter: 'blur(14px)',
        bgcolor: 'rgba(255, 255, 255, 0.88)',
        animation: 'pageEnter 220ms ease both',
        transition: 'box-shadow 180ms ease, border-color 180ms ease'
      }}
    >
      <Container maxWidth="lg">
        <Toolbar disableGutters sx={{ gap: { xs: 0.75, sm: 2 }, py: 1 }}>
          <Typography
            component={Link}
            to="/"
            variant="h6"
            sx={{ fontWeight: 800, color: 'primary.main', whiteSpace: 'nowrap' }}
          >
            Commerce
          </Typography>
          <Box
            component="form"
            onSubmit={handleSearch}
            sx={{ flex: 1, display: { xs: 'none', sm: 'block' } }}
          >
            <TextField
              size="small"
              fullWidth
              label="Search products"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              InputProps={{
                endAdornment: (
                  <Tooltip title="Search">
                    <IconButton type="submit" aria-label="Search products">
                      <SearchIcon />
                    </IconButton>
                  </Tooltip>
                )
              }}
            />
          </Box>
          <Stack direction="row" spacing={{ xs: 0.25, sm: 1 }} alignItems="center">
            <Button
              component={NavLink}
              to="/products"
              sx={{ ...navStyles, display: { xs: 'none', sm: 'inline-flex' } }}
            >
              Products
            </Button>
            <Tooltip title="Search">
              <IconButton
                aria-label="Open search"
                sx={{ display: { xs: 'inline-flex', sm: 'none' } }}
                onClick={() => setMobileSearchOpen((value) => !value)}
              >
                <SearchIcon />
              </IconButton>
            </Tooltip>
            <Tooltip title="Cart">
              <IconButton component={Link} to="/cart" aria-label="Cart">
                <Badge
                  key={cartTotal}
                  badgeContent={cartTotal}
                  color="secondary"
                  sx={{ animation: cartTotal ? 'badgePop 180ms ease' : 'none' }}
                >
                  <ShoppingCartIcon />
                </Badge>
              </IconButton>
            </Tooltip>
            {authenticated ? (
              <>
                <Button
                  id="account-menu-button"
                  aria-controls={userMenuAnchor ? 'account-menu' : undefined}
                  aria-haspopup="menu"
                  aria-expanded={userMenuAnchor ? 'true' : undefined}
                  startIcon={<AccountCircleIcon />}
                  onClick={openUserMenu}
                  sx={{ display: { xs: 'none', md: 'inline-flex' }, maxWidth: 180 }}
                >
                  {role === 'ADMIN' ? 'Admin' : `Hi, ${user?.name?.split(' ')[0] ?? 'there'}`}
                </Button>
                <Tooltip title="Account">
                  <IconButton
                    id="account-menu-icon-button"
                    aria-label="Open account menu"
                    aria-controls={userMenuAnchor ? 'account-menu' : undefined}
                    aria-haspopup="menu"
                    aria-expanded={userMenuAnchor ? 'true' : undefined}
                    onClick={openUserMenu}
                    sx={{ display: { xs: 'inline-flex', md: 'none' } }}
                  >
                    <AccountCircleIcon />
                  </IconButton>
                </Tooltip>
                <Menu
                  id="account-menu"
                  anchorEl={userMenuAnchor}
                  open={Boolean(userMenuAnchor)}
                  onClose={closeUserMenu}
                  MenuListProps={{ 'aria-labelledby': 'account-menu-button' }}
                  slotProps={{
                    paper: {
                      sx: {
                        mt: 1,
                        minWidth: 210,
                        boxShadow: '0 16px 40px rgba(15, 23, 42, 0.14)'
                      }
                    }
                  }}
                >
                  {role === 'ADMIN' ? (
                    <>
                      <MenuItem component={Link} to="/admin" onClick={closeUserMenu}>
                        Admin Dashboard
                      </MenuItem>
                      <MenuItem component={Link} to="/admin/products" onClick={closeUserMenu}>
                        Products
                      </MenuItem>
                      <MenuItem component={Link} to="/admin/inventory" onClick={closeUserMenu}>
                        Inventory
                      </MenuItem>
                    </>
                  ) : (
                    <MenuItem component={Link} to="/orders" onClick={closeUserMenu}>
                      My Orders
                    </MenuItem>
                  )}
                  <Divider />
                  <MenuItem onClick={handleLogout}>
                    <LogoutIcon fontSize="small" sx={{ mr: 1 }} />
                    Logout
                  </MenuItem>
                </Menu>
              </>
            ) : (
              <Button
                variant="contained"
                component={Link}
                to="/login"
                sx={{ px: { xs: 1.5, sm: 2 } }}
              >
                Login
              </Button>
            )}
          </Stack>
        </Toolbar>
        <Collapse in={mobileSearchOpen}>
          <Box component="form" onSubmit={handleSearch} sx={{ pb: 1.5 }}>
            <TextField
              size="small"
              fullWidth
              label="Search products"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              InputProps={{
                endAdornment: (
                  <Tooltip title="Search">
                    <IconButton type="submit" aria-label="Search products">
                      <SearchIcon />
                    </IconButton>
                  </Tooltip>
                )
              }}
            />
          </Box>
        </Collapse>
      </Container>
    </AppBar>
  );
}
