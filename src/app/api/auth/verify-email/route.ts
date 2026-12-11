import { NextResponse, type NextRequest } from "next/server";

import {
  VERIFY_EMAIL_PAGE_PATH,
  verifyEmailToken,
  type VerifyEmailStatus,
} from "@/lib/auth/email-verification";

/**
 * Target of the link in the verification email. Verifies the token (a mutation, so
 * it belongs in a route handler, not a page render) and redirects to the result page.
 */
export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token");

  let status: VerifyEmailStatus = "invalid";
  if (token) {
    try {
      status = await verifyEmailToken(token);
    } catch (error) {
      console.error("Email verification failed", error);
    }
  }

  const resultUrl = new URL(VERIFY_EMAIL_PAGE_PATH, request.nextUrl);
  resultUrl.searchParams.set("status", status);
  return NextResponse.redirect(resultUrl);
}
