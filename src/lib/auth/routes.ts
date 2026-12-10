export const SIGN_IN_PATH = "/sign-in";
export const REGISTER_PATH = "/register";
export const DEFAULT_SIGNED_IN_PATH = "/dashboard";

/** Pages only for signed-out users; signed-in users are sent to the dashboard. */
export const AUTH_ROUTES = [SIGN_IN_PATH, REGISTER_PATH];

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
