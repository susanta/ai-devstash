import type { DefaultSession } from "next-auth";

type AuthError = "RefreshTokenError";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      /** For display and client components; server-side checks read `isPro` from the DB. */
      isPro: boolean;
    } & DefaultSession["user"];
    error?: AuthError;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    /** Re-read from the DB on every validation (see `withIsPro` in src/auth.ts). */
    isPro?: boolean;
    accessTokenExpires: number;
    refreshToken: string;
    error?: AuthError;
  }
}
