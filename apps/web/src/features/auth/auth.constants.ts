export const AUTH_ROUTES = {
  LOGIN: '/auth/login',
  REGISTER: '/auth/register',
  LOGOUT: '/auth/logout',
} as const;

// The API codes a user can act on, by their key in the locales. Any other code
// gets the generic message.
export const AUTH_ERROR_CODES = [
  'email_taken',
  'invalid_credentials',
  'missing_credentials',
  'rate_limited',
] as const;
