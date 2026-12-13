import { randomBytes } from "node:crypto";

import { getAppUrl } from "@/lib/app-url";
import { PASSWORD_RESET_IDENTIFIER_PREFIX } from "@/lib/auth/constants";
import { hashPassword } from "@/lib/auth/password";
import { RESET_PASSWORD_PATH } from "@/lib/auth/routes";
import { hashToken } from "@/lib/auth/tokens";
import { sendEmail } from "@/lib/email/resend";
import { resetPasswordTemplate } from "@/lib/email/templates/reset-password";
import { prisma } from "@/lib/prisma";

const MINUTE_MS = 60 * 1000;

export const PASSWORD_RESET_TOKEN_TTL_MS = 60 * MINUTE_MS;

/** Minimum gap between reset emails for one address (basic abuse protection). */
export const PASSWORD_RESET_COOLDOWN_MS = MINUTE_MS;

export type PasswordResetTokenStatus = "valid" | "expired" | "invalid";
export type ResetPasswordResult = "success" | "expired" | "invalid";

function toIdentifier(email: string): string {
  return `${PASSWORD_RESET_IDENTIFIER_PREFIX}${email}`;
}

function isResetIdentifier(identifier: string): boolean {
  return identifier.startsWith(PASSWORD_RESET_IDENTIFIER_PREFIX);
}

/**
 * Creates a new single-use reset token for the email (replacing any previous one)
 * and emails the reset link. Only the token's SHA-256 hash is stored.
 */
export async function sendPasswordResetEmail(email: string, name: string | null): Promise<boolean> {
  const token = randomBytes(32).toString("base64url");
  const identifier = toIdentifier(email);

  await prisma.$transaction([
    prisma.verificationToken.deleteMany({ where: { identifier } }),
    prisma.verificationToken.create({
      data: {
        identifier,
        token: hashToken(token),
        expires: new Date(Date.now() + PASSWORD_RESET_TOKEN_TTL_MS),
      },
    }),
  ]);

  const resetUrl = `${getAppUrl()}${RESET_PASSWORD_PATH}?token=${encodeURIComponent(token)}`;
  const message = resetPasswordTemplate({
    name,
    resetUrl,
    expiresInMinutes: PASSWORD_RESET_TOKEN_TTL_MS / MINUTE_MS,
  });

  return sendEmail({ to: email, ...message });
}

/** True when a reset token for this email was issued within the cooldown. */
export async function isWithinPasswordResetCooldown(email: string): Promise<boolean> {
  const existing = await prisma.verificationToken.findFirst({
    where: { identifier: toIdentifier(email) },
    select: { expires: true },
    orderBy: { expires: "desc" },
  });
  if (!existing) return false;

  const issuedAt = existing.expires.getTime() - PASSWORD_RESET_TOKEN_TTL_MS;
  return Date.now() - issuedAt < PASSWORD_RESET_COOLDOWN_MS;
}

/** Finds a password reset token by its plaintext value; email verification tokens never match. */
async function findResetToken(token: string) {
  const record = await prisma.verificationToken.findUnique({
    where: { token: hashToken(token) },
  });
  return record && isResetIdentifier(record.identifier) ? record : null;
}

/** Checks a reset link without consuming it (the page only shows the form for valid tokens). */
export async function getPasswordResetTokenStatus(
  token: string,
): Promise<PasswordResetTokenStatus> {
  const record = await findResetToken(token);
  if (!record) return "invalid";
  return record.expires.getTime() <= Date.now() ? "expired" : "valid";
}

/**
 * Consumes the token and sets the new password in one transaction. Also marks the
 * email verified (the link proves ownership) and revokes every refresh token of
 * the user so all existing sessions are signed out.
 */
export async function resetPasswordWithToken(
  token: string,
  newPassword: string,
): Promise<ResetPasswordResult> {
  const record = await findResetToken(token);
  if (!record) return "invalid";

  if (record.expires.getTime() <= Date.now()) {
    await prisma.verificationToken.deleteMany({ where: { token: record.token } });
    return "expired";
  }

  const email = record.identifier.slice(PASSWORD_RESET_IDENTIFIER_PREFIX.length);
  const passwordHash = await hashPassword(newPassword);

  return prisma.$transaction(async (tx) => {
    // Deleting first makes the token single-use even with concurrent submissions.
    const consumed = await tx.verificationToken.deleteMany({
      where: { token: record.token, expires: { gt: new Date() } },
    });
    if (consumed.count === 0) return "invalid";

    const user = await tx.user.findUnique({
      where: { email },
      select: { id: true, emailVerified: true },
    });
    if (!user) return "invalid";

    const now = new Date();
    await tx.user.update({
      where: { id: user.id },
      data: { password: passwordHash, emailVerified: user.emailVerified ?? now },
    });
    await tx.refreshToken.updateMany({
      where: { userId: user.id, revokedAt: null },
      data: { revokedAt: now },
    });
    return "success";
  });
}
