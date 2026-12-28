import InventoryIcon from '@mui/icons-material/Inventory';
import StorefrontIcon from '@mui/icons-material/Storefront';
import { Button, Container, Grid2, Paper, Stack, Typography } from '@mui/material';
import { Link } from 'react-router-dom';
import { SectionHeader } from '../../components/common/SectionHeader';
import { useProducts } from '../../hooks/useProducts';

export function AdminDashboardPage() {
  const { data } = useProducts({ page: 0, size: 1 });
  const cards = [
    {
      icon: <StorefrontIcon color="primary" />,
      title: 'Products',
      value: `${data?.totalElements ?? 0} catalog items`,
      description: 'Create, edit, and remove products.',
      action: 'Manage products',
      to: '/admin/products'
    },
    {
      icon: <InventoryIcon color="primary" />,
      title: 'Inventory',
      value: 'Stock controls',
      description: 'Read and update backend inventory.',
      action: 'Manage inventory',
      to: '/admin/inventory'
    }
  ];

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Stack spacing={3}>
        <SectionHeader
          eyebrow="Admin"
          title="Operations dashboard"
          description="Manage the catalog and inventory through protected backend APIs."
        />
        <Grid2 container spacing={2}>
          {cards.map((card, index) => (
            <Grid2
              key={card.title}
              size={{ xs: 12, md: 6 }}
              sx={{ animation: `slideUp 220ms ease ${index * 45}ms both` }}
            >
              <Paper
                variant="outlined"
                sx={{
                  p: 3,
                  height: '100%',
                  transition: 'box-shadow 180ms ease, border-color 180ms ease',
                  '&:hover': {
                    boxShadow: '0 12px 30px rgba(15, 23, 42, 0.08)',
                    borderColor: 'rgba(31, 95, 91, 0.24)'
                  }
                }}
              >
                <Stack spacing={2}>
                  {card.icon}
                  <Stack spacing={0.5}>
                    <Typography variant="h3">{card.title}</Typography>
                    <Typography variant="h4">{card.value}</Typography>
                    <Typography color="text.secondary">{card.description}</Typography>
                  </Stack>
                  <Button component={Link} to={card.to} variant="contained">
                    {card.action}
                  </Button>
                </Stack>
              </Paper>
            </Grid2>
          ))}
        </Grid2>
      </Stack>
    </Container>
  );
}
