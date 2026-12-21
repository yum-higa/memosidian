import type { AuthResponse } from '../types/api';
import { request } from './client';

export const login = (email: string, password: string): Promise<AuthResponse> =>
    request('/auth/login', { method: 'POST', body: { email, password } });

export const register = (email: string, password: string): Promise<AuthResponse> =>
    request('/auth/register', { method: 'POST', body: { email, password } });
