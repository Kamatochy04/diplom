import axios from 'axios';

import { env } from '@shared/config/env';
import { useAuthStore } from '@shared/state/authStore';

export const apiClient = axios.create({
  baseURL: env.apiUrl,
  timeout: 10_000,
});

apiClient.interceptors.request.use((config) => {
  const { token } = useAuthStore.getState();
  if (!token) return config;
  config.headers = config.headers ?? {};
  config.headers.Authorization = `Bearer ${token}`;
  return config;
});

