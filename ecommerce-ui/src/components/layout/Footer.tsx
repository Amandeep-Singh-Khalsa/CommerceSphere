import { Box, Container, Grid2, Link as MuiLink, Stack, Typography } from '@mui/material';
import { Link } from 'react-router-dom';

const columns = [
  {
    title: 'Products',
    links: [
      { label: 'Catalog', to: '/products' },
      { label: 'Search', to: '/search' }
    ]
  },
  {
    title: 'Account',
    links: [
      { label: 'Login', to: '/login' },
      { label: 'Register', to: '/register' },
      { label: 'Orders', to: '/orders' }
    ]
  },
  {
    title: 'Platform',
    links: [
      { label: 'API Gateway', to: '/' },
      { label: 'Admin', to: '/admin' }
    ]
  }
];

export function Footer() {
  return (
    <Box
      component="footer"
      sx={{
        borderTop: 1,
        borderColor: 'divider',
        bgcolor: 'background.paper',
        py: { xs: 4, md: 5 },
        mt: 6
      }}
    >
      <Container maxWidth="lg">
        <Grid2 container spacing={3}>
          <Grid2 size={{ xs: 12, md: 5 }}>
            <Stack spacing={1}>
              <Typography variant="h3" color="primary.main">
                Commerce
              </Typography>
              <Typography color="text.secondary" sx={{ maxWidth: 360 }}>
                Modern shopping powered by a Spring Boot microservices backend and a React frontend.
              </Typography>
            </Stack>
          </Grid2>
          {columns.map((column) => (
            <Grid2 key={column.title} size={{ xs: 6, sm: 4, md: 2 }}>
              <Stack spacing={1}>
                <Typography variant="subtitle2" fontWeight={850}>
                  {column.title}
                </Typography>
                {column.links.map((link) => (
                  <MuiLink
                    key={link.label}
                    component={Link}
                    to={link.to}
                    color="text.secondary"
                    underline="hover"
                  >
                    {link.label}
                  </MuiLink>
                ))}
              </Stack>
            </Grid2>
          ))}
        </Grid2>
        <Box sx={{ borderTop: 1, borderColor: 'divider', mt: 3, pt: 2 }}>
          <Typography variant="body2" color="text.secondary">
            &copy; 2026 Commerce. Built with React, Spring Boot, and microservices.
          </Typography>
        </Box>
      </Container>
    </Box>
  );
}
