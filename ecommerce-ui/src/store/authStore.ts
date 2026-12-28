import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { AuthResponse, AuthUser, Role } from '../types/auth';
import { buildUserFromAuth, isExpired } from '../utils/authToken';

interface AuthState {
  accessToken: string | null;
  user: AuthUser | null;
  authenticated: boolean;
  role: Role | null;
  setSession: (response: AuthResponse) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      accessToken: null,
      user: null,
      authenticated: false,
      role: null,
      setSession: (response) => {
        const user = buildUserFromAuth(response);
        set({
          accessToken: response.accessToken,
          user,
          authenticated: true,
          role: user.role
        });
      },
      logout: () => set({ accessToken: null, user: null, authenticated: false, role: null })
    }),
    {
      name: 'ecommerce-ui-auth',
      storage: createJSONStorage(() => sessionStorage),
      partialize: (state) => ({
        accessToken: state.accessToken,
        user: state.user,
        authenticated: state.accessToken ? !isExpired(state.accessToken) : false,
        role: state.role
      })
    }
  )
);

export function getAccessToken() {
  const token = useAuthStore.getState().accessToken;
  return token && !isExpired(token) ? token : null;
}
