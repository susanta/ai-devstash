import { NextResponse } from "next/server";
import { z } from "zod";

import { Prisma } from "@/generated/prisma/client";
import { isEmailVerificationEnabled, sendVerificationEmail } from "@/lib/auth/email-verification";
import { hashPassword } from "@/lib/auth/password";
import { prisma } from "@/lib/prisma";
import {
  checkRateLimit,
  getClientIp,
  getRateLimitMessage,
  getRetryAfterSeconds,
} from "@/lib/rate-limit";
import { registerSchema } from "@/lib/validations/auth";

interface RegisteredUser {
  id: string;
  name: string | null;
  email: string;
  verificationRequired: boolean;
  verificationEmailSent: boolean;
}

type RegisterResponse =
  | { success: true; data: RegisteredUser }
  | { success: false; error: string; fieldErrors?: Record<string, string[] | undefined> };

const EMAIL_TAKEN_ERROR = "An account with this email already exists";

function errorResponse(
  status: number,
  error: string,
  fieldErrors?: Record<string, string[] | undefined>,
) {
  return NextResponse.json<RegisterResponse>({ success: false, error, fieldErrors }, { status });
}

// The account exists either way; if the email fails the user can resend it from sign-in.
async function trySendVerificationEmail(email: string, name: string | null): Promise<boolean> {
  try {
    return await sendVerificationEmail(email, name);
  } catch (error) {
    console.error("Could not create verification email", error);
    return false;
  }
}

export async function POST(request: Request) {
  const limit = await checkRateLimit("register", getClientIp(request.headers));
  if (!limit.success) {
    return NextResponse.json<RegisterResponse>(
      { success: false, error: getRateLimitMessage(limit.reset) },
      { status: 429, headers: { "Retry-After": String(getRetryAfterSeconds(limit.reset)) } },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse(400, "Invalid JSON body");
  }

  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return errorResponse(400, "Invalid input", z.flattenError(parsed.error).fieldErrors);
  }

  const { name, email, password } = parsed.data;

  try {
    const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (existing) return errorResponse(409, EMAIL_TAKEN_ERROR);

    const user = await prisma.user.create({
      data: { name, email, password: await hashPassword(password) },
      select: { id: true, name: true, email: true },
    });

    const verificationRequired = isEmailVerificationEnabled();
    const verificationEmailSent =
      verificationRequired && (await trySendVerificationEmail(user.email, user.name));

    return NextResponse.json<RegisterResponse>(
      { success: true, data: { ...user, verificationRequired, verificationEmailSent } },
      { status: 201 },
    );
  } catch (error) {
    // Two concurrent registrations for the same email: the unique constraint wins.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return errorResponse(409, EMAIL_TAKEN_ERROR);
    }
    console.error("Registration failed", error);
    return errorResponse(500, "Something went wrong. Please try again.");
  }
}
