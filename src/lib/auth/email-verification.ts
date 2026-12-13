import { randomBytes } from "node:crypto";

import { getAppUrl } from "@/lib/app-url";
import { PASSWORD_RESET_IDENTIFIER_PREFIX } from "@/lib/auth/constants";
import { hashToken } from "@/lib/auth/tokens";
import { sendEmail } from "@/lib/email/resend";
import { verifyEmailTemplate } from "@/lib/email/templates/verify-email";
import { prisma } from "@/lib/prisma";

const HOUR_MS = 60 * 60 * 1000;

export const VERIFICATION_TOKEN_TTL_MS = 24 * HOUR_MS;

/** Minimum gap between verification emails for one address (basic abuse protection). */
export const VERIFICATION_RESEND_COOLDOWN_MS = 60 * 1000;

export const VERIFY_EMAIL_API_PATH = "/api/auth/verify-email";
export const VERIFY_EMAIL_PAGE_PATH = "/verify-email";

export type VerifyEmailStatus = "success" | "expired" | "invalid";

/**
 * Email verification is on unless EMAIL_VERIFICATION_ENABLED is exactly "false"
 * (trimmed, any case), so a typo can never turn it off by accident.
 */
export function isEmailVerificationEnabled(): boolean {
  return process.env.EMAIL_VERIFICATION_ENABLED?.trim().toLowerCase() !== "false";
}

/**
 * Creates a new single-use token for the email (replacing any previous one) and
 * emails the verification link. Only the token's SHA-256 hash is stored.
 */
export async function sendVerificationEmail(email: string, name: string | null): Promise<boolean> {
  const token = randomBytes(32).toString("base64url");

  await prisma.$transaction([
    prisma.verificationToken.deleteMany({ where: { identifier: email } }),
    prisma.verificationToken.create({
      data: {
        identifier: email,
        token: hashToken(token),
        expires: new Date(Date.now() + VERIFICATION_TOKEN_TTL_MS),
      },
    }),
  ]);

  const verifyUrl = `${getAppUrl()}${VERIFY_EMAIL_API_PATH}?token=${encodeURIComponent(token)}`;
  const message = verifyEmailTemplate({
    name,
    verifyUrl,
    expiresInHours: VERIFICATION_TOKEN_TTL_MS / HOUR_MS,
  });

  return sendEmail({ to: email, ...message });
}

/** True when a token for this email was issued within the resend cooldown. */
export async function isWithinResendCooldown(email: string): Promise<boolean> {
  const existing = await prisma.verificationToken.findFirst({
    where: { identifier: email },
    select: { expires: true },
    orderBy: { expires: "desc" },
  });
  if (!existing) return false;

  const issuedAt = existing.expires.getTime() - VERIFICATION_TOKEN_TTL_MS;
  return Date.now() - issuedAt < VERIFICATION_RESEND_COOLDOWN_MS;
}

/** Consumes a verification token and marks the user's email as verified. */
export async function verifyEmailToken(token: string): Promise<VerifyEmailStatus> {
  const tokenHash = hashToken(token);
  const record = await prisma.verificationToken.findUnique({ where: { token: tokenHash } });
  // Password reset tokens share this table; they must never verify an email.
  if (!record || record.identifier.startsWith(PASSWORD_RESET_IDENTIFIER_PREFIX)) return "invalid";

  if (record.expires.getTime() <= Date.now()) {
    await prisma.verificationToken.deleteMany({ where: { token: tokenHash } });
    return "expired";
  }

  const [, updated] = await prisma.$transaction([
    prisma.verificationToken.deleteMany({ where: { token: tokenHash } }),
    prisma.user.updateMany({
      where: { email: record.identifier, emailVerified: null },
      data: { emailVerified: new Date() },
    }),
  ]);

  // count 0: already verified (still a success for the user) or the user no longer exists.
  if (updated.count === 0) {
    const user = await prisma.user.findUnique({
      where: { email: record.identifier },
      select: { emailVerified: true },
    });
    return user?.emailVerified ? "success" : "invalid";
  }
  return "success";
}
