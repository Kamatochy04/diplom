import { apiClient } from '@shared/api/apiClient';
import type { User } from '@entities/user/model/types';

export type RegisterRequest = {
  userName: string;
  email: string;
  password: string;
  role?: 'participant' | 'organizer';
};

export type LoginRequest = {
  email: string;
  password: string;
};

export type AuthResponse = {
  token: string;
  user: User;
};

export async function register(req: RegisterRequest): Promise<AuthResponse> {
  const res = await apiClient.post<AuthResponse>('/auth/register', req);
  return res.data;
}

export async function login(req: LoginRequest): Promise<AuthResponse> {
  const res = await apiClient.post<AuthResponse>('/auth/login', req);
  return res.data;
}

