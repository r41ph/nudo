import { API_URL } from '@web/shared/lib/api';
import {
  AUTH_ERROR_CODES,
  AUTH_ROUTES,
} from '@web/features/auth/auth.constants';
import type {
  AuthErrorReason,
  AuthResponse,
  LoginParams,
  RegisterParams,
} from '@web/features/auth/auth.types';

export class AuthError extends Error {
  readonly reason: AuthErrorReason;

  constructor(reason: AuthErrorReason, options?: ErrorOptions) {
    super(`Auth request failed: ${reason}`, options);
    this.reason = reason;
  }
}

async function reasonFrom(res: Response): Promise<AuthErrorReason> {
  // A proxy in front of the API answers with HTML, which has no code to read.
  const body: { error?: unknown } | null = await res.json().catch(() => null);
  return AUTH_ERROR_CODES.find((code) => code === body?.error) ?? 'generic';
}

async function postCredentials(
  route: string,
  body: LoginParams | RegisterParams
): Promise<AuthResponse> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${route}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch (cause) {
    throw new AuthError('network', { cause });
  }
  if (!res.ok) throw new AuthError(await reasonFrom(res));
  return res.json();
}

export function loginUser(params: LoginParams): Promise<AuthResponse> {
  return postCredentials(AUTH_ROUTES.LOGIN, params);
}

export async function logoutUser(): Promise<void> {
  await fetch(`${API_URL}${AUTH_ROUTES.LOGOUT}`, { method: 'POST' });
}

export function registerUser({
  email,
  password,
  displayName,
  locale,
}: RegisterParams): Promise<AuthResponse> {
  return postCredentials(AUTH_ROUTES.REGISTER, {
    email,
    password,
    displayName: displayName || undefined,
    locale,
  });
}
