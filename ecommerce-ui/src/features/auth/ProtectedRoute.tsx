import { Alert } from '@mui/material';
import { ReactNode } from 'react';
import { useAuthStore } from '../../store/authStore';
import { Role } from '../../types/auth';

export function ProtectedRoute({
  children,
  role,
  fallback
}: {
  children: ReactNode;
  role?: Role;
  fallback: ReactNode;
}) {
  const authenticated = useAuthStore((state) => state.authenticated);
  const currentRole = useAuthStore((state) => state.role);

  if (!authenticated) return <>{fallback}</>;
  if (role && currentRole !== role) {
    return (
      <Alert severity="warning" sx={{ m: 3 }}>
        You do not have access to this area.
      </Alert>
    );
  }
  return <>{children}</>;
}
