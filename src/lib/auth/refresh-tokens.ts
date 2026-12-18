import { randomUUID } from "node:crypto";

import type { Prisma, RefreshToken } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import {
  REFRESH_FAMILY_MAX_AGE_MS,
  REFRESH_REUSE_GRACE_MS,
  REFRESH_TOKEN_TTL_MS,
  REVOKED_TOKEN_RETENTION_MS,
} from "@/lib/auth/constants";
import {
  decryptSuccessor,
  encryptSuccessor,
  generateToken,
  hashToken,
} from "@/lib/auth/tokens";

export type RotationFailureReason =
  | "not_found"
  | "revoked"
  | "expired"
  | "family_expired"
  | "reuse_detected";

export type RotationResult =
  | { success: true; refreshToken: string }
  | { success: false; reason: RotationFailureReason };

function nextExpiry(now: Date, familyExpiresAt: Date): Date {
  const idleExpiry = now.getTime() + REFRESH_TOKEN_TTL_MS;
  return new Date(Math.min(idleExpiry, familyExpiresAt.getTime()));
}

async function deleteStaleTokens(userId: string, now: Date) {
  await prisma.refreshToken.deleteMany({
    where: {
      userId,
      OR: [
        { expiresAt: { lt: now } },
        { familyExpiresAt: { lt: now } },
        { revokedAt: { lt: new Date(now.getTime() - REVOKED_TOKEN_RETENTION_MS) } },
      ],
    },
  });
}

/** Starts a new token family for the user and returns the plaintext refresh token. */
export async function issueRefreshToken(userId: string): Promise<string> {
  const now = new Date();
  await deleteStaleTokens(userId, now);

  const token = generateToken();
  const familyExpiresAt = new Date(now.getTime() + REFRESH_FAMILY_MAX_AGE_MS);

  await prisma.refreshToken.create({
    data: {
      tokenHash: hashToken(token),
      familyId: randomUUID(),
      userId,
      familyExpiresAt,
      expiresAt: nextExpiry(now, familyExpiresAt),
    },
  });

  return token;
}

export async function revokeTokenFamily(familyId: string): Promise<void> {
  await prisma.refreshToken.updateMany({
    where: { familyId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

/** The Prisma client, or an interactive transaction's client to revoke inside that transaction. */
type RefreshTokenDb = Pick<Prisma.TransactionClient, "refreshToken">;

/**
 * Revokes every active refresh token of the user, so all of their sessions end at the next
 * refresh (password change or reset). Pass a transaction client to revoke inside it.
 */
export async function revokeAllUserTokens(userId: string, db: RefreshTokenDb = prisma): Promise<void> {
  await db.refreshToken.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

/** Revokes the whole family that the given plaintext token belongs to (used on sign-out). */
export async function revokeFamilyByToken(token: string): Promise<void> {
  const row = await prisma.refreshToken.findUnique({
    where: { tokenHash: hashToken(token) },
    select: { familyId: true },
  });
  if (row) await revokeTokenFamily(row.familyId);
}

/** Handles a token that was already rotated: grace-window replay or reuse (theft). */
async function resolveReplacedToken(row: RefreshToken, now: Date): Promise<RotationResult> {
  const replacedAt = row.replacedAt?.getTime() ?? 0;
  const withinGrace = now.getTime() - replacedAt <= REFRESH_REUSE_GRACE_MS;

  if (withinGrace && row.replacedByCiphertext) {
    return { success: true, refreshToken: decryptSuccessor(row.replacedByCiphertext) };
  }

  console.warn(`Refresh token reuse detected; revoking family ${row.familyId}`);
  await revokeTokenFamily(row.familyId);
  return { success: false, reason: "reuse_detected" };
}

/** Exchanges a refresh token for its successor, enforcing single use. */
export async function rotateRefreshToken(token: string): Promise<RotationResult> {
  const now = new Date();
  const tokenHash = hashToken(token);
  const row = await prisma.refreshToken.findUnique({ where: { tokenHash } });

  if (!row) return { success: false, reason: "not_found" };
  if (row.revokedAt) return { success: false, reason: "revoked" };
  if (row.familyExpiresAt <= now) return { success: false, reason: "family_expired" };
  if (row.replacedAt) return resolveReplacedToken(row, now);
  if (row.expiresAt <= now) return { success: false, reason: "expired" };

  const successor = generateToken();

  const won = await prisma.$transaction(async (tx) => {
    const { count } = await tx.refreshToken.updateMany({
      where: { id: row.id, replacedAt: null, revokedAt: null },
      data: { replacedAt: now, replacedByCiphertext: encryptSuccessor(successor) },
    });
    if (count === 0) return false;

    await tx.refreshToken.create({
      data: {
        tokenHash: hashToken(successor),
        familyId: row.familyId,
        userId: row.userId,
        familyExpiresAt: row.familyExpiresAt,
        expiresAt: nextExpiry(now, row.familyExpiresAt),
      },
    });
    return true;
  });

  if (won) return { success: true, refreshToken: successor };

  // Another request rotated this token first; fall back to the grace path.
  const latest = await prisma.refreshToken.findUnique({ where: { tokenHash } });
  if (!latest || latest.revokedAt) return { success: false, reason: "revoked" };
  return resolveReplacedToken(latest, now);
}
