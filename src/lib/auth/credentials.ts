import type { User } from "next-auth";

import { isEmailVerificationEnabled } from "@/lib/auth/email-verification";
import { EmailNotVerifiedError } from "@/lib/auth/errors";
import { verifyPassword } from "@/lib/auth/password";
import { prisma } from "@/lib/prisma";
import { signInSchema } from "@/lib/validations/auth";

/**
 * Validates email/password credentials. Returns `null` for every failure
 * (bad input, unknown email, wrong password, GitHub-only account) so the
 * sign-in error never reveals which emails are registered. Throws
 * EmailNotVerifiedError only when the password is correct, the email is unverified
 * and email verification is enabled.
 */
export async function authorizeCredentials(credentials: unknown): Promise<User | null> {
  const parsed = signInSchema.safeParse(credentials);
  if (!parsed.success) return null;

  const user = await prisma.user.findUnique({
    where: { email: parsed.data.email },
    select: { id: true, name: true, email: true, image: true, password: true, emailVerified: true },
  });

  const isValid = await verifyPassword(parsed.data.password, user?.password);
  if (!user || !isValid) return null;

  if (!user.emailVerified && isEmailVerificationEnabled()) throw new EmailNotVerifiedError();

  return { id: user.id, name: user.name, email: user.email, image: user.image };
}
