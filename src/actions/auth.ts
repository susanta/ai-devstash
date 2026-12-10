"use server";

import { AuthError } from "next-auth";
import { z } from "zod";

import { signIn, signOut } from "@/auth";
import { SIGN_IN_PATH, getSafeCallbackUrl } from "@/lib/auth/routes";
import { signInSchema } from "@/lib/validations/auth";

export interface SignInState {
  success: boolean;
  error?: string;
  fieldErrors?: { email?: string[]; password?: string[] };
  email?: string;
}

const INVALID_CREDENTIALS_ERROR = "Invalid email or password";
const GENERIC_SIGN_IN_ERROR = "Sign in failed. Please try again.";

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
    if (error instanceof AuthError) {
      const message =
        error.type === "CredentialsSignin" ? INVALID_CREDENTIALS_ERROR : GENERIC_SIGN_IN_ERROR;
      return { success: false, error: message, email: typedEmail };
    }
    // signIn throws a redirect on success; let Next.js handle it.
    throw error;
  }
}

export async function signInWithGitHub(formData: FormData): Promise<void> {
  await signIn("github", { redirectTo: getSafeCallbackUrl(formData.get("callbackUrl")) });
}

/** Fires events.signOut (revokes the refresh token family), then redirects to sign-in. */
export async function signOutUser(): Promise<void> {
  await signOut({ redirectTo: SIGN_IN_PATH });
}
