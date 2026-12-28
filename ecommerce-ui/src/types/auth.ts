export type Role = 'CUSTOMER' | 'ADMIN';

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest extends LoginRequest {
  name: string;
}

export interface AuthResponse {
  accessToken: string;
  tokenType: string;
  expiresInMs: number;
  email: string;
  name: string;
  role: Role;
}

export interface AuthUser {
  email: string;
  name: string;
  role: Role;
  userId?: string;
}
