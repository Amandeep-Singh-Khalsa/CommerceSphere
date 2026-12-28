import PersonAddIcon from '@mui/icons-material/PersonAdd';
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
import { Link, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { register } from '../api/authApi';
import { getApiErrorMessage } from '../api/client';
import { useAuthStore } from '../store/authStore';

const schema = z.object({
  name: z.string().min(1, 'Name is required.').max(100),
  email: z.string().email('Enter a valid email.'),
  password: z.string().min(8, 'Password must be at least 8 characters.').max(100)
});

type RegisterForm = z.infer<typeof schema>;

export function RegisterPage() {
  const navigate = useNavigate();
  const setSession = useAuthStore((state) => state.setSession);
  const form = useForm<RegisterForm>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', email: '', password: '' }
  });
  const mutation = useMutation({
    mutationFn: register,
    onSuccess: (response) => {
      setSession(response);
      navigate('/products', { replace: true });
    }
  });

  return (
    <Container maxWidth="sm" sx={{ py: 6 }}>
      <Paper variant="outlined" sx={{ p: { xs: 3, sm: 4 } }}>
        <Stack spacing={3}>
          <Typography variant="h1">Register</Typography>
          {mutation.error ? (
            <Alert severity="error">{getApiErrorMessage(mutation.error)}</Alert>
          ) : null}
          <Box component="form" onSubmit={form.handleSubmit((values) => mutation.mutate(values))}>
            <Stack spacing={2}>
              <TextField
                label="Name"
                autoComplete="name"
                {...form.register('name')}
                error={Boolean(form.formState.errors.name)}
                helperText={form.formState.errors.name?.message}
              />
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
                autoComplete="new-password"
                {...form.register('password')}
                error={Boolean(form.formState.errors.password)}
                helperText={form.formState.errors.password?.message}
              />
              <Button
                type="submit"
                variant="contained"
                startIcon={<PersonAddIcon />}
                disabled={mutation.isPending}
              >
                Create account
              </Button>
            </Stack>
          </Box>
          <Typography>
            Already have an account?{' '}
            <MuiLink component={Link} to="/login">
              Login
            </MuiLink>
          </Typography>
        </Stack>
      </Paper>
    </Container>
  );
}
