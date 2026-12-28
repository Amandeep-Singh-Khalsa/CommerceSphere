import LoginIcon from '@mui/icons-material/Login';
import {
  Alert,
  Box,
  Button,
  Container,
  Link as MuiLink,
  Paper,
  Stack,
  TextField,
  Typography
} from '@mui/material';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { login } from '../api/authApi';
import { getApiErrorMessage } from '../api/client';
import { useAuthStore } from '../store/authStore';

const schema = z.object({
  email: z.string().email('Enter a valid email.'),
  password: z.string().min(1, 'Password is required.')
});

type LoginForm = z.infer<typeof schema>;

function getReturnPath(state: unknown): string {
  if (typeof state === 'object' && state !== null && 'from' in state) {
    const value = (state as { from?: unknown }).from;
    if (typeof value === 'string') return value;
    if (typeof value === 'object' && value !== null && 'pathname' in value) {
      const pathname = (value as { pathname?: unknown }).pathname;
      if (typeof pathname === 'string') return pathname;
    }
  }
  return '/products';
}

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const setSession = useAuthStore((state) => state.setSession);
  const form = useForm<LoginForm>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '' }
  });
  const mutation = useMutation({
    mutationFn: login,
    onSuccess: (response) => {
      setSession(response);
      navigate(getReturnPath(location.state), { replace: true });
    }
  });

  return (
    <Container maxWidth="sm" sx={{ py: 6 }}>
      <Paper variant="outlined" sx={{ p: { xs: 3, sm: 4 } }}>
        <Stack spacing={3}>
          <Typography variant="h1">Login</Typography>
          {mutation.error ? (
            <Alert severity="error">{getApiErrorMessage(mutation.error)}</Alert>
          ) : null}
          <Box component="form" onSubmit={form.handleSubmit((values) => mutation.mutate(values))}>
            <Stack spacing={2}>
              <TextField
                label="Email"
                type="email"
                autoComplete="email"
                {...form.register('email')}
                error={Boolean(form.formState.errors.email)}
                helperText={form.formState.errors.email?.message}
              />
              <TextField
                label="Password"
                type="password"
                autoComplete="current-password"
                {...form.register('password')}
                error={Boolean(form.formState.errors.password)}
                helperText={form.formState.errors.password?.message}
              />
              <Button
                type="submit"
                variant="contained"
                startIcon={<LoginIcon />}
                disabled={mutation.isPending}
              >
                Login
              </Button>
            </Stack>
          </Box>
          <Typography>
            New here?{' '}
            <MuiLink component={Link} to="/register">
              Create an account
            </MuiLink>
          </Typography>
        </Stack>
      </Paper>
    </Container>
  );
}
