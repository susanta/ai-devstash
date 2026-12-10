import type { DefaultSession } from "next-auth";

type AuthError = "RefreshTokenError";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
    } & DefaultSession["user"];
    error?: AuthError;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    accessTokenExpires: number;
    refreshToken: string;
    error?: AuthError;
  }
}
