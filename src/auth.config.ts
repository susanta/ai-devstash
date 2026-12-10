import type { NextAuthConfig } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import GitHub from "next-auth/providers/github";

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
} satisfies NextAuthConfig;
