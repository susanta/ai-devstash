import type { NextAuthConfig } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import GitHub from "next-auth/providers/github";

import { SIGN_IN_PATH } from "@/lib/auth/routes";

export const CREDENTIALS_FIELDS = {
  email: { label: "Email", type: "email" },
  password: { label: "Password", type: "password" },
};

// Edge-safe base config: providers only. No adapter, Prisma, bcrypt or Node crypto here.
// The Credentials provider is a placeholder; auth.ts overrides `authorize`.
export default {
  providers: [
    GitHub,
    Credentials({
      credentials: CREDENTIALS_FIELDS,
      authorize: () => null,
    }),
  ],
  // Custom page for sign-in and auth errors (e.g. OAuthAccountNotLinked).
  pages: {
    signIn: SIGN_IN_PATH,
    error: SIGN_IN_PATH,
  },
} satisfies NextAuthConfig;
