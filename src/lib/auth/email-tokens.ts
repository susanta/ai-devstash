import { generateToken, hashToken } from "@/lib/auth/tokens";
import { prisma } from "@/lib/prisma";

/**
 * Creates a new single-use token for an emailed link (email verification or password reset),
 * replacing any previous token for the same identifier. Only the token's SHA-256 hash is
 * stored; the plaintext is returned for the link.
 */
export async function issueEmailToken(identifier: string, ttlMs: number): Promise<string> {
  const token = generateToken();

  await prisma.$transaction([
    prisma.verificationToken.deleteMany({ where: { identifier } }),
    prisma.verificationToken.create({
      data: {
        identifier,
        token: hashToken(token),
        expires: new Date(Date.now() + ttlMs),
      },
    }),
  ]);

  return token;
}

/**
 * True when the identifier's latest token was issued less than `cooldownMs` ago. The issue
 * time is worked out from the token's expiry, since tokens are always created with `ttlMs`.
 */
export async function isTokenWithinCooldown(
  identifier: string,
  ttlMs: number,
  cooldownMs: number,
): Promise<boolean> {
  const existing = await prisma.verificationToken.findFirst({
    where: { identifier },
    select: { expires: true },
    orderBy: { expires: "desc" },
  });
  if (!existing) return false;

  const issuedAt = existing.expires.getTime() - ttlMs;
  return Date.now() - issuedAt < cooldownMs;
}
