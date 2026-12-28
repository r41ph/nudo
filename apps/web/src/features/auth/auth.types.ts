import type { AUTH_ERROR_CODES } from '@web/features/auth/auth.constants';

export interface LoginParams {
  email: string;
  password: string;
}

export interface RegisterParams extends LoginParams {
  displayName?: string;
  locale: string;
}

export interface AuthResponse {
  token: string;
  user: {
    id: string;
    email: string;
    displayName: string | null;
    locale: string | null;
  };
}

export type AuthErrorReason =
  (typeof AUTH_ERROR_CODES)[number] | 'network' | 'generic';
