import { apiClient } from './client';
import { AuthResponse, LoginRequest, RegisterRequest } from '../types/auth';

export async function login(request: LoginRequest) {
  const { data } = await apiClient.post<AuthResponse>('/api/auth/login', request);
  return data;
}

export async function register(request: RegisterRequest) {
  const { data } = await apiClient.post<AuthResponse>('/api/auth/register', request);
  return data;
}
