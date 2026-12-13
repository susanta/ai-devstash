import { CredentialsSignin } from "next-auth";

export const EMAIL_NOT_VERIFIED_CODE = "email_not_verified";

/**
 * Thrown from authorize only after the password is correct, so it doesn't reveal
 * whether an email is registered.
 */
export class EmailNotVerifiedError extends CredentialsSignin {
  code = EMAIL_NOT_VERIFIED_CODE;
}

export const RATE_LIMITED_CODE = "rate_limited";

/** Thrown from authorize before the password is checked when sign-in attempts are over the limit. */
export class RateLimitedError extends CredentialsSignin {
  code = RATE_LIMITED_CODE;
}
