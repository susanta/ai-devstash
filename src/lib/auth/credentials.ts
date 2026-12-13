import type { User } from "next-auth";

import { isEmailVerificationEnabled } from "@/lib/auth/email-verification";
import { EmailNotVerifiedError, RateLimitedError } from "@/lib/auth/errors";
import { verifyPassword } from "@/lib/auth/password";
import { prisma } from "@/lib/prisma";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { signInSchema } from "@/lib/validations/auth";

/** Rate limit key for sign-in attempts: IP + email. */
export function getSignInRateLimitKey(headers: Headers, email: string): string {
  return `${getClientIp(headers)}:${email}`;
}

/**
 * Validates email/password credentials. Returns `null` for every failure
 * (bad input, unknown email, wrong password, GitHub-only account) so the
 * sign-in error never reveals which emails are registered. Throws
 * RateLimitedError when there were too many attempts for this IP + email, and
 * EmailNotVerifiedError only when the password is correct, the email is unverified
 * and email verification is enabled.
 */
export async function authorizeCredentials(
  credentials: unknown,
  request: Request,
): Promise<User | null> {
  const parsed = signInSchema.safeParse(credentials);
  if (!parsed.success) return null;

  const limit = await checkRateLimit(
    "signIn",
    getSignInRateLimitKey(request.headers, parsed.data.email),
  );
  if (!limit.success) throw new RateLimitedError();

  const user = await prisma.user.findUnique({
    where: { email: parsed.data.email },
    select: { id: true, name: true, email: true, image: true, password: true, emailVerified: true },
  });

  const isValid = await verifyPassword(parsed.data.password, user?.password);
  if (!user || !isValid) return null;

  if (!user.emailVerified && isEmailVerificationEnabled()) throw new EmailNotVerifiedError();

  return { id: user.id, name: user.name, email: user.email, image: user.image };
}
