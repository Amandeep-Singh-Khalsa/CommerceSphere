import HomeIcon from '@mui/icons-material/Home';
import { Button, Container, Stack, Typography } from '@mui/material';
import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <Container maxWidth="md" sx={{ py: 8 }}>
      <Stack spacing={2} alignItems="flex-start">
        <Typography variant="h1">Page not found</Typography>
        <Typography color="text.secondary">The page you requested does not exist.</Typography>
        <Button variant="contained" component={Link} to="/" startIcon={<HomeIcon />}>
          Go home
        </Button>
      </Stack>
    </Container>
  );
}
