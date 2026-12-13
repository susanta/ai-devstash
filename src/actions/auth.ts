"use server";

import { AuthError } from "next-auth";
import { z } from "zod";

import { signIn, signOut } from "@/auth";
import {
  isEmailVerificationEnabled,
  isWithinResendCooldown,
  sendVerificationEmail,
} from "@/lib/auth/email-verification";
import { EMAIL_NOT_VERIFIED_CODE } from "@/lib/auth/errors";
import { SIGN_IN_PATH, getSafeCallbackUrl } from "@/lib/auth/routes";
import { prisma } from "@/lib/prisma";
import { emailOnlySchema, signInSchema } from "@/lib/validations/auth";

export interface SignInState {
  success: boolean;
  error?: string;
  fieldErrors?: { email?: string[]; password?: string[] };
  email?: string;
  needsVerification?: boolean;
}

export interface ResendVerificationState {
  success: boolean;
  message?: string;
  error?: string;
}

const INVALID_CREDENTIALS_ERROR = "Invalid email or password";
const EMAIL_NOT_VERIFIED_ERROR =
  "Please verify your email before signing in. Check your inbox for the verification link.";
const GENERIC_SIGN_IN_ERROR = "Sign in failed. Please try again.";
const RESEND_CONFIRMATION =
  "If that account still needs verification, a new link is on its way. Check your inbox.";

function toSignInErrorState(error: AuthError, email: string | undefined): SignInState {
  if (error.type !== "CredentialsSignin") {
    return { success: false, error: GENERIC_SIGN_IN_ERROR, email };
  }
  if ("code" in error && error.code === EMAIL_NOT_VERIFIED_CODE) {
    return { success: false, error: EMAIL_NOT_VERIFIED_ERROR, email, needsVerification: true };
  }
  return { success: false, error: INVALID_CREDENTIALS_ERROR, email };
}

export async function signInWithCredentials(
  _prevState: SignInState,
  formData: FormData,
): Promise<SignInState> {
  const email = formData.get("email");
  const parsed = signInSchema.safeParse({ email, password: formData.get("password") });
  const typedEmail = typeof email === "string" ? email : undefined;

  if (!parsed.success) {
    return {
      success: false,
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
      email: typedEmail,
    };
  }

  try {
    await signIn("credentials", {
      ...parsed.data,
      redirectTo: getSafeCallbackUrl(formData.get("callbackUrl")),
    });
    return { success: true };
  } catch (error) {
    if (error instanceof AuthError) return toSignInErrorState(error, typedEmail);
    // signIn throws a redirect on success; let Next.js handle it.
    throw error;
  }
}

export async function signInWithGitHub(formData: FormData): Promise<void> {
  await signIn("github", { redirectTo: getSafeCallbackUrl(formData.get("callbackUrl")) });
}

/**
 * Sends a fresh verification link to an unverified email/password account. Always
 * returns the same confirmation so it never reveals whether an email is registered.
 */
export async function resendVerificationEmail(
  _prevState: ResendVerificationState,
  formData: FormData,
): Promise<ResendVerificationState> {
  const parsed = emailOnlySchema.safeParse({ email: formData.get("email") });
  if (!parsed.success) {
    return { success: false, error: "Enter a valid email address" };
  }

  const { email } = parsed.data;
  if (!isEmailVerificationEnabled()) return { success: true, message: RESEND_CONFIRMATION };

  try {
    const user = await prisma.user.findUnique({
      where: { email },
      select: { name: true, password: true, emailVerified: true },
    });
    const needsEmail = user?.password && !user.emailVerified;

    if (needsEmail && !(await isWithinResendCooldown(email))) {
      await sendVerificationEmail(email, user.name);
    }
  } catch (error) {
    console.error("Resend verification failed", error);
  }

  return { success: true, message: RESEND_CONFIRMATION };
}

/** Fires events.signOut (revokes the refresh token family), then redirects to sign-in. */
export async function signOutUser(): Promise<void> {
  await signOut({ redirectTo: SIGN_IN_PATH });
}
