const MINUTE_MS = 60 * 1000;
const DAY_MS = 24 * 60 * MINUTE_MS;

/** How long a session JWT is trusted before the refresh token must be rotated. */
export const ACCESS_TOKEN_TTL_MS = 15 * MINUTE_MS;

/** Idle lifetime of a refresh token; slides forward on every rotation. */
export const REFRESH_TOKEN_TTL_MS = 7 * DAY_MS;

/** Absolute lifetime of a token family; the user must sign in again after this. */
export const REFRESH_FAMILY_MAX_AGE_MS = 30 * DAY_MS;

/** Window in which a just-rotated token may be presented again (concurrent requests/tabs). */
export const REFRESH_REUSE_GRACE_MS = 30 * 1000;

/** Revoked rows older than this are deleted during lazy cleanup. */
export const REVOKED_TOKEN_RETENTION_MS = 7 * DAY_MS;

/** Session cookie lifetime in seconds; matches the refresh token idle lifetime. */
export const SESSION_MAX_AGE_S = REFRESH_TOKEN_TTL_MS / 1000;

/**
 * Password reset tokens share the VerificationToken table with email verification
 * tokens; their identifier is this prefix + the email, so the two never mix.
 */
export const PASSWORD_RESET_IDENTIFIER_PREFIX = "password-reset:";
