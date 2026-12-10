import { NextResponse } from "next/server";

import { auth } from "@/auth";
import {
  AUTH_ROUTES,
  DEFAULT_SIGNED_IN_PATH,
  SESSION_EXPIRED_ERROR,
  SIGN_IN_PATH,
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

  if (isSignedIn) return NextResponse.next();

  const signInUrl = new URL(SIGN_IN_PATH, req.nextUrl);
  signInUrl.searchParams.set("callbackUrl", `${pathname}${search}`);
  if (req.auth?.error) signInUrl.searchParams.set("error", SESSION_EXPIRED_ERROR);
  return NextResponse.redirect(signInUrl);
});

// Every route that calls auth() must be listed here so token rotation can write the cookie.
export const config = {
  matcher: ["/dashboard/:path*", "/profile/:path*", "/sign-in", "/register"],
};
