import {
  Alert,
  Button,
  CircularProgress,
  Grid2,
  Paper,
  Skeleton,
  Stack,
  Typography
} from '@mui/material';
import RefreshIcon from '@mui/icons-material/Refresh';
import ShoppingBagIcon from '@mui/icons-material/ShoppingBag';

export function LoadingState({ label = 'Loading' }: { label?: string }) {
  return (
    <Stack alignItems="center" justifyContent="center" minHeight={220} spacing={2}>
      <CircularProgress aria-label={label} />
      <Typography color="text.secondary">{label}</Typography>
    </Stack>
  );
}

export function EmptyState({
  title,
  description = 'Try adjusting your filters or continue browsing the catalog.',
  action
}: {
  title: string;
  description?: string;
  action?: { label: string; onClick: () => void };
}) {
  return (
    <Paper
      variant="outlined"
      sx={{
        py: 7,
        px: 3,
        textAlign: 'center',
        animation: 'slideUp 220ms ease both'
      }}
    >
      <ShoppingBagIcon color="primary" sx={{ fontSize: 42, mb: 1 }} />
      <Typography variant="h3" gutterBottom>
        {title}
      </Typography>
      <Typography color="text.secondary" sx={{ mb: action ? 3 : 0 }}>
        {description}
      </Typography>
      {action ? (
        <Button variant="contained" onClick={action.onClick}>
          {action.label}
        </Button>
      ) : null}
    </Paper>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <Alert
      severity="error"
      action={
        onRetry ? (
          <Button color="inherit" size="small" startIcon={<RefreshIcon />} onClick={onRetry}>
            Try again
          </Button>
        ) : undefined
      }
    >
      {message}
    </Alert>
  );
}

export function ProductGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <Grid2 container spacing={2} aria-label="Loading products">
      {Array.from({ length: count }, (_, index) => (
        <Grid2 key={index} size={{ xs: 6, sm: 6, md: 4 }}>
          <Paper variant="outlined" sx={{ overflow: 'hidden' }}>
            <Skeleton variant="rectangular" height={220} />
            <Stack spacing={1.2} sx={{ p: 2 }}>
              <Skeleton width="42%" />
              <Skeleton width="72%" height={34} />
              <Skeleton width="100%" />
              <Skeleton width="84%" />
              <Stack direction="row" justifyContent="space-between">
                <Skeleton width="32%" />
                <Skeleton width="30%" />
              </Stack>
            </Stack>
          </Paper>
        </Grid2>
      ))}
    </Grid2>
  );
}
