import { PrismaAdapter } from "@auth/prisma-adapter";
import NextAuth from "next-auth";
import type { JWT } from "next-auth/jwt";
import Credentials from "next-auth/providers/credentials";

import authConfig, { CREDENTIALS_FIELDS } from "@/auth.config";
import { ACCESS_TOKEN_TTL_MS, SESSION_MAX_AGE_S } from "@/lib/auth/constants";
import { authorizeCredentials } from "@/lib/auth/credentials";
import {
  issueRefreshToken,
  revokeFamilyByToken,
  rotateRefreshToken,
} from "@/lib/auth/refresh-tokens";
import { prisma } from "@/lib/prisma";

async function refreshAccessToken(token: JWT): Promise<JWT> {
  if (!token.refreshToken) {
    return { ...token, error: "RefreshTokenError" };
  }

  try {
    const result = await rotateRefreshToken(token.refreshToken);
    if (!result.success) {
      return { ...token, error: "RefreshTokenError" };
    }

    return {
      ...token,
      refreshToken: result.refreshToken,
      accessTokenExpires: Date.now() + ACCESS_TOKEN_TTL_MS,
      error: undefined,
    };
  } catch (error) {
    console.error("Error rotating refresh token", error);
    return { ...token, error: "RefreshTokenError" };
  }
}

/**
 * Re-reads `isPro` from the database on every token validation, so a change made by the
 * Stripe webhook shows up on the next request (a reload after checkout). NextAuth's
 * `trigger === "update"` doesn't reliably pick up such server-side changes.
 * Server-side checks still read `isPro` from the DB; the session copy is for display.
 */
async function withIsPro(token: JWT): Promise<JWT> {
  if (!token.id || token.error) return token;
  const user = await prisma.user.findUnique({ where: { id: token.id }, select: { isPro: true } });
  return { ...token, isPro: user?.isPro ?? false };
}

// Replace the edge-safe Credentials placeholder with the real bcrypt check.
const providers = authConfig.providers.map((provider) =>
  typeof provider !== "function" && provider.type === "credentials"
    ? Credentials({ credentials: CREDENTIALS_FIELDS, authorize: authorizeCredentials })
    : provider,
);

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers,
  adapter: PrismaAdapter(prisma),
  session: { strategy: "jwt", maxAge: SESSION_MAX_AGE_S },
  callbacks: {
    async jwt({ token, user }) {
      if (user?.id) {
        return withIsPro({
          ...token,
          id: user.id,
          refreshToken: await issueRefreshToken(user.id),
          accessTokenExpires: Date.now() + ACCESS_TOKEN_TTL_MS,
          error: undefined,
        });
      }

      if (token.error) return token;
      if (Date.now() < token.accessTokenExpires) return withIsPro(token);

      return withIsPro(await refreshAccessToken(token));
    },
    session({ session, token }) {
      session.user.id = token.id;
      session.user.isPro = token.isPro ?? false;
      session.error = token.error;
      return session;
    },
  },
  events: {
    async signOut(message) {
      if ("token" in message && message.token?.refreshToken) {
        await revokeFamilyByToken(message.token.refreshToken);
      }
    },
  },
});
