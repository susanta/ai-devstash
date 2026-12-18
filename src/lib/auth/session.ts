import { auth } from "@/auth";

/**
 * The signed-in user's id, or null when signed out or when the session's refresh token
 * was revoked (sign-out, password change or reset, reuse detection) or has expired.
 * Use this instead of reading `session.user.id` so a revoked session can't keep working.
 */
export async function getSessionUserId(): Promise<string | null> {
  const session = await auth();
  if (!session?.user?.id || session.error) return null;
  return session.user.id;
}
