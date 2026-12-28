import { AuthResponse, AuthUser, Role } from '../types/auth';

interface JwtPayload {
  uid?: string | number;
  sub?: string;
  role?: Role;
  exp?: number;
}

function decodePayload(token: string): JwtPayload | null {
  try {
    const base64 = token.split('.')[1]?.replace(/-/g, '+').replace(/_/g, '/');
    if (!base64) return null;
    const json = window.atob(base64);
    return JSON.parse(json) as JwtPayload;
  } catch {
    return null;
  }
}

export function buildUserFromAuth(response: AuthResponse): AuthUser {
  const payload = decodePayload(response.accessToken);
  return {
    email: response.email || payload?.sub || '',
    name: response.name,
    role: response.role || payload?.role || 'CUSTOMER',
    userId: payload?.uid ? String(payload.uid) : undefined
  };
}

export function isExpired(token: string): boolean {
  const payload = decodePayload(token);
  if (!payload?.exp) return false;
  return payload.exp * 1000 <= Date.now();
}
