export const SIGN_IN_PATH = "/sign-in";
export const REGISTER_PATH = "/register";
export const DEFAULT_SIGNED_IN_PATH = "/dashboard";
export const FORGOT_PASSWORD_PATH = "/forgot-password";
export const RESET_PASSWORD_PATH = "/reset-password";
export const UPGRADE_PATH = "/upgrade";

/** Query param on the sign-in page after a successful password reset (`?reset=success`). */
export const PASSWORD_RESET_SUCCESS_PARAM = "reset";

/** Sign-in page showing "Password updated", after a password reset or change. */
export const PASSWORD_UPDATED_REDIRECT = `${SIGN_IN_PATH}?${PASSWORD_RESET_SUCCESS_PARAM}=success`;

/** Pages only for signed-out users; signed-in users are sent to the dashboard. */
export const AUTH_ROUTES = [SIGN_IN_PATH, REGISTER_PATH];

/** Route prefixes that require a valid session. Everything else is public. */
export const PROTECTED_PATH_PREFIXES = [
  "/dashboard",
  "/profile",
  "/settings",
  "/favorites",
  "/items",
  "/collections",
  UPGRADE_PATH,
];

export function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PATH_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export const SESSION_EXPIRED_ERROR = "SessionExpired";

/**
 * Returns a same-origin relative path to redirect to after sign-in, or the
 * dashboard. Rejects absolute and protocol-relative URLs (open redirects).
 */
export function getSafeCallbackUrl(value: unknown): string {
  if (typeof value !== "string") return DEFAULT_SIGNED_IN_PATH;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) {
    return DEFAULT_SIGNED_IN_PATH;
  }
  return value;
}
