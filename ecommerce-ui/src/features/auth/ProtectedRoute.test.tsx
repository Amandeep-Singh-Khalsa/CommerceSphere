import { screen } from '@testing-library/react';
import { act } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { useAuthStore } from '../../store/authStore';
import { renderWithProviders } from '../../test/render';
import { ProtectedRoute } from './ProtectedRoute';

describe('ProtectedRoute', () => {
  afterEach(() => {
    act(() => {
      useAuthStore.getState().logout();
    });
  });

  it('renders fallback when the user is anonymous', () => {
    renderWithProviders(
      <ProtectedRoute fallback={<span>Login required</span>}>
        <span>Secret</span>
      </ProtectedRoute>
    );

    expect(screen.getByText('Login required')).toBeInTheDocument();
  });

  it('blocks non-admin users from admin pages', () => {
    act(() => {
      useAuthStore.getState().setSession({
        accessToken: 'bad-token',
        tokenType: 'Bearer',
        expiresInMs: 3600000,
        email: 'jane@example.com',
        name: 'Jane',
        role: 'CUSTOMER'
      });
    });

    renderWithProviders(
      <ProtectedRoute role="ADMIN" fallback={<span>Login required</span>}>
        <span>Admin page</span>
      </ProtectedRoute>
    );

    expect(screen.getByText(/do not have access/i)).toBeInTheDocument();
  });
});
