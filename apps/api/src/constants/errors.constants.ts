// Sent as `error` in REST responses. The web app looks its translations up by
// these values, so renaming one also means renaming its key in the locales.
export const API_ERROR = {
  MISSING_CREDENTIALS: 'missing_credentials',
  UNSUPPORTED_LOCALE: 'unsupported_locale',
  MALFORMED_JSON: 'malformed_json',
  INVALID_CREDENTIALS: 'invalid_credentials',
  MISSING_TOKEN: 'missing_token',
  INVALID_TOKEN: 'invalid_token',
  EMAIL_TAKEN: 'email_taken',
  BODY_TOO_LARGE: 'body_too_large',
  RATE_LIMITED: 'rate_limited',
  INTERNAL_ERROR: 'internal_error',
} as const;
