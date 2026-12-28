import { Box } from '@mui/material';
import { ErrorBoundary } from '../components/common/ErrorBoundary';
import { Footer } from '../components/layout/Footer';
import { Header } from '../components/layout/Header';
import { AppRouter } from './router';

export function App() {
  return (
    <ErrorBoundary>
      <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
        <Header />
        <Box component="main" sx={{ flex: 1 }}>
          <AppRouter />
        </Box>
        <Footer />
      </Box>
    </ErrorBoundary>
  );
}
