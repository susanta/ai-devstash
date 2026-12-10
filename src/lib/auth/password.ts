import bcrypt from "bcryptjs";

export const BCRYPT_ROUNDS = 12;

let dummyHash: Promise<string> | undefined;

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

/**
 * Compares a password against a stored hash. When there is no hash (unknown
 * user, or a GitHub-only account), it still runs a full bcrypt comparison
 * against a dummy hash so response timing doesn't reveal which emails exist.
 */
export async function verifyPassword(password: string, hash: string | null | undefined) {
  if (hash) return bcrypt.compare(password, hash);

  dummyHash ??= bcrypt.hash("devstash-dummy-password", BCRYPT_ROUNDS);
  await bcrypt.compare(password, await dummyHash);
  return false;
}
