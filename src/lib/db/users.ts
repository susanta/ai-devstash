import { connection } from "next/server";
import { cache } from "react";
import { getSessionUserId } from "@/lib/auth/session";
import { parseEditorPreferences, type EditorPreferences } from "@/lib/editor-preferences";
import { prisma } from "@/lib/prisma";

/** The seeded demo account, which can't be deleted. */
export const DEMO_USER_EMAIL = "demo@devstash.io";

export interface ProfileUser {
  name: string | null;
  email: string;
  image: string | null;
  createdAt: Date;
  /** True for email/password accounts; the hash itself never leaves this module. */
  hasPassword: boolean;
}

export const getProfileUser = cache(async (userId: string): Promise<ProfileUser | null> => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { name: true, email: true, image: true, createdAt: true, password: true },
  });
  if (!user) return null;

  const { password, ...profile } = user;
  return { ...profile, hasPassword: password !== null };
});

export const getUserIsPro = cache(async (userId: string) => {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { isPro: true } });
  return user?.isPro ?? false;
});

/** The user's editor preferences, with defaults for a missing user, null column or invalid fields. */
export async function getEditorPreferences(userId: string): Promise<EditorPreferences> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { editorPreferences: true },
  });
  return parseEditorPreferences(user?.editorPreferences);
}

/** Saves the whole preferences object; returns false when the user no longer exists. */
export async function updateEditorPreferences(
  userId: string,
  preferences: EditorPreferences,
): Promise<boolean> {
  const { count } = await prisma.user.updateMany({
    where: { id: userId },
    data: { editorPreferences: { ...preferences } },
  });
  return count > 0;
}

/** The signed-in user (null when signed out or the session was revoked). */
export const getCurrentUser = cache(async () => {
  // The current user is per-request data, so never query it during prerender.
  await connection();
  const userId = await getSessionUserId();
  if (!userId) return null;

  return prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, email: true },
  });
});
