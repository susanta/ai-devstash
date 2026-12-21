"use server";

import { z } from "zod";

import { signOut } from "@/auth";
import { PASSWORD_RESET_IDENTIFIER_PREFIX } from "@/lib/auth/constants";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { revokeAllUserTokens } from "@/lib/auth/refresh-tokens";
import { PASSWORD_RESET_SUCCESS_PARAM, SIGN_IN_PATH } from "@/lib/auth/routes";
import { getSessionUserId } from "@/lib/auth/session";
import { DEMO_USER_EMAIL } from "@/lib/db/users";
import { prisma } from "@/lib/prisma";
import { getStripe } from "@/lib/stripe";
import { changePasswordSchema } from "@/lib/validations/auth";

export interface ChangePasswordState {
  success: boolean;
  error?: string;
  fieldErrors?: { currentPassword?: string[]; password?: string[]; confirmPassword?: string[] };
}

export interface DeleteAccountResult {
  success: boolean;
  error?: string;
}

const NOT_SIGNED_IN_ERROR = "You need to be signed in to do that.";
const CHANGE_PASSWORD_ERROR = "Could not change your password. Please try again.";
const DELETE_ACCOUNT_ERROR = "Could not delete your account. Please try again.";

/**
 * Checks the current password, saves the new one and revokes every refresh token,
 * then signs the user out so they sign in again with the new password.
 */
export async function changePassword(
  _prevState: ChangePasswordState,
  formData: FormData,
): Promise<ChangePasswordState> {
  const userId = await getSessionUserId();
  if (!userId) return { success: false, error: NOT_SIGNED_IN_ERROR };

  const parsed = changePasswordSchema.safeParse({
    currentPassword: formData.get("currentPassword"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) {
    return { success: false, fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { password: true },
    });
    if (!user?.password) return { success: false, error: CHANGE_PASSWORD_ERROR };

    if (!(await verifyPassword(parsed.data.currentPassword, user.password))) {
      return {
        success: false,
        fieldErrors: { currentPassword: ["Current password is incorrect"] },
      };
    }

    const passwordHash = await hashPassword(parsed.data.password);
    await prisma.$transaction(async (tx) => {
      await tx.user.update({ where: { id: userId }, data: { password: passwordHash } });
      await revokeAllUserTokens(userId, tx);
    });
  } catch (error) {
    console.error("Change password failed", error);
    return { success: false, error: CHANGE_PASSWORD_ERROR };
  }

  await signOut({ redirectTo: `${SIGN_IN_PATH}?${PASSWORD_RESET_SUCCESS_PARAM}=success` });
  return { success: true };
}

/**
 * Cancels a Stripe subscription immediately. True when it's canceled or Stripe no longer
 * has it (`resource_missing`); false on any other error, which the caller treats as a stop.
 * The Stripe customer is kept for invoices and records.
 */
async function cancelSubscription(subscriptionId: string): Promise<boolean> {
  try {
    await getStripe().subscriptions.cancel(subscriptionId);
    return true;
  } catch (error) {
    if ((error as { code?: unknown } | null)?.code === "resource_missing") return true;
    console.error("Canceling Stripe subscription on account delete failed", error);
    return false;
  }
}

/**
 * Deletes the signed-in user and all of their content (schema cascades), plus their
 * verification and password reset tokens, then signs out. The demo user is kept.
 */
export async function deleteAccount(): Promise<DeleteAccountResult> {
  const userId = await getSessionUserId();
  if (!userId) return { success: false, error: NOT_SIGNED_IN_ERROR };

  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { email: true, stripeSubscriptionId: true },
    });
    if (!user) return { success: false, error: DELETE_ACCOUNT_ERROR };
    if (user.email === DEMO_USER_EMAIL) {
      return { success: false, error: "The demo account can't be deleted." };
    }

    // Stop billing first: never delete an account that is still being charged.
    if (user.stripeSubscriptionId && !(await cancelSubscription(user.stripeSubscriptionId))) {
      return { success: false, error: DELETE_ACCOUNT_ERROR };
    }

    await prisma.$transaction([
      prisma.verificationToken.deleteMany({
        where: {
          identifier: { in: [user.email, `${PASSWORD_RESET_IDENTIFIER_PREFIX}${user.email}`] },
        },
      }),
      prisma.user.delete({ where: { id: userId } }),
    ]);
  } catch (error) {
    console.error("Delete account failed", error);
    return { success: false, error: DELETE_ACCOUNT_ERROR };
  }

  await signOut({ redirectTo: SIGN_IN_PATH });
  return { success: true };
}
