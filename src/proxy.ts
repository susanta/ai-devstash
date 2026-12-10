import { NextResponse } from "next/server";

import { auth } from "@/auth";
import {
  AUTH_ROUTES,
  DEFAULT_SIGNED_IN_PATH,
  SESSION_EXPIRED_ERROR,
  SIGN_IN_PATH,
  isProtectedPath,
} from "@/lib/auth/routes";

// Uses the full config: the Next.js 16 proxy runs on Node.js, and it is the
// only place on a page navigation where a rotated session cookie can be written.
export const proxy = auth((req) => {
  const { pathname, search } = req.nextUrl;
  const isSignedIn = !!req.auth && !req.auth.error;

  if (AUTH_ROUTES.includes(pathname)) {
    return isSignedIn
      ? NextResponse.redirect(new URL(DEFAULT_SIGNED_IN_PATH, req.nextUrl))
      : NextResponse.next();
  }

  if (isSignedIn || !isProtectedPath(pathname)) return NextResponse.next();

  const signInUrl = new URL(SIGN_IN_PATH, req.nextUrl);
  signInUrl.searchParams.set("callbackUrl", `${pathname}${search}`);
  if (req.auth?.error) signInUrl.searchParams.set("error", SESSION_EXPIRED_ERROR);
  return NextResponse.redirect(signInUrl);
});

// Runs on every page route (not API routes, Next internals or static files), so token
// rotation triggered by any auth() call always happens where the cookie can be written.
// Prefetches are intentionally not skipped for the same reason.
export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|txt|xml|webmanifest)$).*)",
  ],
};
