import type { NextAuthConfig } from "next-auth";
import GitHub from "next-auth/providers/github";

// Edge-safe base config: providers only. No adapter, Prisma or Node crypto here.
export default {
  providers: [GitHub],
} satisfies NextAuthConfig;
