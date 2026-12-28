import axios, { AxiosError } from 'axios';
import { API_BASE_URL } from '../config/env';
import { useAuthStore, getAccessToken } from '../store/authStore';
import { ApiErrorBody } from '../types/api';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10_000,
  headers: {
    'Content-Type': 'application/json'
  }
});

apiClient.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiErrorBody>) => {
    if (error.response?.status === 401) {
      useAuthStore.getState().logout();
    }
    return Promise.reject(error);
  }
);

export function getApiErrorMessage(error: unknown): string {
  if (axios.isAxiosError<ApiErrorBody>(error)) {
    const body = error.response?.data;
    const fieldErrors = body?.fieldErrors ? Object.values(body.fieldErrors).join(' ') : '';
    return fieldErrors || body?.message || error.message || 'Request failed.';
  }
  if (error instanceof Error) return error.message;
  return 'Something went wrong.';
}
