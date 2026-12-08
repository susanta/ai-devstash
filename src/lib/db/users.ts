import { connection } from "next/server";
import { cache } from "react";
import { prisma } from "@/lib/prisma";

// Temporary until NextAuth is set up: the dashboard shows the seeded demo user's data.
const DEMO_USER_EMAIL = "demo@devstash.io";

export const getCurrentUser = cache(async () => {
  // The current user is per-request data, so never query it during prerender.
  await connection();
  return prisma.user.findUnique({
    where: { email: DEMO_USER_EMAIL },
    select: { id: true, name: true, email: true },
  });
});
