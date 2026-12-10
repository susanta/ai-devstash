import { NextResponse } from "next/server";

import { auth } from "@/auth";

// Uses the full config: the Next.js 16 proxy runs on Node.js, and it is the
// only place on a page navigation where a rotated session cookie can be written.
export const proxy = auth((req) => {
  if (req.auth && !req.auth.error) {
    return NextResponse.next();
  }

  const signInUrl = new URL("/api/auth/signin", req.nextUrl.origin);
  signInUrl.searchParams.set("callbackUrl", `${req.nextUrl.pathname}${req.nextUrl.search}`);
  return NextResponse.redirect(signInUrl);
});

export const config = {
  matcher: ["/dashboard/:path*"],
};
